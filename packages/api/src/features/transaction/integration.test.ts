import { afterAll, beforeAll, describe, expect, spyOn, test } from "bun:test";
import { db } from "@bimbelbeta/db";
import { user } from "@bimbelbeta/db/schema/auth";
import { product, transaction } from "@bimbelbeta/db/schema/transaction";
import { call } from "@orpc/server";
import { eq } from "drizzle-orm";
import { appRouter } from "@/routers";
import { makeSession } from "@/test-fixtures";
import { calculateFixedDateExpiry, resolveNotificationOutcome } from "./domain";
import type { PaymentStatusUpdate, Settlement, TransactionWithProduct } from "./domain";
import { isMidtransProduction, midtransProvider } from "./providers/midtrans";
import { createTransactionRepository } from "./repository";
import { createTransactionService } from "./service";

const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
const id = `transaction-it-${crypto.randomUUID()}`;
const session = makeSession({ id, premiumExpiresAt: new Date("2100-01-01"), tryoutCredits: 0 });
const options = { context: { session } };
const orders: string[] = [];
const products: string[] = [];

describe.skipIf(!enabled)("transaction feature slice", () => {
	beforeAll(async () => {
		await db
			.insert(user)
			.values({ id, name: id, email: `${id}@example.com`, role: "user", premiumExpiresAt: new Date("2100-01-01") });
	});

	afterAll(async () => {
		for (const orderId of orders) await db.delete(transaction).where(eq(transaction.id, orderId));
		for (const productId of products) await db.delete(product).where(eq(product.id, productId));
		await db.delete(user).where(eq(user.id, id));
	});

	test("keeps refusing a premium member with UNPROCESSABLE_CONTENT", async () => {
		const [plan] = await db
			.insert(product)
			.values({
				name: "Premium member",
				slug: `${id}-premium`,
				price: "10000",
				type: "subscription",
				variant: "fixed_date",
				fixedExpiryMonth: 12,
				fixedExpiryDay: 31,
			})
			.returning();
		products.push(plan!.id);

		await expect(call(appRouter.transaction.subscribe, { slug: plan!.slug }, options)).rejects.toMatchObject({
			code: "UNPROCESSABLE_CONTENT",
			message: "Kamu sudah menjadi member premium.",
		});
	});

	test("reads a member transaction status and reports a missing one as NOT_FOUND", async () => {
		const [plan] = await db
			.insert(product)
			.values({
				name: "Status",
				slug: `${id}-status`,
				price: "10000",
				type: "product",
				variant: "credits",
				credits: 5,
			})
			.returning();
		products.push(plan!.id);

		const paidAt = new Date("2025-06-01T12:00:00Z");
		const failedOrderId = `${id}-failed`;
		const settledOrderId = `${id}-settled`;
		await db.insert(transaction).values([
			{
				id: failedOrderId,
				userId: id,
				productId: plan!.id,
				grossAmount: "10000",
				status: "failed",
				failureCode: "card_declined",
				failureDetail: "Ditolak",
			},
			{
				id: settledOrderId,
				userId: id,
				productId: plan!.id,
				grossAmount: "10000",
				status: "success",
				paidAt,
			},
		]);
		orders.push(failedOrderId, settledOrderId);

		await expect(call(appRouter.transaction.status, { orderId: failedOrderId }, options)).resolves.toEqual({
			status: "failed",
			failureCode: "card_declined",
			failureDetail: "Ditolak",
			paidAt: null,
		});

		await expect(call(appRouter.transaction.status, { orderId: settledOrderId }, options)).resolves.toEqual({
			status: "success",
			failureCode: null,
			failureDetail: null,
			paidAt: paidAt.toISOString(),
		});

		await expect(call(appRouter.transaction.status, { orderId: `${id}-missing` }, options)).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "Transaksi tidak ditemukan",
		});

		await expect(
			call(appRouter.transaction.status, { orderId: settledOrderId }, { context: { session: null } }),
		).rejects.toMatchObject({ code: "UNAUTHORIZED" });
	});

	test("claims a previously failed order and clears its failure", async () => {
		const [plan] = await db
			.insert(product)
			.values({
				name: "Late payment",
				slug: `${id}-late`,
				price: "10000",
				type: "product",
				variant: "credits",
				credits: 1,
			})
			.returning();
		products.push(plan!.id);

		const orderId = `${id}-late-paid`;
		await db.insert(transaction).values({
			id: orderId,
			userId: id,
			productId: plan!.id,
			grossAmount: "10000",
			status: "failed",
			failureCode: "payment_expired",
			failureDetail: "Kedaluwarsa",
		});
		orders.push(orderId);

		const paidAt = new Date("2025-06-02T08:00:00Z");
		await expect(
			createTransactionRepository(db).claimTransactionByOrderId(orderId, {
				purchaseDate: paidAt,
				settlement: { providerTransactionId: null, amountPaid: null, paymentMethod: null },
			}),
		).resolves.toBe(true);

		const [row] = await db.select().from(transaction).where(eq(transaction.id, orderId));
		expect(row).toMatchObject({ status: "success", paidAt, failureCode: null, failureDetail: null });
	});
});

