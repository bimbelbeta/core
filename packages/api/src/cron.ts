import { transactionService } from "@/features/transaction/service";
import { tryoutService } from "@/features/tryout/service";
import { withSpan } from "@/lib/tracing";

export type ScheduledJobSummary = {
	finalizedAttempts: number;
	failedAttemptIds: number[];
	failedAttempts: { attemptId: number; error: unknown }[];
	failedTransactions: number;
};

export async function runScheduledJobs(): Promise<ScheduledJobSummary> {
	const now = new Date();
	const attempts = await withSpan("cron.sweep_expired_attempts", {}, async (span) => {
		const result = await tryoutService.sweepExpiredAttempts(now);
		span.setAttributes({
			"cron.finalized_attempts": result.finalized,
			"cron.failed_attempts": result.failedAttemptIds.length,
		});
		return result;
	});
	const failedTransactions = await withSpan("cron.sweep_expired_transactions", {}, async (span) => {
		const count = await transactionService.sweepExpiredPendingTransactions(now);
		span.setAttribute("cron.failed_transactions", count);
		return count;
	});

	return {
		finalizedAttempts: attempts.finalized,
		failedAttemptIds: attempts.failedAttemptIds,
		failedAttempts: attempts.failures,
		failedTransactions,
	};
}
