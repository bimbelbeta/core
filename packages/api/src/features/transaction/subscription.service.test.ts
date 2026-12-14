import { describe, expect, mock, spyOn, test } from "bun:test";
import { PaymentError } from "./errors";
import { createSubscriptionService } from "./subscription.service";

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
