import { defineRelationsPart, sql } from "drizzle-orm";
import { check, index, integer, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { app } from "@/schema/app";
import { user } from "@/schema/auth";
import { transaction } from "@/schema/transaction";
import { tryoutAttempt } from "@/schema/tryout";

/**
 * Credit Transaction Table - Audit trail for tryout credit purchases and usage
 *
 * Records both:
 * - Credit additions (from purchases): amount > 0, transactionId set
 * - Credit consumption (from tryout starts): amount < 0, tryoutAttemptId set
 */
export const creditTransaction = app.table(
	"credit_transaction",
	{
		id: uuid().defaultRandom().primaryKey(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		transactionId: text("transaction_id").references(() => transaction.id, { onDelete: "set null" }),
		tryoutAttemptId: integer("tryout_attempt_id").references(() => tryoutAttempt.id, { onDelete: "set null" }),
		amount: integer().notNull(), // Positive for credits added, negative for credits consumed
		balanceAfter: integer("balance_after").notNull(), // User's credit balance after this operation
		note: text(), // Optional note (e.g., "Admin grant", "Manual adjustment")
		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(t) => [
		index("idx_credit_transaction_user_id").on(t.userId),
		check("credit_transaction_grant_or_consumption", sql`${t.transactionId} IS NULL OR ${t.tryoutAttemptId} IS NULL`),
		check("credit_transaction_grant_adds", sql`${t.transactionId} IS NULL OR ${t.amount} > 0`),
		check("credit_transaction_consumption_deducts", sql`${t.tryoutAttemptId} IS NULL OR ${t.amount} < 0`),
	],
);

export const creditTransactionRelations = defineRelationsPart(
	{ creditTransaction, user, transaction, tryoutAttempt },
	(r) => ({
		creditTransaction: {
			user: r.one.user({
				from: r.creditTransaction.userId,
				to: r.user.id,
			}),
			transaction: r.one.transaction({
				from: r.creditTransaction.transactionId,
				to: r.transaction.id,
			}),
			tryoutAttempt: r.one.tryoutAttempt({
				from: r.creditTransaction.tryoutAttemptId,
				to: r.tryoutAttempt.id,
			}),
		},
	}),
);
