import { describe, expect, test } from "bun:test";
import {
	calculateFixedDateExpiry,
	calculateMonthlyExpiry,
	calculatePurchaseBenefits,
	type PurchaseBenefits,
	resolveNotificationOutcome,
	type TransactionWithProduct,
} from "./domain";

// ─── calculateFixedDateExpiry ──────────────────────────────────────────────────
describe("calculateFixedDateExpiry", () => {
	test("returns this year's expiry when purchase date is before it", () => {
		// Purchase on Jan 1, expiry set for Dec 31 of same year
		const purchaseDate = new Date(2025, 0, 1); // 2025-01-01
		const result = calculateFixedDateExpiry(purchaseDate, 12, 31);
		expect(result).toEqual(new Date(2025, 11, 31));
	});

	test("returns next year's expiry when purchase date is after the fixed date", () => {
		// Purchase on Dec 31, expiry was June 30 — already passed, so next year
		const purchaseDate = new Date(2025, 11, 31); // 2025-12-31
		const result = calculateFixedDateExpiry(purchaseDate, 6, 30);
		expect(result).toEqual(new Date(2026, 5, 30));
	});

	test("returns this year's expiry when purchase date equals the fixed date", () => {
		// Purchase exactly on the expiry date — not strictly after, so this year
		const purchaseDate = new Date(2025, 5, 30); // 2025-06-30
		const result = calculateFixedDateExpiry(purchaseDate, 6, 30);
		expect(result).toEqual(new Date(2025, 5, 30));
	});

	test("returns next year when purchase date is one day after fixed date", () => {
		const purchaseDate = new Date(2025, 5, 30); // 2025-06-30
		// Fixed date is June 29, purchase is June 30 → next year
		const result = calculateFixedDateExpiry(purchaseDate, 6, 29);
		expect(result).toEqual(new Date(2026, 5, 29));
	});
});

// ─── calculateMonthlyExpiry ────────────────────────────────────────────────────
describe("calculateMonthlyExpiry", () => {
	test("adds duration days to purchase date", () => {
		const purchaseDate = new Date(2025, 0, 1); // 2025-01-01
		const result = calculateMonthlyExpiry(purchaseDate, 30);
		expect(result).toEqual(new Date(2025, 0, 31)); // 2025-01-31
	});

	test("handles month overflow correctly", () => {
		const purchaseDate = new Date(2025, 0, 20); // 2025-01-20
		const result = calculateMonthlyExpiry(purchaseDate, 30);
		// 2025-01-20 + 30 days = 2025-02-19
		expect(result).toEqual(new Date(2025, 1, 19));
	});

	test("handles 365-day annual plan", () => {
		const purchaseDate = new Date(2025, 0, 1); // 2025-01-01
		const result = calculateMonthlyExpiry(purchaseDate, 365);
		expect(result).toEqual(new Date(2026, 0, 1)); // 2026-01-01
	});

	test("does not mutate the input date", () => {
		const purchaseDate = new Date(2025, 0, 1);
		const original = purchaseDate.getTime();
		calculateMonthlyExpiry(purchaseDate, 30);
		expect(purchaseDate.getTime()).toBe(original);
	});
});