function makeTransactionWithProduct(overrides?: Partial<TransactionWithProduct["tx"]>): TransactionWithProduct {
	return {
		tx: {
			id: "tx-test-1",
			userId: "user-1",
			grossAmount: "10000",
			paidAt: null,
			...overrides,
		},
		prodSlug: "premium-monthly",
		prodVariant: "monthly",
		prodFixedExpiryMonth: null,
		prodFixedExpiryDay: null,
		prodDurationDays: 30,
		prodCredits: null,
	};
}

describe("transaction reliability and domain rules", () => {
	test("resolveNotificationOutcome fails closed on missing or non-numeric amountPaid", () => {
		const purchaseDate = new Date("2026-06-01T00:00:00.000Z");
		const existing = makeTransactionWithProduct({ grossAmount: "10000" });

		expect(resolveNotificationOutcome({ status: "paid" }, existing, purchaseDate)).toEqual({
			action: "amount_mismatch",
			expected: "10000",
			received: "",
		});
		expect(resolveNotificationOutcome({ status: "paid", amountPaid: "" }, existing, purchaseDate)).toEqual({
			action: "amount_mismatch",
			expected: "10000",
			received: "",
		});
		expect(resolveNotificationOutcome({ status: "paid", amountPaid: "   " }, existing, purchaseDate)).toEqual({
			action: "amount_mismatch",
			expected: "10000",
			received: "   ",
		});
		expect(resolveNotificationOutcome({ status: "paid", amountPaid: "not-a-number" }, existing, purchaseDate)).toEqual({
			action: "amount_mismatch",
			expected: "10000",
			received: "not-a-number",
		});
		expect(resolveNotificationOutcome({ status: "paid", amountPaid: "Infinity" }, existing, purchaseDate)).toEqual({
			action: "amount_mismatch",
			expected: "10000",
			received: "Infinity",
		});
		expect(resolveNotificationOutcome({ status: "paid", amountPaid: "9999" }, existing, purchaseDate)).toEqual({
			action: "amount_mismatch",
			expected: "10000",
			received: "9999",
		});
		expect(
			resolveNotificationOutcome({ status: "paid", amountPaid: "10000.00" }, existing, purchaseDate),
		).toMatchObject({
			action: "process_success",
			userId: "user-1",
		});
		expect(
			resolveNotificationOutcome({ status: "paid" }, makeTransactionWithProduct({ grossAmount: null }), purchaseDate),
		).toMatchObject({
			action: "process_success",
			userId: "user-1",
		});
	});

	test("calculateFixedDateExpiry computes deterministically in Asia/Jakarta across year boundary", () => {
		// 2026-12-31T18:00:00Z is 2027-01-01T01:00:00+07:00
		expect(calculateFixedDateExpiry(new Date("2026-12-31T18:00:00.000Z"), 1, 1).toISOString()).toBe(
			"2027-12-31T17:00:00.000Z",
		);
		// 2026-12-31T17:00:00Z is exactly 2027-01-01T00:00:00+07:00
		expect(calculateFixedDateExpiry(new Date("2026-12-31T17:00:00.000Z"), 1, 1).toISOString()).toBe(
			"2026-12-31T17:00:00.000Z",
		);
		// 2026-12-31T16:59:59Z is 2026-12-31T23:59:59+07:00
		expect(calculateFixedDateExpiry(new Date("2026-12-31T16:59:59.000Z"), 12, 31).toISOString()).toBe(
			"2027-12-30T17:00:00.000Z",
		);
		// 2026-12-31T18:00:00Z is 2027-01-01T01:00:00+07:00; May 31 is later in 2027
		expect(calculateFixedDateExpiry(new Date("2026-12-31T18:00:00.000Z"), 5, 31).toISOString()).toBe(
			"2027-05-30T17:00:00.000Z",
		);
	});

	test("processNotification short-circuits already paid transactions before fetchStatus", async () => {
		let fetchStatusCalls = 0;
		const service = createTransactionService({
			transactionRepository: {
				createTransaction: async () => undefined,
				getTransactionByOrderIdAndUserId: async () => undefined,
				getTransactionWithProductByOrderId: async () =>
					makeTransactionWithProduct({ paidAt: new Date("2026-06-01T00:00:00.000Z") }),
				updateTransactionStatus: async () => {},
				failExpiredPendingTransactions: async () => 0,
			},
			productRepository: { getProductBySlug: async () => undefined },
			userRepository: { getUserById: async () => undefined },
			paymentProvider: {
				name: "fake",
				createCheckout: async () => ({ provider: "fake", redirectUrl: "https://example.test" }),
				verifyNotification: () => true,
				getNotificationOrderId: () => "tx-test-1",
				fetchStatus: async () => {
					fetchStatusCalls += 1;
					return { status: "paid", amountPaid: "10000" };
				},
			},
			process: async () => true,
		});

		const result = await service.processNotification({}, new Date("2026-06-01T01:00:00.000Z"));
		expect(result).toEqual({ status: "already_processed" });
		expect(fetchStatusCalls).toBe(0);
	});

	test("subscribe marks transaction failed with provider_error when checkout fails", async () => {
		const updates: { orderId: string; update: PaymentStatusUpdate & Settlement }[] = [];
		const service = createTransactionService({
			transactionRepository: {
				createTransaction: async () => undefined,
				getTransactionByOrderIdAndUserId: async () => undefined,
				getTransactionWithProductByOrderId: async () => undefined,
				updateTransactionStatus: async (orderId, update) => {
					updates.push({ orderId, update });
				},
				failExpiredPendingTransactions: async () => 0,
			},
			productRepository: {
				getProductBySlug: async () => ({
					id: "prod-1",
					name: "Monthly",
					slug: "monthly",
					description: null,
					price: "10000",
					type: "subscription",
					variant: "monthly",
					fixedExpiryMonth: null,
					fixedExpiryDay: null,
					durationDays: 30,
					credits: null,
					createdAt: new Date(),
					updatedAt: new Date(),
					deletedAt: null,
				}),
			},
			userRepository: {
				getUserById: async () => ({
					id: "user-stale-session",
					name: "Member",
					email: "member@example.com",
					emailVerified: true,
					image: null,
					role: "user",
					username: null,
					displayUsername: null,
					targetUniversityId: null,
					targetStudyProgramId: null,
					tryoutCredits: 0,
					premiumExpiresAt: null,
					createdAt: new Date(),
					updatedAt: new Date(),
				}),
			},
			paymentProvider: {
				name: "fake",
				createCheckout: async () => {
					throw new Error("provider down");
				},
				verifyNotification: () => true,
				getNotificationOrderId: () => "",
				fetchStatus: async () => ({ status: "unknown" }),
			},
			process: async () => false,
		});

		const staleUser = makeSession({ id: "user-stale-session", premiumExpiresAt: null }).user;
		await expect(service.subscribe("monthly", staleUser)).rejects.toMatchObject({
			code: "INTERNAL_SERVER_ERROR",
			message: "Pembayaran gagal diproses. Coba lagi.",
		});
		expect(updates).toHaveLength(1);
		expect(updates[0]?.update).toMatchObject({
			status: "failed",
			failure: "provider_error",
			providerTransactionId: null,
			amountPaid: null,
			paymentMethod: null,
		});
	});

	test("subscribe rejects stale non-premium session when DB shows active premium", async () => {
		let createdTransaction = false;
		let calledCheckout = false;
		const service = createTransactionService({
			transactionRepository: {
				createTransaction: async () => {
					createdTransaction = true;
					return undefined;
				},
				getTransactionByOrderIdAndUserId: async () => undefined,
				getTransactionWithProductByOrderId: async () => undefined,
				updateTransactionStatus: async () => {},
				failExpiredPendingTransactions: async () => 0,
			},
			productRepository: {
				getProductBySlug: async () => ({
					id: "prod-1",
					name: "Monthly",
					slug: "monthly",
					description: null,
					price: "10000",
					type: "subscription",
					variant: "monthly",
					fixedExpiryMonth: null,
					fixedExpiryDay: null,
					durationDays: 30,
					credits: null,
					createdAt: new Date(),
					updatedAt: new Date(),
					deletedAt: null,
				}),
			},
			userRepository: {
				getUserById: async () => ({
					id: "user-already-premium",
					name: "Member",
					email: "member@example.com",
					emailVerified: true,
					image: null,
					role: "user",
					username: null,
					displayUsername: null,
					targetUniversityId: null,
					targetStudyProgramId: null,
					tryoutCredits: 0,
					premiumExpiresAt: new Date("2100-01-01T00:00:00.000Z"),
					createdAt: new Date(),
					updatedAt: new Date(),
				}),
			},
			paymentProvider: {
				name: "fake",
				createCheckout: async () => {
					calledCheckout = true;
					return { provider: "fake", redirectUrl: "https://example.test" };
				},
				verifyNotification: () => true,
				getNotificationOrderId: () => "",
				fetchStatus: async () => ({ status: "unknown" }),
			},
			process: async () => false,
		});

		const staleUser = makeSession({ id: "user-already-premium", premiumExpiresAt: null }).user;
		await expect(service.subscribe("monthly", staleUser)).rejects.toMatchObject({
			code: "UNPROCESSABLE_CONTENT",
			message: "Kamu sudah menjadi member premium.",
		});
		expect(createdTransaction).toBe(false);
		expect(calledCheckout).toBe(false);
	});

	test("isMidtransProduction respects MIDTRANS_IS_PRODUCTION override and defaults to NODE_ENV", () => {
		expect(isMidtransProduction({ MIDTRANS_IS_PRODUCTION: "true", NODE_ENV: "development" })).toBe(true);
		expect(isMidtransProduction({ MIDTRANS_IS_PRODUCTION: "false", NODE_ENV: "production" })).toBe(false);
		expect(isMidtransProduction({ NODE_ENV: "production" })).toBe(true);
		expect(isMidtransProduction({ NODE_ENV: "test" })).toBe(false);
	});

	test("midtransProvider.fetchStatus URL-encodes orderId", async () => {
		const originalServerKey = process.env.MIDTRANS_SERVER_KEY;
		process.env.MIDTRANS_SERVER_KEY = "test-key";
		const seenUrls: string[] = [];
		const fetchSpy = spyOn(globalThis, "fetch").mockImplementation(
			Object.assign(
				async (input: string | URL | Request) => {
					seenUrls.push(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
					return new Response(
						JSON.stringify({ transaction_status: "settlement", fraud_status: "accept", gross_amount: "10000" }),
						{ status: 200 },
					);
				},
				{ preconnect: () => {} },
			),
		);
		try {
			await midtransProvider.fetchStatus("tx/123?foo=bar#baz");
			expect(seenUrls).toHaveLength(1);
			expect(seenUrls[0]).toContain("/v2/tx%2F123%3Ffoo%3Dbar%23baz/status");
		} finally {
			fetchSpy.mockRestore();
			if (originalServerKey === undefined) delete process.env.MIDTRANS_SERVER_KEY;
			else process.env.MIDTRANS_SERVER_KEY = originalServerKey;
		}
	});
});
