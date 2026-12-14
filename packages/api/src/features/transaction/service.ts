import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { db } from "@bimbelbeta/db";
import type { Session } from "@/context";
import { createCreditRepository, type CreditRepository } from "@/features/credit/repository";
import { createProductRepository, type ProductRepository } from "@/features/product/repository";
import { createUserRepository, type UserRepository } from "@/features/user/repository";
import { DomainError } from "@/lib/domain-error";
import {
	calculatePurchaseBenefits,
	type Checkout,
	type PaymentEvent,
	type PaymentProvider,
	type PurchaseBenefits,
	resolveNotificationOutcome,
	type Settlement,
	settlementColumns,
	type TransactionWithProduct,
} from "./domain";
import { midtransProvider } from "./providers/midtrans";
import { createTransactionRepository, type TransactionRepository } from "./repository";

export interface ProcessSuccessfulTransactionOpts {
	transactionRepository: Pick<TransactionRepository, "claimTransactionByOrderId">;
	userRepository: Pick<UserRepository, "grantUserPremium">;
	creditRepository: Pick<CreditRepository, "grantPurchasedCredits">;
	orderId: string;
	userId: string;
	existingTransaction: TransactionWithProduct;
	purchaseDate: Date;
	benefits: PurchaseBenefits;
	settlement: Settlement;
}

/**
 * Applies everything a successful payment grants, inside the caller's transaction.
 *
 * The order is claimed first with a conditional update that only matches while `paid_at` is still
 * empty. That single conditional write is what makes repeated or concurrent notifications safe:
 * exactly one caller can claim the order, and the losers get `false` and grant nothing.
 *
 * After the claim, premium access and credits are written before the transaction commits, so a
 * failure part way through rolls back the claim too and the payment can be retried.
 *
 * @returns `true` when this call claimed and processed the order, `false` when another call
 * already had.
 */
export async function processSuccessfulTransaction({
	transactionRepository,
	userRepository,
	creditRepository,
	orderId,
	userId,
	existingTransaction,
	purchaseDate,
	benefits,
	settlement,
}: ProcessSuccessfulTransactionOpts): Promise<boolean> {
	const claimed = await transactionRepository.claimTransactionByOrderId(orderId, { purchaseDate, settlement });

	if (!claimed) return false;

	if (benefits.grantsPremium && benefits.premiumExpiry) {
		await userRepository.grantUserPremium(userId, benefits.premiumExpiry);
	}

	if (benefits.grantsCredits && benefits.creditsToAdd) {
		await creditRepository.grantPurchasedCredits({
			userId,
			transactionId: orderId,
			amount: benefits.creditsToAdd,
			note: `Purchased ${existingTransaction.prodSlug}`,
		});
	}

	return true;
}

const PAYMENT_WINDOW_MS = 24 * 60 * 60 * 1000;

export type SubscriptionServiceDependencies = {
	productRepository: Pick<ProductRepository, "getProductBySlug">;
	transactionRepository: Pick<TransactionRepository, "createTransaction">;
	createCheckout: PaymentProvider<unknown>["createCheckout"];
	providerName: string;
};