// ─── calculatePurchaseBenefits ─────────────────────────────────────────────────
describe("calculatePurchaseBenefits", () => {
	const purchaseDate = new Date(2025, 0, 1); // 2025-01-01

	// fixed_date variant
	describe("fixed_date variant", () => {
		const fixedDateTx = {
			prodVariant: "fixed_date" as const,
			prodFixedExpiryMonth: 12,
			prodFixedExpiryDay: 31,
			prodDurationDays: null,
			prodCredits: null,
		};

		test("grantsPremium is true", () => {
			expect(
				calculatePurchaseBenefits(fixedDateTx as Parameters<typeof calculatePurchaseBenefits>[0], purchaseDate)
					.grantsPremium,
			).toBe(true);
		});

		test("grantsCredits is false when no credits", () => {
			expect(
				calculatePurchaseBenefits(fixedDateTx as Parameters<typeof calculatePurchaseBenefits>[0], purchaseDate)
					.grantsCredits,
			).toBe(false);
		});

		test("creditsToAdd is null when no credits", () => {
			expect(
				calculatePurchaseBenefits(fixedDateTx as Parameters<typeof calculatePurchaseBenefits>[0], purchaseDate)
					.creditsToAdd,
			).toBeNull();
		});

		test("premiumExpiry is set to fixed date", () => {
			const result = calculatePurchaseBenefits(
				fixedDateTx as Parameters<typeof calculatePurchaseBenefits>[0],
				purchaseDate,
			);
			expect(result.premiumExpiry).toEqual(new Date(2025, 11, 31));
		});

		test("with credits: grantsCredits is true and creditsToAdd is set", () => {
			const txWithCredits = { ...fixedDateTx, prodCredits: 5 };
			const result = calculatePurchaseBenefits(
				txWithCredits as Parameters<typeof calculatePurchaseBenefits>[0],
				purchaseDate,
			);
			expect(result.grantsCredits).toBe(true);
			expect(result.creditsToAdd).toBe(5);
		});
	});

	// monthly variant
	describe("monthly variant", () => {
		const monthlyTx = {
			prodVariant: "monthly" as const,
			prodFixedExpiryMonth: null,
			prodFixedExpiryDay: null,
			prodDurationDays: 30,
			prodCredits: null,
		};

		test("grantsPremium is true", () => {
			expect(
				calculatePurchaseBenefits(monthlyTx as Parameters<typeof calculatePurchaseBenefits>[0], purchaseDate)
					.grantsPremium,
			).toBe(true);
		});

		test("premiumExpiry is purchase date plus duration days", () => {
			const result = calculatePurchaseBenefits(
				monthlyTx as Parameters<typeof calculatePurchaseBenefits>[0],
				purchaseDate,
			);
			expect(result.premiumExpiry).toEqual(new Date(2025, 0, 31));
		});

		test("grantsCredits is false when prodCredits is null", () => {
			expect(
				calculatePurchaseBenefits(monthlyTx as Parameters<typeof calculatePurchaseBenefits>[0], purchaseDate)
					.grantsCredits,
			).toBe(false);
		});

		test("with credits: creditsToAdd is set correctly", () => {
			const txWithCredits = { ...monthlyTx, prodCredits: 10 };
			const result = calculatePurchaseBenefits(
				txWithCredits as Parameters<typeof calculatePurchaseBenefits>[0],
				purchaseDate,
			);
			expect(result.grantsCredits).toBe(true);
			expect(result.creditsToAdd).toBe(10);
		});
	});

	// credits-only variant
	describe("credits-only variant", () => {
		const creditsTx = {
			prodVariant: "credits" as const,
			prodFixedExpiryMonth: null,
			prodFixedExpiryDay: null,
			prodDurationDays: null,
			prodCredits: 20,
		};

		test("grantsPremium is false", () => {
			expect(
				calculatePurchaseBenefits(creditsTx as Parameters<typeof calculatePurchaseBenefits>[0], purchaseDate)
					.grantsPremium,
			).toBe(false);
		});

		test("premiumExpiry is null", () => {
			expect(
				calculatePurchaseBenefits(creditsTx as Parameters<typeof calculatePurchaseBenefits>[0], purchaseDate)
					.premiumExpiry,
			).toBeNull();
		});

		test("grantsCredits is true", () => {
			expect(
				calculatePurchaseBenefits(creditsTx as Parameters<typeof calculatePurchaseBenefits>[0], purchaseDate)
					.grantsCredits,
			).toBe(true);
		});

		test("creditsToAdd reflects product credits", () => {
			expect(
				calculatePurchaseBenefits(creditsTx as Parameters<typeof calculatePurchaseBenefits>[0], purchaseDate)
					.creditsToAdd,
			).toBe(20);
		});
	});

	// edge cases
	describe("edge cases", () => {
		test("prodCredits of 0 does not grant credits", () => {
			const tx = {
				prodVariant: "monthly" as const,
				prodFixedExpiryMonth: null,
				prodFixedExpiryDay: null,
				prodDurationDays: 30,
				prodCredits: 0,
			};
			const result = calculatePurchaseBenefits(tx as Parameters<typeof calculatePurchaseBenefits>[0], purchaseDate);
			expect(result.grantsCredits).toBe(false);
			expect(result.creditsToAdd).toBeNull();
		});
	});
});

