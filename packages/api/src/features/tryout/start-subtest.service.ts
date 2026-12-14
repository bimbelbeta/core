import { DomainError, withErrorFallback } from "@/lib/domain-error";
import type { TryoutRepository, TryoutTransaction } from "./repository";
import { type SubmitScoring, submitService, type TimelineMutationRepository, toTimelineInput } from "./submit.service";
import { planStartSubtest } from "./timeline";
import { runInTransaction } from "./transaction";

export type StartSubtestRepository = Pick<
	TryoutRepository,
	"lockAttemptByTryoutIdAndUserIdForUpdate" | "getAttemptForSubtestStartByTryoutIdAndUserId"
> &
	TimelineMutationRepository;

export type StartSubtestServiceDependencies = {
	tryoutRepository?: StartSubtestRepository;
	withTransaction?: <T>(fn: (tx: TryoutTransaction<StartSubtestRepository, SubmitScoring>) => Promise<T>) => Promise<T>;
};

const INVALID_START_ERRORS = {
	subtest_not_found: ["NOT_FOUND", "Subtest tidak ditemukan"],
	attempt_finished: ["BAD_REQUEST", "Tryout telah berakhir"],
	prerequisite_not_finished: ["BAD_REQUEST", "Selesaikan subtest sebelumnya terlebih dahulu"],
} as const;

export function createStartSubtestService({
	withTransaction = runInTransaction,
}: StartSubtestServiceDependencies = {}) {
	return {
		async startSubtest(tryoutId: number, subtestId: number, userId: string, now = new Date()) {
			return withErrorFallback("Gagal memulai subtest.", () =>
				withTransaction(async (tx) => {
					const { tryoutRepository } = tx;
					await tryoutRepository.lockAttemptByTryoutIdAndUserIdForUpdate(tryoutId, userId);
					const attempt = await tryoutRepository.getAttemptForSubtestStartByTryoutIdAndUserId(tryoutId, userId);
					if (!attempt) throw new DomainError("BAD_REQUEST", "Anda belum memulai tryout ini");
					if (attempt.isRevoked) throw new DomainError("FORBIDDEN", "Pengerjaan telah dibatalkan");
					if (!attempt.tryout) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

					const plan = planStartSubtest(toTimelineInput(attempt, attempt.tryout.subtests), subtestId, now);
					if (plan.kind === "existing") {
						const existing = attempt.subtestAttempts.find((item) => item.subtestId === subtestId);
						if (!existing) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memulai subtest");
						return { ...existing, score: existing.score };
					}
					if (plan.kind === "invalid") {
						const [code, message] = INVALID_START_ERRORS[plan.reason];
						throw new DomainError(code, message);
					}

					const { insertedSubtests, scores } = await submitService.applyTimelineMutations(
						tx,
						attempt.id,
						plan.mutations,
						{
							category: attempt.tryout.category,
							tryoutSubtestIds: attempt.tryout.subtests.map((subtest) => subtest.id),
						},
					);
					const created = insertedSubtests.find((row) => row.subtestId === subtestId);
					if (!created) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memulai subtest");

					const scored = scores?.subtests.find((subtestScore) => subtestScore.subtestId === subtestId)?.score;
					return { ...created, score: scored ?? created.score };
				}),
			);
		},
	};
}

export const startSubtestService = createStartSubtestService({ withTransaction: runInTransaction });
