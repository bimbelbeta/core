import type { DbClient } from "@bimbelbeta/db";
import { user } from "@bimbelbeta/db/schema/auth";
import { creditTransaction } from "@bimbelbeta/db/schema/credit";
import { product } from "@bimbelbeta/db/schema/transaction";
import { and, asc, desc, eq, gt, gte, isNotNull, isNull, lt, sql } from "drizzle-orm";

export function createCreditRepository(client: DbClient) {
	async function transaction<T>(fn: (creditRepository: CreditRepository) => Promise<T>): Promise<T> {
		return await client.transaction((tx) => fn(createCreditRepository(tx)));
	}

	async function recordCreditChange(entry: {
		userId: string;
		amount: number;
		note: string;
		tryoutAttemptId?: number;
		transactionId?: string;
	}) {
		const [updated] = await client
			.update(user)
			.set({ tryoutCredits: sql`${user.tryoutCredits} + ${entry.amount}` })
			.where(
				entry.amount < 0
					? and(eq(user.id, entry.userId), gte(sql`${user.tryoutCredits} + ${entry.amount}`, 0))
					: eq(user.id, entry.userId),
			)
			.returning({ tryoutCredits: user.tryoutCredits });
		if (!updated) return undefined;
		await client.insert(creditTransaction).values({ ...entry, balanceAfter: updated.tryoutCredits });
		return updated.tryoutCredits;
	}

	return {
		async getCreditBalanceByUserId(userId: string) {
			const [row] = await client
				.select({ tryoutCredits: user.tryoutCredits })
				.from(user)
				.where(eq(user.id, userId))
				.limit(1);
			return row;
		},

		async lockCreditBalanceByUserId(userId: string) {
			const [row] = await client
				.select({ tryoutCredits: user.tryoutCredits })
				.from(user)
				.where(eq(user.id, userId))
				.for("update")
				.limit(1);
			return row;
		},

		async getCreditPackages({
			cursorId,
			isBackward,
			limit,
		}: {
			cursorId: string | null;
			isBackward: boolean;
			limit: number;
		}) {
			return client
				.select({
					id: product.id,
					name: product.name,
					slug: product.slug,
					price: product.price,
					credits: product.credits,
				})
				.from(product)
				.where(
					and(
						eq(product.type, "product"),
						isNotNull(product.credits),
						isNull(product.deletedAt),
						cursorId !== null ? (isBackward ? lt(product.id, cursorId) : gt(product.id, cursorId)) : undefined,
					),
				)
				.orderBy(isBackward ? desc(product.id) : asc(product.id))
				.limit(limit + 1);
		},

		async getCreditSummaryByUserId(userId: string) {
			const [row] = await client
				.select({
					id: user.id,
					name: user.name,
					email: user.email,
					tryoutCredits: user.tryoutCredits,
				})
				.from(user)
				.where(eq(user.id, userId))
				.limit(1);
			return row;
		},

		async getCreditHistoryByUserId(userId: string) {
			return client
				.select()
				.from(creditTransaction)
				.where(eq(creditTransaction.userId, userId))
				.orderBy(desc(creditTransaction.createdAt))
				.limit(50);
		},

		async applyCreditAdjustment(input: { userId: string; amount: number; note: string }) {
			const newBalance = await recordCreditChange(input);
			return newBalance === undefined ? undefined : { newBalance };
		},

		async deductCreditForTryoutAttempt(input: { userId: string; tryoutAttemptId: number; note: string }) {
			const balanceAfter = await recordCreditChange({ ...input, amount: -1 });
			return balanceAfter === undefined ? undefined : { balanceAfter };
		},

		async grantPurchasedCredits(input: { userId: string; transactionId: string; amount: number; note: string }) {
			const balanceAfter = await recordCreditChange(input);
			return balanceAfter === undefined ? undefined : { balanceAfter };
		},

		transaction,
	};
}

export type CreditRepository = ReturnType<typeof createCreditRepository>;
