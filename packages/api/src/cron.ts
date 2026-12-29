import { transactionService } from "@/features/transaction/service";
import { tryoutService } from "@/features/tryout/service";

export type ScheduledJobSummary = {
	finalizedAttempts: number;
	failedAttemptIds: number[];
	failedTransactions: number;
	errors: { job: "attempts" | "transactions"; error: unknown }[];
};

export async function runScheduledJobs(): Promise<ScheduledJobSummary> {
	const now = new Date();
	const [attemptsResult, transactionsResult] = await Promise.allSettled([
		tryoutService.sweepExpiredAttempts(now),
		transactionService.sweepExpiredPendingTransactions(now),
	]);

	const errors: ScheduledJobSummary["errors"] = [];
	let finalizedAttempts = 0;
	let failedAttemptIds: number[] = [];
	let failedTransactions = 0;

	if (attemptsResult.status === "fulfilled") {
		finalizedAttempts = attemptsResult.value.finalized;
		failedAttemptIds = attemptsResult.value.failedAttemptIds;
	} else {
		errors.push({ job: "attempts", error: attemptsResult.reason });
	}

	if (transactionsResult.status === "fulfilled") {
		failedTransactions = transactionsResult.value;
	} else {
		errors.push({ job: "transactions", error: transactionsResult.reason });
	}

	return {
		finalizedAttempts,
		failedAttemptIds,
		failedTransactions,
		errors,
	};
}
