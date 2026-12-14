import { describe, expect, mock, spyOn, test } from "bun:test";
import type { Session } from "@/context";
import { DomainError } from "@/lib/domain-error";
import { PaymentError, type PaymentEvent, type Settlement, type TransactionWithProduct } from "./domain";
import type { MidtransNotification } from "./providers/midtrans";
import type { TransactionRow } from "./repository";
import {
	createNotificationService,
	createSubscriptionService,
	createTransactionService,
	processSuccessfulTransaction,
	type ProcessSuccessfulTransactionOpts,
} from "./service";

const PROD_SLUG = "premium-30d";
const ORDER_ID = "ORDER-XYZ";
const USER_ID = "user-123";
const PURCHASE_DATE = new Date("2025-01-15T10:00:00Z");
const SETTLEMENT: Settlement = { providerTransactionId: null, amountPaid: null, paymentMethod: null };

const existingTransaction: ProcessSuccessfulTransactionOpts["existingTransaction"] = {
	prodSlug: PROD_SLUG,
	prodVariant: "monthly" as const,
	prodFixedExpiryMonth: null,
	prodFixedExpiryDay: null,
	prodDurationDays: 30,
	prodCredits: null,
	tx: {} as ProcessSuccessfulTransactionOpts["existingTransaction"]["tx"],
};

const noBenefits = { grantsPremium: false, grantsCredits: false, premiumExpiry: null, creditsToAdd: null };

function makeFakes({ claimed = true } = {}) {
	const claims: Array<{ orderId: string; purchaseDate: Date; settlement: Settlement }> = [];
	const premiumGrants: Array<{ userId: string; expiresAt: Date }> = [];
	const creditGrants: Array<{ userId: string; transactionId: string; amount: number; note: string }> = [];

	return {
		claims,
		premiumGrants,
		creditGrants,
		transactionRepository: {
			async claimTransactionByOrderId(orderId: string, options: { purchaseDate: Date; settlement: Settlement }) {
				claims.push({ orderId, ...options });
				return claimed;
			},
		},
		userRepository: {
			async grantUserPremium(userId: string, expiresAt: Date) {
				premiumGrants.push({ userId, expiresAt });
			},
		},
		creditRepository: {
			async grantPurchasedCredits(options: { userId: string; transactionId: string; amount: number; note: string }) {
				creditGrants.push(options);
				return { balanceAfter: 0 };
			},
		},
	};
}

function run(fakes: ReturnType<typeof makeFakes>, benefits: ProcessSuccessfulTransactionOpts["benefits"]) {
	return processSuccessfulTransaction({
		transactionRepository: fakes.transactionRepository,
		userRepository: fakes.userRepository,
		creditRepository: fakes.creditRepository,
		orderId: ORDER_ID,
		userId: USER_ID,
		existingTransaction,
		purchaseDate: PURCHASE_DATE,
		benefits,
		settlement: SETTLEMENT,
	});
}

describe("processSuccessfulTransaction", () => {
	test("claims the order with the settlement and reports it applied", async () => {
		const fakes = makeFakes();
		expect(await run(fakes, noBenefits)).toBe(true);
		expect(fakes.claims).toEqual([{ orderId: ORDER_ID, purchaseDate: PURCHASE_DATE, settlement: SETTLEMENT }]);
	});

	test("grants premium when benefits include an expiry", async () => {
		const expiry = new Date("2025-12-31");
		const fakes = makeFakes();
		await run(fakes, { grantsPremium: true, grantsCredits: false, premiumExpiry: expiry, creditsToAdd: null });
		expect(fakes.premiumGrants).toEqual([{ userId: USER_ID, expiresAt: expiry }]);
	});

	test("does not grant premium when it is not included", async () => {
		const fakes = makeFakes();
		await run(fakes, noBenefits);
		expect(fakes.premiumGrants).toEqual([]);
	});

	test("does not grant premium when it is included without an expiry", async () => {
		const fakes = makeFakes();
		await run(fakes, { grantsPremium: true, grantsCredits: false, premiumExpiry: null, creditsToAdd: null });
		expect(fakes.premiumGrants).toEqual([]);
	});

	test("grants credits against the order and the purchased product", async () => {
		const fakes = makeFakes();
		await run(fakes, { grantsPremium: false, grantsCredits: true, premiumExpiry: null, creditsToAdd: 10 });
		expect(fakes.creditGrants).toEqual([
			{ userId: USER_ID, transactionId: ORDER_ID, amount: 10, note: `Purchased ${PROD_SLUG}` },
		]);
	});

	test("does not grant credits when none are included", async () => {
		const fakes = makeFakes();
		await run(fakes, noBenefits);
		expect(fakes.creditGrants).toEqual([]);
	});

	test("grants both premium and credits", async () => {
		const expiry = new Date("2025-12-31");
		const fakes = makeFakes();
		await run(fakes, { grantsPremium: true, grantsCredits: true, premiumExpiry: expiry, creditsToAdd: 5 });
		expect(fakes.premiumGrants).toHaveLength(1);
		expect(fakes.creditGrants).toHaveLength(1);
	});

	test("grants nothing when another caller already claimed the order", async () => {
		const fakes = makeFakes({ claimed: false });
		const applied = await run(fakes, {
			grantsPremium: true,
			grantsCredits: true,
			premiumExpiry: PURCHASE_DATE,
			creditsToAdd: 5,
		});
		expect(applied).toBe(false);
		expect(fakes.premiumGrants).toEqual([]);
		expect(fakes.creditGrants).toEqual([]);
	});
});

