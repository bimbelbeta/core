import { transactionService } from "@/features/transaction/service";
import { tryoutService } from "@/features/tryout/service";

export type ScheduledJobSummary = {
	finalizedAttempts: number;
	failedAttemptIds: number[];
	failedAttempts: { attemptId: number; error: unknown }[];
	failedTransactions: number;
};

export async function runScheduledJobs(): Promise<ScheduledJobSummary> {
	const now = new Date();
	const attempts = await tryoutService.sweepExpiredAttempts(now);
	const failedTransactions = await transactionService.sweepExpiredPendingTransactions(now);

	return {
		finalizedAttempts: attempts.finalized,
		failedAttemptIds: attempts.failedAttemptIds,
		failedAttempts: attempts.failures,
		failedTransactions,
	};
}
