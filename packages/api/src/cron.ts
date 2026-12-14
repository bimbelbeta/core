import { db } from "@bimbelbeta/db";
import { createTransactionRepository } from "@/features/transaction/repository";
import { tryoutService } from "@/features/tryout/service";

export type ScheduledJobSummary = {
	finalizedAttempts: number;
	failedAttemptIds: number[];
	failedTransactions: number;
};

export async function runScheduledJobs(): Promise<ScheduledJobSummary> {
	const now = new Date();
	const attempts = await tryoutService.sweepExpiredAttempts(now);
	const failedTransactions = await createTransactionRepository(db).failExpiredPendingTransactions(now);

	return {
		finalizedAttempts: attempts.finalized,
		failedAttemptIds: attempts.failedAttemptIds,
		failedTransactions,
	};
}