describe("subscription", () => {
	const now = new Date();
	const user = {
		id: "user-1",
		name: "User",
		email: "user@example.com",
		emailVerified: false,
		image: null,
		createdAt: now,
		updatedAt: now,
		role: "user" as const,
		premiumExpiresAt: null,
		tryoutCredits: 0,
		targetUniversityId: null,
		targetStudyProgramId: null,
	};
	const plan = {
		id: "product-1",
		name: "Premium",
		slug: "premium",
		description: null,
		price: "10000",
		type: "subscription" as const,
		variant: "monthly" as const,
		fixedExpiryMonth: null,
		fixedExpiryDay: null,
		durationDays: 30,
		credits: null,
		createdAt: null,
		updatedAt: new Date(),
		deletedAt: null,
	};
	const transaction = {
		id: "order-1",
		userId: user.id,
		productId: plan.id,
		grossAmount: plan.price,
		status: "pending" as const,
		failureCode: null,
		failureDetail: null,
		provider: "midtrans",
		providerTransactionId: null,
		amountPaid: null,
		paymentMethod: null,
		expiresAt: null,
		paidAt: null,
		orderedAt: null,
		createdAt: new Date(),
		updatedAt: new Date(),
	};
	const checkout = { provider: "midtrans", token: "token", redirectUrl: "url" };

	function setup() {
		const dependencies = {
			productRepository: {
				getProductBySlug: mock(async (): Promise<typeof plan | undefined> => plan),
			},
			transactionRepository: {
				createTransaction: mock(async (): Promise<typeof transaction | undefined> => transaction),
			},
			createCheckout: mock(async () => checkout),
			providerName: "midtrans",
		};
		return { dependencies, service: createSubscriptionService(dependencies) };
	}

	describe("subscription service", () => {
		test("records the transaction before requesting checkout", async () => {
			const { dependencies, service } = setup();
			dependencies.createCheckout.mockImplementation(async () => {
				expect(dependencies.transactionRepository.createTransaction).toHaveBeenCalledTimes(1);
				return checkout;
			});
			expect(await service.subscribe("premium", user)).toEqual({ status: "ok", checkout });
			expect(dependencies.transactionRepository.createTransaction).toHaveBeenCalledTimes(1);
		});

		test("rejects missing products and existing premium memberships", async () => {
			const { dependencies, service } = setup();
			dependencies.productRepository.getProductBySlug.mockResolvedValueOnce(undefined);
			expect(await service.subscribe("missing", user)).toEqual({ status: "not_found" });
			expect(await service.subscribe("premium", { ...user, premiumExpiresAt: new Date("2100-01-01") })).toEqual({
				status: "already_premium",
			});
			expect(dependencies.transactionRepository.createTransaction).not.toHaveBeenCalled();
		});

		test("propagates a failed transaction write without requesting checkout", async () => {
			const { dependencies, service } = setup();
			dependencies.transactionRepository.createTransaction.mockRejectedValueOnce(new Error("insert failed"));
			await expect(service.subscribe("premium", user)).rejects.toThrow("insert failed");
			expect(dependencies.createCheckout).not.toHaveBeenCalled();
		});

		test("reports a failed checkout and logs the provider error", async () => {
			const { dependencies, service } = setup();
			const failure = new PaymentError("PROVIDER_REJECTED", "rejected");
			dependencies.createCheckout.mockRejectedValueOnce(failure);
			const log = spyOn(console, "error").mockImplementation(() => {});
			try {
				expect(await service.subscribe("premium", user)).toEqual({ status: "payment_failed" });
				expect(log).toHaveBeenCalledWith("payment checkout failed", failure);
			} finally {
				log.mockRestore();
			}
		});
	});
});