const PURCHASE_DATE = new Date("2025-01-15T10:00:00Z");

const mockBenefits: PurchaseBenefits = {
	grantsPremium: true,
	grantsCredits: false,
	premiumExpiry: new Date("2025-12-31"),
	creditsToAdd: null,
};

const calcBenefits = (_tx: TransactionWithProduct, _date: Date): PurchaseBenefits => mockBenefits;

function makeTx(overrides?: Partial<TransactionWithProduct["tx"]>): TransactionWithProduct {
	return {
		prodSlug: "premium-30d",
		prodVariant: "monthly",
		prodFixedExpiryMonth: null,
		prodFixedExpiryDay: null,
		prodDurationDays: 30,
		prodCredits: null,
		tx: {
			id: "ORDER-001",
			userId: "user-abc",
			productId: "product-1",
			grossAmount: "100000.00",
			status: "pending",
			failureCode: null,
			failureDetail: null,
			provider: "midtrans",
			providerTransactionId: null,
			amountPaid: null,
			paymentMethod: null,
			expiresAt: null,
			paidAt: null,
			orderedAt: PURCHASE_DATE,
			createdAt: PURCHASE_DATE,
			updatedAt: PURCHASE_DATE,
			...overrides,
		},
	};
}

describe("resolveNotificationOutcome", () => {
	test("returns already_processed when the transaction was already paid", () => {
		const tx = makeTx({ paidAt: new Date("2025-01-10") });
		expect(resolveNotificationOutcome({ status: "paid" }, tx, PURCHASE_DATE, calcBenefits)).toEqual({
			action: "already_processed",
		});
	});

	test("returns user_deleted when a paid transaction has no user", () => {
		const tx = makeTx({ userId: null });
		expect(resolveNotificationOutcome({ status: "paid" }, tx, PURCHASE_DATE, calcBenefits)).toEqual({
			action: "user_deleted",
		});
	});

	test("grants benefits for a paid transaction", () => {
		const outcome = resolveNotificationOutcome({ status: "paid" }, makeTx(), PURCHASE_DATE, calcBenefits);
		expect(outcome).toEqual({ action: "process_success", userId: "user-abc", benefits: mockBenefits });
	});

	test("carries the failure reason into the status write", () => {
		expect(
			resolveNotificationOutcome(
				{ status: "failed", failure: "insufficient_balance" },
				makeTx(),
				PURCHASE_DATE,
				calcBenefits,
			),
		).toEqual({
			action: "update_status",
			update: { status: "failed", failure: "insufficient_balance" },
		});
	});

	test("updates the status for pending payments", () => {
		expect(resolveNotificationOutcome({ status: "pending" }, makeTx(), PURCHASE_DATE, calcBenefits)).toEqual({
			action: "update_status",
			update: { status: "pending" },
		});
	});

	test("does nothing for an unresolved status", () => {
		expect(resolveNotificationOutcome({ status: "unknown" }, makeTx(), PURCHASE_DATE, calcBenefits)).toEqual({
			action: "noop",
		});
	});
});

describe("amount check", () => {
	test("refuses to grant when the settled amount is not what was charged", () => {
		expect(
			resolveNotificationOutcome({ status: "paid", amountPaid: "1000.00" }, makeTx(), PURCHASE_DATE, calcBenefits),
		).toEqual({ action: "amount_mismatch", expected: "100000.00", received: "1000.00" });
	});

	test("grants when the amounts match regardless of decimal formatting", () => {
		expect(
			resolveNotificationOutcome({ status: "paid", amountPaid: "100000" }, makeTx(), PURCHASE_DATE, calcBenefits)
				.action,
		).toBe("process_success");
	});

	test("grants when the provider did not report an amount", () => {
		expect(resolveNotificationOutcome({ status: "paid" }, makeTx(), PURCHASE_DATE, calcBenefits).action).toBe(
			"process_success",
		);
	});
});