export function createSubscriptionService({
	productRepository,
	transactionRepository,
	providerName,
	createCheckout,
}: SubscriptionServiceDependencies) {
	return {
		/**
		 * Starts a purchase: records the pending transaction, then asks the gateway for a checkout.
		 *
		 * The order row is written first and deliberately kept when the gateway call fails, so a failed
		 * payment still leaves an auditable trace instead of vanishing. That is why the caller receives
		 * `payment_failed` rather than a rolled-back result.
		 *
		 * Premium and fixed-date plans are refused for members who already have premium access; credit
		 * packs are purchasable at any time. Gateway failures are returned as statuses, not thrown, so
		 * this stays usable outside oRPC; a failing database call rejects instead.
		 *
		 * @param slug Product slug identifying the plan being bought.
		 * @param user Buyer identity and current premium state.
		 * @returns `ok` with the checkout, `not_found`, `already_premium`, or `payment_failed`.
		 */
		async subscribe(slug: string, user: Session["user"]) {
			const plan = await productRepository.getProductBySlug(slug);
			if (!plan) return { status: "not_found" } as const;

			if ((plan.variant === "fixed_date" || plan.variant === "monthly") && hasActivePremium(user.premiumExpiresAt)) {
				return { status: "already_premium" } as const;
			}

			const orderId = `tx_${crypto.randomUUID()}`;
			const expiresAt = new Date(Date.now() + PAYMENT_WINDOW_MS);
			await transactionRepository.createTransaction({
				id: orderId,
				productId: plan.id,
				grossAmount: String(plan.price),
				userId: user.id,
				provider: providerName,
				expiresAt,
			});

			try {
				const checkout = await createCheckout({
					orderId,
					amount: String(plan.price),
					description: plan.name,
					customer: { name: user.name, email: user.email },
					expiresAt,
				});
				return { status: "ok", checkout } as const;
			} catch (error) {
				console.error("payment checkout failed", error);
				return { status: "payment_failed" } as const;
			}
		},
	};
}

export type NotificationServiceDependencies = {
	fetchStatus: PaymentProvider<unknown>["fetchStatus"];
	getTransactionWithProductByOrderId: TransactionRepository["getTransactionWithProductByOrderId"];
	updateTransactionStatus: TransactionRepository["updateTransactionStatus"];
	process: (
		options: Omit<
			Parameters<typeof processSuccessfulTransaction>[0],
			"transactionRepository" | "userRepository" | "creditRepository"
		>,
	) => Promise<boolean>;
};

export function createNotificationService({
	getTransactionWithProductByOrderId,
	fetchStatus,
	process,
	updateTransactionStatus,
}: NotificationServiceDependencies) {
	return {
		/**
		 * Handles one payment notification for an order.
		 *
		 * The gateway's claim is re-verified against the provider before anything is trusted, because a
		 * webhook body can be forged. The verified status is then turned into a single outcome: ignore
		 * unknown or already-paid orders, grant benefits, or record a non-success status.
		 *
		 * Granting benefits runs inside one transaction, so an order never ends up marked paid with only
		 * some of its credits or premium time applied. Two notifications for the same order can race:
		 * the processor claims the order atomically and only the winner grants benefits, so the loser
		 * reports `already_processed` instead of paying out twice.
		 *
		 * Provider failures are reported as a status so the procedure decides which oRPC error to raise,
		 * and the thrown `PaymentError` carries the provider error code into the log above. A failure
		 * while granting benefits reports `processing_failed` and a failure while recording the status
		 * reports `update_failed`, both logged; only the order lookup rejects.
		 *
		 * @param orderId Order id from the notification payload.
		 * @param purchaseDate Timestamp used as the paid-at time and the basis for premium expiry.
		 * @returns One of `ok`, `not_found`, `already_processed`, `user_deleted`, `verification_failed`,
		 * `processing_failed`, or `update_failed`.
		 */
		async processNotification(orderId: string, purchaseDate: Date) {
			const existingTransaction = await getTransactionWithProductByOrderId(orderId);
			if (!existingTransaction) return { status: "not_found" } as const;

			let event: PaymentEvent;
			try {
				event = await fetchStatus(orderId);
			} catch (error) {
				console.error("payment status fetch failed", error);
				return { status: "verification_failed" } as const;
			}

			const outcome = resolveNotificationOutcome(event, existingTransaction, purchaseDate, calculatePurchaseBenefits);

			if (outcome.action === "already_processed" || outcome.action === "user_deleted") {
				return { status: outcome.action } as const;
			}

			if (outcome.action === "amount_mismatch") {
				console.error("payment amount does not match the order", outcome);
				return { status: "amount_mismatch" } as const;
			}

			if (outcome.action === "process_success") {
				const applied = await process({
					orderId,
					userId: outcome.userId,
					existingTransaction,
					purchaseDate,
					benefits: outcome.benefits,
					settlement: settlementColumns(event),
				}).catch((error) => {
					console.error("payment processing failed", error);
					return null;
				});
				if (applied === null) return { status: "processing_failed" } as const;
				if (!applied) return { status: "already_processed" } as const;
			} else if (outcome.action === "update_status") {
				const updated = await updateTransactionStatus(orderId, { ...outcome.update, ...settlementColumns(event) }).then(
					() => true,
					(error) => {
						console.error("payment status update failed", error);
						return false;
					},
				);
				if (!updated) return { status: "update_failed" } as const;
			}

			return { status: "ok" } as const;
		},
	};
}

