import { db } from "@bimbelbeta/db";
import type { Session } from "@/context";

import { DomainError } from "@/lib/domain-error";
import { availabilityOf } from "./availability";
import { createTryoutRepository, type TryoutRepository, type TryoutTransaction } from "./repository";
import { submitService } from "./submit.service";
import { computeOverallDeadline } from "./timeline";
import { runInTransaction } from "./transaction";

export type StartTryoutRepository = Pick<
	TryoutRepository,
	"findPublishedTryoutWithSubtests" | "findAttempt" | "lockAttemptForUpdate" | "insertAttempt" | "insertSubtestAttempt"
>;

export type StartTryoutDependencies = {
	repository: StartTryoutRepository;
	withTransaction: <T>(fn: (tx: Omit<TryoutTransaction<StartTryoutRepository>, "scoring">) => Promise<T>) => Promise<T>;
	reconcileFindAttempt?: (tryoutId: number, userId: string, now: Date) => Promise<unknown>;
};

export type StartTryoutInput = {
	id: number;
	imageUrl?: string;
	useCredit?: boolean;
	accessCode?: string;
	retake?: boolean;
};

export function createStartTryoutService(deps: StartTryoutDependencies) {
	const { repository } = deps;

	return {
		async start(input: StartTryoutInput, caller: Session["user"]) {
			const [tryoutData, initialAttempt] = await Promise.all([
				repository.findPublishedTryoutWithSubtests(input.id),
				repository.findAttempt(input.id, caller.id),
			]);
			if (!tryoutData) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

			const now = new Date();
			const availability = availabilityOf(tryoutData, now);
			if (availability === "upcoming") throw new DomainError("BAD_REQUEST", "Tryout belum dimulai");
			if (availability === "expired") throw new DomainError("BAD_REQUEST", "Tryout sudah selesai");

			let existingAttempt = initialAttempt;
			if (
				existingAttempt &&
				!existingAttempt.isRevoked &&
				existingAttempt.status === "ongoing" &&
				input.retake &&
				existingAttempt.deadline <= now &&
				deps.reconcileFindAttempt
			) {
				await deps.reconcileFindAttempt(input.id, caller.id, now);
				existingAttempt = await repository.findAttempt(input.id, caller.id);
			}
			if (!existingAttempt) {
				if (input.retake) {
					throw new DomainError("BAD_REQUEST", "Belum ada pengerjaan tryout yang selesai untuk diulang");
				}
			} else {
				if (existingAttempt.isRevoked) {
					throw new DomainError("FORBIDDEN", "Pengerjaan telah dibatalkan");
				}
				if (existingAttempt.status !== "finished" || !input.retake) {
					return {
						...existingAttempt,
						score: existingAttempt.score,
					};
				}
			}

			if (tryoutData.subtests.length === 0) {
				throw new DomainError("BAD_REQUEST", "Tryout tidak memiliki subtest");
			}

			const overallDeadline = computeOverallDeadline(
				now,
				tryoutData.subtests.map((subtest) => ({
					id: subtest.id,
					order: subtest.order,
					durationMinutes: subtest.duration,
				})),
			);

			const result = await deps.withTransaction(async ({ repository: repo }) => {
				let attemptNumber = 1;
				if (input.retake) {
					const locked = await repo.lockAttemptForUpdate(input.id, caller.id);
					if (!locked) {
						throw new DomainError("BAD_REQUEST", "Belum ada pengerjaan tryout yang selesai untuk diulang");
					}
					if (locked.isRevoked) {
						throw new DomainError("FORBIDDEN", "Pengerjaan telah dibatalkan");
					}
					if (locked.status !== "finished") {
						return { created: false as const, attempt: locked };
					}
					attemptNumber = locked.attemptNumber + 1;
				}

				const newAttempt = await repo.insertAttempt({
					tryoutId: input.id,
					userId: caller.id,
					attemptNumber,
					submittedImageUrl: null,
					deadline: overallDeadline,
					usedCredit: false,
					usedAccessCode: false,
					accessCodeId: null,
				});
				if (!newAttempt) {
					const existing = await repo.findAttempt(input.id, caller.id);
					if (!existing) throw new DomainError("INTERNAL_SERVER_ERROR", "Gagal memulai tryout");
					if (existing.isRevoked) {
						throw new DomainError("FORBIDDEN", "Pengerjaan telah dibatalkan");
					}
					return { created: false as const, attempt: existing };
				}

				const firstSubtest = tryoutData.subtests[0]!;
				await repo.insertSubtestAttempt({
					tryoutAttemptId: newAttempt.id,
					subtestId: firstSubtest.id,
					deadline: new Date(now.getTime() + firstSubtest.duration * 60_000),
				});

				return { created: true as const, attempt: newAttempt };
			});

			if (!result.created) {
				return {
					...result.attempt,
					score: result.attempt.score,
				};
			}

			return {
				...result.attempt,
				score: result.attempt.score,
				overallDeadline,
			};
		},
	};
}

export const startTryoutService = createStartTryoutService({
	repository: createTryoutRepository(db),
	withTransaction: runInTransaction,
	reconcileFindAttempt: (tryoutId, userId, now) => submitService.reconcileFindAttempt(tryoutId, userId, now),
});
