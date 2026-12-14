import { describe, expect, mock, spyOn, test } from "bun:test";
import type { Session } from "@/context";
import { DomainError } from "@/lib/domain-error";
import { PaymentError, type PaymentEvent, type Settlement, type TransactionWithProduct } from "./domain";
import type { TransactionRow } from "./repository";
import {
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

describe("transaction service", () => {
	const now = new Date();
	const purchaseDate = new Date("2025-01-15T10:00:00Z");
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
		updatedAt: now,
		deletedAt: null,
	};
	const checkout = { provider: "midtrans", token: "token", redirectUrl: "https://pay.example.com" };
	const payload = { orderId: "order-1" };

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

	function transactionWithProduct(overrides: Partial<TransactionWithProduct> = {}): TransactionWithProduct {
		return {
			prodSlug: "credits",
			prodVariant: "credits",
			prodFixedExpiryMonth: null,
			prodFixedExpiryDay: null,
			prodDurationDays: null,
			prodCredits: 5,
			tx: transactionRow({
				orderedAt: purchaseDate,
				createdAt: purchaseDate,
				updatedAt: purchaseDate,
				expiresAt: null,
			}),
			...overrides,
		};
	}

	function setup() {
		const productRepository = {
			getProductBySlug: mock(async (): Promise<typeof plan | undefined> => plan),
		};
		const transactionRepository = {
			createTransaction: mock(async (): Promise<TransactionRow | undefined> => transactionRow()),
			getTransactionByOrderIdAndUserId: mock(async (): Promise<TransactionRow | undefined> => transactionRow()),
			getTransactionWithProductByOrderId: mock(async (): Promise<TransactionWithProduct | undefined> =>
				transactionWithProduct(),
			),
			updateTransactionStatus: mock(async (_orderId: string, _update: { status: "pending" | "failed" }) => {}),
		};
		const paymentProvider = {
			name: "midtrans",
			createCheckout: mock(async () => checkout),
			verifyNotification: mock((): boolean => true),
			getNotificationOrderId: (notification: typeof payload) => notification.orderId,
			fetchStatus: mock(async (): Promise<PaymentEvent> => ({ status: "pending" })),
		};
		const process = mock(async (): Promise<boolean> => true);
		const service = createTransactionService({
			transactionRepository,
			productRepository,
			paymentProvider,
			returnUrl: "http://localhost:3000/premium",
			process,
		});
		return { productRepository, transactionRepository, paymentProvider, process, service };
	}

	describe("subscribe", () => {
		test("records the transaction before requesting checkout", async () => {
			const { transactionRepository, paymentProvider, service } = setup();
			paymentProvider.createCheckout.mockImplementation(async () => {
				expect(transactionRepository.createTransaction).toHaveBeenCalledTimes(1);
				return checkout;
			});

			expect(await service.subscribe("premium", sessionUser)).toEqual(checkout);
			expect(transactionRepository.createTransaction).toHaveBeenCalledTimes(1);
		});

		test("rejects missing products and existing premium memberships", async () => {
			const { productRepository, transactionRepository, service } = setup();
			productRepository.getProductBySlug.mockResolvedValueOnce(undefined);

			await expect(service.subscribe("missing", sessionUser)).rejects.toMatchObject({
				code: "NOT_FOUND",
				message: "Produk tidak ditemukan.",
			});

			const error = await service
				.subscribe("premium", { ...sessionUser, premiumExpiresAt: new Date("2100-01-01") })
				.catch((caught: unknown) => caught);

			expect(error).toBeInstanceOf(DomainError);
			expect(error).toMatchObject({ code: "UNPROCESSABLE_CONTENT", message: "Kamu sudah menjadi member premium." });
			expect(transactionRepository.createTransaction).not.toHaveBeenCalled();
		});

		test("propagates a failed transaction write without requesting checkout", async () => {
			const { transactionRepository, paymentProvider, service } = setup();
			transactionRepository.createTransaction.mockRejectedValueOnce(new Error("insert failed"));

			await expect(service.subscribe("premium", sessionUser)).rejects.toThrow("insert failed");
			expect(paymentProvider.createCheckout).not.toHaveBeenCalled();
		});

		test("reports a failed checkout as a server error and logs the provider error", async () => {
			const { paymentProvider, service } = setup();
			const failure = new PaymentError("PROVIDER_REJECTED", "rejected");
			paymentProvider.createCheckout.mockRejectedValueOnce(failure);
			const log = spyOn(console, "error").mockImplementation(() => {});
			try {
				await expect(service.subscribe("premium", sessionUser)).rejects.toMatchObject({
					code: "INTERNAL_SERVER_ERROR",
					message: "Gagal memproses pembayaran. Silahkan coba lagi.",
				});
				expect(log).toHaveBeenCalledWith("payment checkout failed", failure);
			} finally {
				log.mockRestore();
			}
		});
	});

	describe("getTransactionStatus", () => {
		test("reports a missing order as not found", async () => {
			const { transactionRepository, service } = setup();
			transactionRepository.getTransactionByOrderIdAndUserId.mockResolvedValueOnce(undefined);

			const error = await service.getTransactionStatus("order-1", sessionUser).catch((caught: unknown) => caught);

			expect(error).toBeInstanceOf(DomainError);
			expect(error).toMatchObject({ code: "NOT_FOUND", message: "Transaksi tidak ditemukan" });
			expect(transactionRepository.getTransactionByOrderIdAndUserId).toHaveBeenCalledWith("order-1", sessionUser.id);
		});

		test("maps the stored row onto the response", async () => {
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
	});

	describe("processNotification", () => {
		test("verifies the signature before anything else", async () => {
			const { transactionRepository, paymentProvider, service } = setup();
			paymentProvider.verifyNotification.mockReturnValueOnce(false);

			await expect(service.processNotification(payload, purchaseDate)).rejects.toMatchObject({
				code: "UNAUTHORIZED",
				message: "Invalid webhook signature.",
			});
			expect(paymentProvider.verifyNotification).toHaveBeenCalledWith(payload);
			expect(transactionRepository.getTransactionWithProductByOrderId).not.toHaveBeenCalled();

			const failure = new Error("no server key");
			const log = spyOn(console, "error").mockImplementation(() => {});
			paymentProvider.verifyNotification.mockImplementationOnce(() => {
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
			expect(transactionRepository.getTransactionWithProductByOrderId).not.toHaveBeenCalled();
		});

		test("updates pending transactions", async () => {
			const { transactionRepository, service } = setup();
			expect(await service.processNotification(payload, purchaseDate)).toEqual({ status: "ok" });
			expect(transactionRepository.updateTransactionStatus).toHaveBeenCalledWith("order-1", {
				status: "pending",
				failure: undefined,
				detail: undefined,
				providerTransactionId: null,
				amountPaid: null,
				paymentMethod: null,
			});
		});

		test("applies benefits once for a paid transaction", async () => {
			const { paymentProvider, process, service } = setup();
			paymentProvider.fetchStatus.mockResolvedValue({ status: "paid" });
			expect(await service.processNotification(payload, purchaseDate)).toEqual({ status: "ok" });
			expect(process).toHaveBeenCalledTimes(1);
		});

		test("reports already_processed when the payment was claimed elsewhere", async () => {
			const { paymentProvider, process, service } = setup();
			paymentProvider.fetchStatus.mockResolvedValue({ status: "paid" });
			process.mockResolvedValue(false);
			expect(await service.processNotification(payload, purchaseDate)).toEqual({ status: "already_processed" });
		});

		test("returns user_deleted when the transaction owner no longer exists", async () => {
			const { transactionRepository, paymentProvider, service } = setup();
			transactionRepository.getTransactionWithProductByOrderId.mockResolvedValueOnce(
				transactionWithProduct({ tx: transactionRow({ userId: null }) }),
			);
			paymentProvider.fetchStatus.mockResolvedValue({ status: "paid" });
			expect(await service.processNotification(payload, purchaseDate)).toEqual({ status: "user_deleted" });
		});

		test("reports a failed benefit write as a server error and keeps a trace", async () => {
			const { paymentProvider, process, service } = setup();
			paymentProvider.fetchStatus.mockResolvedValue({ status: "paid" });
			process.mockRejectedValue(new Error("processing failed"));
			const log = spyOn(console, "error").mockImplementation(() => {});
			try {
				await expect(service.processNotification(payload, purchaseDate)).rejects.toMatchObject({
					code: "INTERNAL_SERVER_ERROR",
					message: "Gagal memproses transaksi.",
				});
				expect(log).toHaveBeenCalled();
			} finally {
				log.mockRestore();
			}
		});

		test("returns not_found for unknown transactions without calling the provider", async () => {
			const { transactionRepository, paymentProvider, service } = setup();
			transactionRepository.getTransactionWithProductByOrderId.mockResolvedValueOnce(undefined);
			expect(await service.processNotification({ orderId: "missing" }, purchaseDate)).toEqual({ status: "not_found" });
			expect(paymentProvider.fetchStatus).not.toHaveBeenCalled();
			expect(transactionRepository.updateTransactionStatus).not.toHaveBeenCalled();
		});

		test("reports a failed status fetch as a server error and logs the provider error", async () => {
			const { paymentProvider, service } = setup();
			const failure = new PaymentError("PROVIDER_UNAVAILABLE", "down");
			paymentProvider.fetchStatus.mockRejectedValue(failure);
			const log = spyOn(console, "error").mockImplementation(() => {});
			try {
				await expect(service.processNotification(payload, purchaseDate)).rejects.toMatchObject({
					code: "INTERNAL_SERVER_ERROR",
					message: "Gagal memverifikasi status transaksi.",
				});
				expect(log).toHaveBeenCalledWith("payment status fetch failed", failure);
			} finally {
				log.mockRestore();
			}
		});

		test("records the failure reason when a payment fails", async () => {
			const { transactionRepository, paymentProvider, service } = setup();
			paymentProvider.fetchStatus.mockResolvedValue({
				status: "failed",
				failure: "insufficient_balance",
				detail: "Saldo tidak cukup",
			});
			expect(await service.processNotification(payload, purchaseDate)).toEqual({ status: "ok" });
			expect(transactionRepository.updateTransactionStatus).toHaveBeenCalledWith("order-1", {
				status: "failed",
				failure: "insufficient_balance",
				detail: "Saldo tidak cukup",
				providerTransactionId: null,
				amountPaid: null,
				paymentMethod: null,
			});
		});

		test("stores what the provider reported as settled", async () => {
			const { transactionRepository, paymentProvider, service } = setup();
			paymentProvider.fetchStatus.mockResolvedValue({
				status: "failed",
				failure: "card_declined",
				paymentMethod: "qris",
				amountPaid: "10000.00",
				providerTransactionId: "midtrans-123",
			});
			expect(await service.processNotification(payload, purchaseDate)).toEqual({ status: "ok" });
			expect(transactionRepository.updateTransactionStatus).toHaveBeenCalledWith(
				"order-1",
				expect.objectContaining({
					paymentMethod: "qris",
					amountPaid: "10000.00",
					providerTransactionId: "midtrans-123",
				}),
			);
		});

		test("refuses a payment whose amount does not match the order", async () => {
			const { paymentProvider, process, service } = setup();
			paymentProvider.fetchStatus.mockResolvedValue({ status: "paid", amountPaid: "1.00" });
			const log = spyOn(console, "error").mockImplementation(() => {});
			try {
				await expect(service.processNotification(payload, purchaseDate)).rejects.toMatchObject({
					code: "INTERNAL_SERVER_ERROR",
					message: "Nominal pembayaran tidak sesuai.",
				});
			} finally {
				log.mockRestore();
			}
			expect(process).not.toHaveBeenCalled();
		});

		test("reports a failed status update as a server error", async () => {
			const { transactionRepository, service } = setup();
			transactionRepository.updateTransactionStatus.mockRejectedValue(new Error("update failed"));
			const log = spyOn(console, "error").mockImplementation(() => {});
			try {
				await expect(service.processNotification(payload, purchaseDate)).rejects.toMatchObject({
					code: "INTERNAL_SERVER_ERROR",
					message: "Gagal memperbarui status transaksi.",
				});
			} finally {
				log.mockRestore();
			}
		});
	});
});