export type TransactionServiceDependencies<TNotification> = {
	transactionRepository: Pick<TransactionRepository, "getTransactionByOrderIdAndUserId">;
	subscriptionService: ReturnType<typeof createSubscriptionService>;
	notificationService: ReturnType<typeof createNotificationService>;
	paymentProvider: Pick<PaymentProvider<TNotification>, "verifyNotification" | "getNotificationOrderId">;
};

export function createTransactionService<TNotification>({
	subscriptionService,
	paymentProvider,
	notificationService,
	transactionRepository,
}: TransactionServiceDependencies<TNotification>) {
	return {
		async subscribe(slug: string, user: Session["user"]): Promise<Checkout> {
			const result = await subscriptionService.subscribe(slug, user);

			if (result.status === "ok") return result.checkout;
			if (result.status === "not_found") throw new DomainError("NOT_FOUND", "Produk tidak ditemukan.");
			if (result.status === "already_premium")
				throw new DomainError("UNPROCESSABLE_CONTENT", "Kamu sudah menjadi member premium.");
			throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memproses pembayaran. Silahkan coba lagi.");
		},

		async processNotification(payload: TNotification, purchaseDate: Date) {
			let verified: boolean;
			try {
				verified = paymentProvider.verifyNotification(payload);
			} catch (error) {
				console.error("payment notification verification failed", error);
				throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memverifikasi pembayaran.");
			}

			if (!verified) throw new DomainError("UNAUTHORIZED", "Invalid webhook signature.");

			const result = await notificationService.processNotification(
				paymentProvider.getNotificationOrderId(payload),
				purchaseDate,
			);

			if (result.status === "verification_failed")
				throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memverifikasi status transaksi.");
			if (result.status === "processing_failed")
				throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memproses transaksi.");
			if (result.status === "update_failed")
				throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memperbarui status transaksi.");
			if (result.status === "amount_mismatch")
				throw new DomainError("INTERNAL_SERVER_ERROR", "Nominal pembayaran tidak sesuai.");

			return result;
		},

		async getTransactionStatus(orderId: string, user: Session["user"]) {
			const row = await transactionRepository.getTransactionByOrderIdAndUserId(orderId, user.id);

			if (!row) {
				throw new DomainError("NOT_FOUND", "Transaksi tidak ditemukan");
			}

			return {
				status: row.status,
				failureCode: row.failureCode,
				failureDetail: row.failureDetail,
				paidAt: row.paidAt?.toISOString() ?? null,
			};
		},
	};
}

const paymentProvider = midtransProvider;

export const transactionRepository = createTransactionRepository(db);

export const subscriptionService = createSubscriptionService({
	productRepository: createProductRepository(db),
	transactionRepository,
	providerName: paymentProvider.name,
	createCheckout: (input) =>
		paymentProvider.createCheckout({
			...input,
			returnUrl: `${process.env.CORS_ORIGIN || "http://localhost:3000"}/premium`,
		}),
});

export const notificationService = createNotificationService({
	fetchStatus: paymentProvider.fetchStatus,
	getTransactionWithProductByOrderId: transactionRepository.getTransactionWithProductByOrderId,
	updateTransactionStatus: transactionRepository.updateTransactionStatus,
	process: (options) =>
		db.transaction((tx) =>
			processSuccessfulTransaction({
				...options,
				transactionRepository: createTransactionRepository(tx),
				userRepository: createUserRepository(tx),
				creditRepository: createCreditRepository(tx),
			}),
		),
});

export const transactionService = createTransactionService({
	transactionRepository,
	subscriptionService,
	notificationService,
	paymentProvider,
});