describe("payment notification", () => {
	const date = new Date("2025-01-15T10:00:00Z");
	const transaction: TransactionWithProduct = {
		prodSlug: "credits",
		prodVariant: "credits",
		prodFixedExpiryMonth: null,
		prodFixedExpiryDay: null,
		prodDurationDays: null,
		prodCredits: 5,
		tx: {
			id: "order-1",
			userId: "user-1",
			productId: "product-1",
			grossAmount: "10000",
			status: "pending",
			failureCode: null,
			failureDetail: null,
			provider: "midtrans",
			providerTransactionId: null,
			amountPaid: null,
			paymentMethod: null,
			expiresAt: null,
			paidAt: null,
			orderedAt: date,
			createdAt: date,
			updatedAt: date,
		},
	};

	function setup() {
		const dependencies = {
			fetchStatus: mock(async (): Promise<PaymentEvent> => ({ status: "pending" })),
			getTransactionWithProductByOrderId: mock(async (): Promise<TransactionWithProduct | undefined> => transaction),
			updateTransactionStatus: mock(async (_orderId: string, _update: { status: "pending" | "failed" }) => {}),
			process: mock(async (): Promise<boolean> => true),
		};
		return { dependencies, service: createNotificationService(dependencies) };
	}

	describe("notification service", () => {
		test("updates pending transactions", async () => {
			const { dependencies, service } = setup();
			expect(await service.processNotification("order-1", date)).toEqual({ status: "ok" });
			expect(dependencies.updateTransactionStatus).toHaveBeenCalledWith("order-1", {
				status: "pending",
				failure: undefined,
				detail: undefined,
				providerTransactionId: null,
				amountPaid: null,
				paymentMethod: null,
			});
		});

		test("applies benefits once for a paid transaction", async () => {
			const { dependencies, service } = setup();
			dependencies.fetchStatus.mockResolvedValue({ status: "paid" });
			expect(await service.processNotification("order-1", date)).toEqual({ status: "ok" });
			expect(dependencies.process).toHaveBeenCalledTimes(1);
		});

		test("reports already_processed when the payment was claimed elsewhere", async () => {
			const { dependencies, service } = setup();
			dependencies.fetchStatus.mockResolvedValue({ status: "paid" });
			dependencies.process.mockResolvedValue(false);
			expect(await service.processNotification("order-1", date)).toEqual({ status: "already_processed" });
		});

		test("reports a failed benefit write and keeps a trace", async () => {
			const { dependencies, service } = setup();
			dependencies.fetchStatus.mockResolvedValue({ status: "paid" });
			dependencies.process.mockRejectedValue(new Error("processing failed"));
			const log = spyOn(console, "error").mockImplementation(() => {});
			try {
				expect(await service.processNotification("order-1", date)).toEqual({ status: "processing_failed" });
				expect(log).toHaveBeenCalled();
			} finally {
				log.mockRestore();
			}
		});

		test("returns not_found for unknown transactions without calling the provider", async () => {
			const { dependencies, service } = setup();
			dependencies.getTransactionWithProductByOrderId.mockResolvedValueOnce(undefined);
			expect(await service.processNotification("missing", date)).toEqual({ status: "not_found" });
			expect(dependencies.fetchStatus).not.toHaveBeenCalled();
			expect(dependencies.updateTransactionStatus).not.toHaveBeenCalled();
		});

		test("reports a failed status fetch and logs the provider error", async () => {
			const { dependencies, service } = setup();
			const failure = new PaymentError("PROVIDER_UNAVAILABLE", "down");
			dependencies.fetchStatus.mockRejectedValue(failure);
			const log = spyOn(console, "error").mockImplementation(() => {});
			try {
				expect(await service.processNotification("order-1", date)).toEqual({ status: "verification_failed" });
				expect(log).toHaveBeenCalledWith("payment status fetch failed", failure);
			} finally {
				log.mockRestore();
			}
		});

		test("records the failure reason when a payment fails", async () => {
			const { dependencies, service } = setup();
			dependencies.fetchStatus.mockResolvedValue({
				status: "failed",
				failure: "insufficient_balance",
				detail: "Saldo tidak cukup",
			});
			expect(await service.processNotification("order-1", date)).toEqual({ status: "ok" });
			expect(dependencies.updateTransactionStatus).toHaveBeenCalledWith("order-1", {
				status: "failed",
				failure: "insufficient_balance",
				detail: "Saldo tidak cukup",
				providerTransactionId: null,
				amountPaid: null,
				paymentMethod: null,
			});
		});

		test("stores what the provider reported as settled", async () => {
			const { dependencies, service } = setup();
			dependencies.fetchStatus.mockResolvedValue({
				status: "failed",
				failure: "card_declined",
				paymentMethod: "qris",
				amountPaid: "10000.00",
				providerTransactionId: "midtrans-123",
			});
			expect(await service.processNotification("order-1", date)).toEqual({ status: "ok" });
			expect(dependencies.updateTransactionStatus).toHaveBeenCalledWith(
				"order-1",
				expect.objectContaining({
					paymentMethod: "qris",
					amountPaid: "10000.00",
					providerTransactionId: "midtrans-123",
				}),
			);
		});

		test("refuses a payment whose amount does not match the order", async () => {
			const { dependencies, service } = setup();
			dependencies.fetchStatus.mockResolvedValue({ status: "paid", amountPaid: "1.00" });
			expect(await service.processNotification("order-1", date)).toEqual({ status: "amount_mismatch" });
			expect(dependencies.process).not.toHaveBeenCalled();
		});

		test("reports a failed status update", async () => {
			const { dependencies, service } = setup();
			dependencies.updateTransactionStatus.mockRejectedValue(new Error("update failed"));
			expect(await service.processNotification("order-1", date)).toEqual({ status: "update_failed" });
		});
	});
});

