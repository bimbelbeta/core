import type { paymentFailureEnum, productVariantEnum, transaction } from "@bimbelbeta/db/schema/transaction";

/**
 * The things that can go wrong while talking to a payment provider.
 *
 * Kept separate from oRPC error codes because the payment layer also runs from webhooks and
 * jobs. Procedures decide how each one surfaces to the caller.
 */
const paymentErrorCodes = [
	"INVALID_PAYLOAD",
	"PROVIDER_UNAVAILABLE",
	"PROVIDER_REJECTED",
	"CONFIGURATION_ERROR",
] as const;

export type PaymentErrorCode = (typeof paymentErrorCodes)[number];

/**
 * A failure that came from the payment provider integration.
 *
 * Carries the reason as a stable code rather than a message so callers can log it without
 * matching on strings. The original error is kept in `cause` for debugging.
 */
export class PaymentError extends Error {
	constructor(
		readonly code: PaymentErrorCode,
		message: string,
		options?: { cause?: unknown },
	) {
		super(message, options);
	}
}

export const paymentFailureCodes = [
	"insufficient_balance",
	"limit_exceeded",
	"card_declined",
	"fraud_rejected",
	"payment_expired",
	"payment_cancelled",
	"provider_error",
	"unknown",
] as const satisfies readonly (typeof paymentFailureEnum.enumValues)[number][];

export type PaymentFailureCode = (typeof paymentFailureEnum.enumValues)[number];

export type PaymentStatusUpdate =
	{ status: "failed"; failure: PaymentFailureCode; detail?: string | undefined } | { status: "pending" };

export type PaymentEvent = (PaymentStatusUpdate | { status: "paid" | "unknown" }) & {
	providerTransactionId?: string;
	amountPaid?: string;
	paymentMethod?: string;
};

export type TransactionWithProduct = {
	tx: typeof transaction.$inferSelect;
	prodSlug: string;
	prodVariant: (typeof productVariantEnum.enumValues)[number];
	prodFixedExpiryMonth: number | null;
	prodFixedExpiryDay: number | null;
	prodDurationDays: number | null;
	prodCredits: number | null;
};

export type PurchaseBenefits = {
	grantsPremium: boolean;
	grantsCredits: boolean;
	premiumExpiry: Date | null;
	creditsToAdd: number | null;
};

export type Settlement = {
	providerTransactionId: string | null;
	amountPaid: string | null;
	paymentMethod: string | null;
};

/** What the provider reported as actually settled, in column form. */
export function settlementColumns(event: PaymentEvent): Settlement {
	return {
		providerTransactionId: event.providerTransactionId ?? null,
		amountPaid: event.amountPaid ?? null,
		paymentMethod: event.paymentMethod ?? null,
	};
}

/** Provider-independent payment state. `unknown` means "do not act on this" rather than "error". */
export type PaymentStatus = "paid" | "pending" | "failed" | "unknown";

export type CheckoutInput = {
	orderId: string;
	amount: string;
	description: string;
	customer: { name: string; email: string };
	returnUrl?: string;
	expiresAt: Date;
};

export type Checkout = {
	provider: string;
	redirectUrl: string;
	token?: string;
};

/**
 * The port a payment gateway must satisfy.
 *
 * Swapping providers means writing one of these, not editing the subscription or notification
 * services. `verifyNotification` may throw a configuration error, which the procedure treats as
 * a server fault rather than a forged webhook.
 */
export type PaymentProvider<TNotification> = {
	name: string;
	createCheckout(input: CheckoutInput): Promise<Checkout>;
	verifyNotification(payload: TNotification): boolean;
	getNotificationOrderId(payload: TNotification): string;
	fetchStatus(orderId: string): Promise<PaymentEvent>;
};

export function calculateFixedDateExpiry(purchaseDate: Date, month: number, day: number): Date {
	const currentYear = purchaseDate.getFullYear();
	const thisYearExpiry = new Date(currentYear, month - 1, day);

	if (purchaseDate > thisYearExpiry) {
		return new Date(currentYear + 1, month - 1, day);
	}

	return thisYearExpiry;
}

export function calculateMonthlyExpiry(purchaseDate: Date, durationDays: number): Date {
	const expiry = new Date(purchaseDate);
	expiry.setDate(expiry.getDate() + durationDays);
	return expiry;
}

export function calculatePurchaseBenefits(
	existingTransaction: TransactionWithProduct,
	purchaseDate: Date,
): PurchaseBenefits {
	const variant = existingTransaction.prodVariant;
	let premiumExpiry: Date | null = null;

	if (variant === "fixed_date") {
		const month = existingTransaction.prodFixedExpiryMonth;
		const day = existingTransaction.prodFixedExpiryDay;
		if (month !== null && day !== null) {
			premiumExpiry = calculateFixedDateExpiry(purchaseDate, month, day);
		}
	} else if (variant === "monthly") {
		const days = existingTransaction.prodDurationDays;
		if (days !== null) {
			premiumExpiry = calculateMonthlyExpiry(purchaseDate, days);
		}
	}

	const grantsPremium = variant === "fixed_date" || variant === "monthly";
	const grantsCredits = existingTransaction.prodCredits && existingTransaction.prodCredits > 0;
	const creditsToAdd = grantsCredits ? existingTransaction.prodCredits : null;

	return {
		grantsPremium,
		grantsCredits: !!grantsCredits,
		premiumExpiry,
		creditsToAdd,
	};
}

export type NotificationOutcome =
	| { action: "already_processed" }
	| { action: "amount_mismatch"; expected: string; received: string }
	| { action: "user_deleted" }
	| { action: "process_success"; userId: string; benefits: PurchaseBenefits }
	| { action: "update_status"; update: PaymentStatusUpdate }
	| { action: "noop" };

/**
 * Decides what a payment notification should do, without touching the database.
 *
 * Pure so the decision table can be tested directly: unknown orders and already-paid orders are
 * ignored, a paid status grants benefits once, failed and pending statuses only update the stored
 * status, and anything else is a no-op.
 *
 * @returns The single action to take, including the benefits to grant when the payment is paid.
 */
export function resolveNotificationOutcome(
	event: PaymentEvent,
	existingTransaction: TransactionWithProduct,
	purchaseDate: Date,
	calcBenefits: (tx: TransactionWithProduct, date: Date) => PurchaseBenefits,
): NotificationOutcome {
	if (existingTransaction.tx.paidAt) {
		return { action: "already_processed" };
	}

	if (event.status === "paid") {
		const expected = existingTransaction.tx.grossAmount;
		if (event.amountPaid && expected && Number(event.amountPaid) !== Number(expected)) {
			return { action: "amount_mismatch", expected, received: event.amountPaid };
		}

		const userId = existingTransaction.tx.userId;
		if (!userId) {
			return { action: "user_deleted" };
		}
		const benefits = calcBenefits(existingTransaction, purchaseDate);
		return { action: "process_success", userId, benefits };
	}

	if (event.status === "failed") {
		return { action: "update_status", update: { status: "failed", failure: event.failure, detail: event.detail } };
	}

	if (event.status === "pending") {
		return { action: "update_status", update: { status: "pending" } };
	}

	return { action: "noop" };
}
