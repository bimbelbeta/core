import { db } from "@bimbelbeta/db";
import type { DbClient } from "@bimbelbeta/db";
import { product, transaction } from "@bimbelbeta/db/schema/transaction";
import { and, eq, gte, isNull, lt, sql } from "drizzle-orm";
import { createCreditRepository } from "@/features/credit/repository";
import type { CreditRepository } from "@/features/credit/repository";
import { createUserRepository } from "@/features/user/repository";
import type { UserRepository } from "@/features/user/repository";
import type { PaymentStatusUpdate, Settlement, TransactionWithProduct } from "./domain";

export type TransactionRow = typeof transaction.$inferSelect;
export type TransactionInsert = typeof transaction.$inferInsert;

export function createTransactionRepository(client: DbClient) {
	async function getTransactionByOrderIdAndUserId(
		orderId: string,
		userId: string,
	): Promise<TransactionRow | undefined> {
		const [row] = await client
			.select()
			.from(transaction)
			.where(and(eq(transaction.id, orderId), eq(transaction.userId, userId)))
			.limit(1);
		return row;
	}

	async function createTransaction(data: TransactionInsert): Promise<TransactionRow | undefined> {
		const [row] = await client.insert(transaction).values(data).returning();
		return row;
	}

	async function getTransactionWithProductByOrderId(orderId: string): Promise<TransactionWithProduct | undefined> {
		const [row] = await client
			.select({
				tx: transaction,
				prodSlug: product.slug,
				prodVariant: product.variant,
				prodFixedExpiryMonth: product.fixedExpiryMonth,
				prodFixedExpiryDay: product.fixedExpiryDay,
				prodDurationDays: product.durationDays,
				prodCredits: product.credits,
			})
			.from(transaction)
			.innerJoin(product, eq(transaction.productId, product.id))
			.where(eq(transaction.id, orderId))
			.limit(1);

		return row;
	}

	async function updateTransactionStatus(orderId: string, update: PaymentStatusUpdate & Settlement) {
		await client
			.update(transaction)
			.set({
				status: update.status,
				failureCode: update.status === "failed" ? update.failure : null,
				failureDetail: update.status === "failed" ? (update.detail ?? null) : null,
				...(update.providerTransactionId ? { providerTransactionId: update.providerTransactionId } : null),
				...(update.amountPaid ? { amountPaid: update.amountPaid } : null),
				...(update.paymentMethod ? { paymentMethod: update.paymentMethod } : null),
			})
			.where(and(eq(transaction.id, orderId), isNull(transaction.paidAt)));
	}

	async function failExpiredPendingTransactions(now: Date, failureDetail: string): Promise<number> {
		const rows = await client
			.update(transaction)
			.set({ status: "failed", failureCode: "payment_expired", failureDetail })
			.where(and(eq(transaction.status, "pending"), lt(transaction.expiresAt, now), isNull(transaction.paidAt)))
			.returning({ id: transaction.id });
		return rows.length;
	}

	async function sumSuccessfulTransactionGrossSince(
		since: Date,
		untilBefore?: Date,
	): Promise<{ total: number } | undefined> {
		const [row] = await client
			.select({
				total: sql<number>`COALESCE(CAST(SUM(${transaction.grossAmount}) AS FLOAT), 0)`,
			})
			.from(transaction)
			.where(
				and(
					eq(transaction.status, "success"),
					gte(transaction.paidAt, since),
					untilBefore ? lt(transaction.paidAt, untilBefore) : undefined,
				),
			);
		return row;
	}

	async function claimTransactionByOrderId(
		orderId: string,
		{ purchaseDate, settlement }: { purchaseDate: Date; settlement: Settlement },
	): Promise<boolean> {
		const claimed = await client
			.update(transaction)
			.set({ status: "success", paidAt: purchaseDate, failureCode: null, failureDetail: null, ...settlement })
			.where(and(eq(transaction.id, orderId), isNull(transaction.paidAt)))
			.returning({ id: transaction.id });

		return claimed.length > 0;
	}

	return {
		getTransactionByOrderIdAndUserId,
		createTransaction,
		getTransactionWithProductByOrderId,
		updateTransactionStatus,
		failExpiredPendingTransactions,
		sumSuccessfulTransactionGrossSince,
		claimTransactionByOrderId,
	};
}

export type TransactionRepository = ReturnType<typeof createTransactionRepository>;

export type TransactionScope = {
	transactionRepository: TransactionRepository;
	userRepository: UserRepository;
	creditRepository: CreditRepository;
};

export const runInTransaction = <T>(fn: (transaction: TransactionScope) => Promise<T>): Promise<T> =>
	db.transaction((tx) =>
		fn({
			transactionRepository: createTransactionRepository(tx),
			userRepository: createUserRepository(tx),
			creditRepository: createCreditRepository(tx),
		}),
	);
