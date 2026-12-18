import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { db } from "@bimbelbeta/db";
import type { Session } from "@/context";
import type { CreditRepository } from "@/features/credit/repository";
import { createProductRepository } from "@/features/product/repository";
import type { ProductRepository } from "@/features/product/repository";
import type { UserRepository } from "@/features/user/repository";
import { DomainError } from "@/lib/domain-error";
import { resolveNotificationOutcome, settlementColumns } from "./domain";
import type {
	Checkout,
	PaymentEvent,
	PaymentProvider,
	PurchaseBenefits,
	Settlement,
	TransactionWithProduct,
} from "./domain";
import { midtransProvider } from "./providers/midtrans";
import { createTransactionRepository, runInTransaction } from "./repository";
import type { TransactionRepository } from "./repository";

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

export type TransactionServiceDependencies<TNotification> = {
	transactionRepository: Pick<
		TransactionRepository,
		| "createTransaction"
		| "getTransactionByOrderIdAndUserId"
		| "getTransactionWithProductByOrderId"
		| "updateTransactionStatus"
		| "failExpiredPendingTransactions"
	>;
	productRepository: Pick<ProductRepository, "getProductBySlug">;
	paymentProvider: PaymentProvider<TNotification>;
	returnUrl?: string;
	process: (
		options: Omit<
			Parameters<typeof processSuccessfulTransaction>[0],
			"transactionRepository" | "userRepository" | "creditRepository"
		>,
	) => Promise<boolean>;
};

export function createTransactionService<TNotification>({
	transactionRepository,
	productRepository,
	paymentProvider,
	returnUrl,
	process,
}: TransactionServiceDependencies<TNotification>) {
	return {
		async subscribe(slug: string, user: Session["user"]): Promise<Checkout> {
			const plan = await productRepository.getProductBySlug(slug);
			if (!plan || plan.deletedAt) throw new DomainError("NOT_FOUND", "Produk tidak ditemukan.");

			if ((plan.variant === "fixed_date" || plan.variant === "monthly") && hasActivePremium(user.premiumExpiresAt)) {
				throw new DomainError("UNPROCESSABLE_CONTENT", "Kamu sudah menjadi member premium.");
			}

			const orderId = `tx_${crypto.randomUUID()}`;
			const expiresAt = new Date(Date.now() + PAYMENT_WINDOW_MS);
			await transactionRepository.createTransaction({
				id: orderId,
				productId: plan.id,
				grossAmount: String(plan.price),
				userId: user.id,
				provider: paymentProvider.name,
				expiresAt,
			});

			try {
				return await paymentProvider.createCheckout({
					orderId,
					amount: String(plan.price),
					description: plan.name,
					customer: { name: user.name, email: user.email },
					returnUrl,
					expiresAt,
				});
			} catch (error) {
				console.error("payment checkout failed", error);
				throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memproses pembayaran. Silahkan coba lagi.");
			}
		},

		async processNotification(payload: TNotification, purchaseDate: Date) {
			let verified: boolean;
			try {
				verified = paymentProvider.verifyNotification(payload);
			} catch (error) {
				console.error("payment notification verification failed", error);
				throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memverifikasi pembayaran.");
			}

			if (!verified) throw new DomainError("UNAUTHORIZED", "Tanda tangan webhook tidak valid.");

			const orderId = paymentProvider.getNotificationOrderId(payload);
			const existingTransaction = await transactionRepository.getTransactionWithProductByOrderId(orderId);
			if (!existingTransaction) return { status: "not_found" } as const;

			let event: PaymentEvent;
			try {
				event = await paymentProvider.fetchStatus(orderId);
			} catch (error) {
				console.error("payment status fetch failed", error);
				throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memverifikasi status transaksi.");
			}

			const outcome = resolveNotificationOutcome(event, existingTransaction, purchaseDate);

			if (outcome.action === "already_processed" || outcome.action === "user_deleted") {
				return { status: outcome.action } as const;
			}

			if (outcome.action === "amount_mismatch") {
				console.error("payment amount does not match the order", outcome);
				throw new DomainError("INTERNAL_SERVER_ERROR", "Nominal pembayaran tidak sesuai.");
			}

			if (outcome.action === "process_success") {
				const applied = await process({
					orderId,
					userId: outcome.userId,
					existingTransaction,
					purchaseDate,
					benefits: outcome.benefits,
					settlement: settlementColumns(event),
				}).catch((error: unknown) => {
					console.error("payment processing failed", error);
					return null;
				});
				if (applied === null) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memproses transaksi.");
				if (!applied) return { status: "already_processed" } as const;
			} else if (outcome.action === "update_status") {
				const updated = await transactionRepository
					.updateTransactionStatus(orderId, { ...outcome.update, ...settlementColumns(event) })
					.then(
						() => true,
						(error: unknown) => {
							console.error("payment status update failed", error);
							return false;
						},
					);
				if (!updated) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memperbarui status transaksi.");
			}

			return { status: "ok" } as const;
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

		sweepExpiredPendingTransactions(now = new Date()) {
			return transactionRepository.failExpiredPendingTransactions(now, "Pembayaran kedaluwarsa.");
		},
	};
}

const paymentProvider = midtransProvider;

export const transactionRepository = createTransactionRepository(db);

export const transactionService = createTransactionService({
	transactionRepository,
	productRepository: createProductRepository(db),
	paymentProvider,
	returnUrl: `${process.env.CORS_ORIGIN || "http://localhost:3000"}/premium`,
	process: (options) =>
		runInTransaction(({ transactionRepository, userRepository, creditRepository }) =>
			processSuccessfulTransaction({
				...options,
				transactionRepository,
				userRepository,
				creditRepository,
			}),
		),
});