describe("transaction", () => {
	type SubscriptionResult = Awaited<ReturnType<ReturnType<typeof createSubscriptionService>["subscribe"]>>;
	type NotificationResult = Awaited<ReturnType<ReturnType<typeof createNotificationService>["processNotification"]>>;

	const now = new Date();
	const sessionUser: Session["user"] = {
		id: "user-1",
		name: "User",
		email: "user@example.com",
		emailVerified: false,
		image: null,
		createdAt: now,
		updatedAt: now,
		role: "user",
		premiumExpiresAt: null,
		tryoutCredits: 0,
		targetUniversityId: null,
		targetStudyProgramId: null,
	};
	const checkout = { provider: "midtrans", token: "token", redirectUrl: "https://pay.example.com" };
	const payload: MidtransNotification = {
		order_id: "order-1",
		status_code: "200",
		gross_amount: "10000",
		signature_key: "signature",
	};
	const purchaseDate = new Date("2025-01-15T10:00:00Z");

	function transactionRow(overrides: Partial<TransactionRow> = {}): TransactionRow {
		return {
			id: "order-1",
			userId: "user-1",
			productId: "product-1",
			grossAmount: "10000",
			status: "pending",
			failureCode: null,
			failureDetail: null,
			provider: "midtrans",
			providerTransactionId: null,
			amountPaid: null,
			paymentMethod: null,
			expiresAt: now,
			paidAt: null,
			orderedAt: now,
			createdAt: now,
			updatedAt: now,
			...overrides,
		};
	}

	function setup() {
		const subscriptionService = {
			subscribe: mock(async (): Promise<SubscriptionResult> => ({ status: "ok", checkout })),
		};
		const notificationService = {
			processNotification: mock(async (): Promise<NotificationResult> => ({ status: "ok" })),
		};
		const verifyNotification = mock((): boolean => true);
		const transactionRepository = {
			getTransactionByOrderIdAndUserId: mock(async (): Promise<TransactionRow | undefined> => transactionRow()),
		};
		const service = createTransactionService({
			transactionRepository,
			subscriptionService,
			notificationService,
			verifyNotification,
		});
		return { subscriptionService, notificationService, verifyNotification, transactionRepository, service };
	}

	describe("transaction service", () => {
		test("subscribe returns the checkout and passes the caller through", async () => {
			const { subscriptionService, service } = setup();

			const result = await service.subscribe("premium", sessionUser);

			expect(result).toEqual(checkout);
			expect(subscriptionService.subscribe).toHaveBeenCalledWith("premium", sessionUser);
		});

		test("subscribe reports a missing product as not found", async () => {
			const { subscriptionService, service } = setup();
			subscriptionService.subscribe.mockResolvedValueOnce({ status: "not_found" });

			await expect(service.subscribe("missing", sessionUser)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Produk tidak ditemukan.",
			});
		});

		test("subscribe refuses a premium member as unprocessable content", async () => {
			const { subscriptionService, service } = setup();
			subscriptionService.subscribe.mockResolvedValueOnce({ status: "already_premium" });

			const error = await service
				.subscribe("premium", { ...sessionUser, premiumExpiresAt: new Date("2100-01-01") })
				.catch((error: unknown) => error);

			expect(error).toBeInstanceOf(DomainError);
			expect(error).toMatchObject({ code: "UNPROCESSABLE_CONTENT", message: "Kamu sudah menjadi member premium." });
		});

		test("subscribe reports a gateway failure as a server error", async () => {
			const { subscriptionService, service } = setup();
			subscriptionService.subscribe.mockResolvedValueOnce({ status: "payment_failed" });

			await expect(service.subscribe("premium", sessionUser)).rejects.toMatchObject({
				code: "INTERNAL_SERVER_ERROR",
				message: "Gagal memproses pembayaran. Silahkan coba lagi.",
			});
		});

		test("status reports a missing order as not found", async () => {
			const { transactionRepository, service } = setup();
			transactionRepository.getTransactionByOrderIdAndUserId.mockResolvedValueOnce(undefined);

			const error = await service.getTransactionStatus("order-1", sessionUser).catch((error: unknown) => error);

			expect(error).toBeInstanceOf(DomainError);
			expect(error).toMatchObject({ code: "NOT_FOUND", message: "Transaksi tidak ditemukan" });
			expect(transactionRepository.getTransactionByOrderIdAndUserId).toHaveBeenCalledWith("order-1", sessionUser.id);
		});

		test("status maps the stored row onto the response", async () => {
			const { transactionRepository, service } = setup();
			transactionRepository.getTransactionByOrderIdAndUserId.mockResolvedValueOnce(
				transactionRow({
					status: "failed",
					failureCode: "card_declined",
					failureDetail: "Ditolak",
					paidAt: purchaseDate,
				}),
			);

			await expect(service.getTransactionStatus("order-1", sessionUser)).resolves.toEqual({
				status: "failed",
				failureCode: "card_declined",
				failureDetail: "Ditolak",
				paidAt: purchaseDate.toISOString(),
			});

			transactionRepository.getTransactionByOrderIdAndUserId.mockResolvedValueOnce(
				transactionRow({ status: "pending", failureCode: "insufficient_balance", failureDetail: null }),
			);

			await expect(service.getTransactionStatus("order-1", sessionUser)).resolves.toEqual({
				status: "pending",
				failureCode: "insufficient_balance",
				failureDetail: null,
				paidAt: null,
			});
		});

		test("processNotification verifies the signature before anything else", async () => {
			const { notificationService, service, verifyNotification } = setup();
			verifyNotification.mockReturnValueOnce(false);

			await expect(service.processNotification(payload, purchaseDate)).rejects.toMatchObject({
				code: "UNAUTHORIZED",
				message: "Invalid webhook signature.",
			});
			expect(verifyNotification).toHaveBeenCalledWith(payload);
			expect(notificationService.processNotification).not.toHaveBeenCalled();

			const failure = new Error("no server key");
			const log = spyOn(console, "error").mockImplementation(() => {});
			verifyNotification.mockImplementationOnce(() => {
				throw failure;
			});
			try {
				await expect(service.processNotification(payload, purchaseDate)).rejects.toMatchObject({
					code: "INTERNAL_SERVER_ERROR",
					message: "Gagal memverifikasi pembayaran.",
				});
				expect(log).toHaveBeenCalledWith("payment notification verification failed", failure);
			} finally {
				log.mockRestore();
			}
			expect(notificationService.processNotification).not.toHaveBeenCalled();
		});

		test("processNotification passes the order and purchase date through", async () => {
			const { notificationService, service } = setup();

			await expect(service.processNotification(payload, purchaseDate)).resolves.toEqual({ status: "ok" });
			expect(notificationService.processNotification).toHaveBeenCalledWith(payload.order_id, purchaseDate);
		});

		test("processNotification returns the benign outcomes as they are", async () => {
			const { notificationService, service } = setup();

			for (const status of ["not_found", "already_processed", "user_deleted"] as const) {
				notificationService.processNotification.mockResolvedValueOnce({ status });
				await expect(service.processNotification(payload, purchaseDate)).resolves.toEqual({ status });
			}
		});

		test("processNotification reports provider failures as server errors", async () => {
			const { notificationService, service } = setup();

			for (const [status, message] of [
				["verification_failed", "Gagal memverifikasi status transaksi."],
				["processing_failed", "Gagal memproses transaksi."],
				["update_failed", "Gagal memperbarui status transaksi."],
				["amount_mismatch", "Nominal pembayaran tidak sesuai."],
			] as const) {
				notificationService.processNotification.mockResolvedValueOnce({ status });
				await expect(service.processNotification(payload, purchaseDate)).rejects.toMatchObject({
					code: "INTERNAL_SERVER_ERROR",
					message,
				});
			}
		});
	});
});
