import type { QuestionType, TryoutCategory } from "@bimbelbeta/contract/common/enums";
import { db } from "@bimbelbeta/db";

import { DomainError, withErrorFallback } from "@/lib/domain-error";
import {
	createTryoutRepository,
	type SubmissionAttempt,
	type SubtestAttemptInsert,
	type TryoutRepository,
	type TryoutTransaction,
} from "./repository";
import {
	calcTotalScore,
	getScoreFromMap,
	scoreComplexChoice,
	scoreEssay,
	scoreMultipleChoice,
	type SubtestScoreResult,
	type TryoutScoreResult,
} from "./scoring";
import { createScoringRepository, type ScoringRepository } from "./scoring.repository";
import {
	planMissingSubtestsForFinalization,
	planSubmitSubtest,
	reconcileTimeline,
	type TimelineMutation,
} from "./timeline";
import { runInTransaction } from "./transaction";

export type SubmitRepository = Pick<
	TryoutRepository,
	| "lockAttemptForUpdate"
	| "lockAttemptByIdForUpdate"
	| "findAttemptForSubmission"
	| "findAttemptForSubmissionById"
	| "listExpiredOngoingAttemptIds"
	| "finishSubtestAttempt"
	| "finishAttempt"
	| "insertSubtestAttempts"
	| "updateAttemptBreakAndDeadline"
>;

export type TimelineMutationRepository = Omit<
	SubmitRepository,
	| "lockAttemptForUpdate"
	| "lockAttemptByIdForUpdate"
	| "findAttemptForSubmission"
	| "findAttemptForSubmissionById"
	| "listExpiredOngoingAttemptIds"
>;

export type SubmitScoring = Pick<
	ScoringRepository,
	| "listSubtestAttemptScoreInputs"
	| "listAnswersWithSelectedChoice"
	| "listSubtestQuestionsForScoring"
	| "listChoiceCorrectness"
	| "saveScores"
>;

export type TimelineWriters = { repository: TimelineMutationRepository; scoring: SubmitScoring };

export function toTimelineInput(
	attempt: Pick<SubmissionAttempt, "status" | "deadline" | "breakEndsAt" | "subtestAttempts">,
	subtests: NonNullable<SubmissionAttempt["tryout"]>["subtests"],
) {
	return {
		attemptStatus: attempt.status,
		attemptDeadline: attempt.deadline,
		breakEndsAt: attempt.breakEndsAt ?? null,
		subtests: subtests.map((subtest) => ({ id: subtest.id, order: subtest.order, durationMinutes: subtest.duration })),
		subtestAttempts: attempt.subtestAttempts,
	};
}

export type SubmitServiceDependencies = {
	repository: SubmitRepository;
	scoring: SubmitScoring;
	withTransaction: <T>(fn: (tx: TryoutTransaction<SubmitRepository, SubmitScoring>) => Promise<T>) => Promise<T>;
};

type AttemptScoringContext = {
	category?: TryoutCategory;
	tryoutSubtestIds?: number[];
};

function pushToGroup<K, V>(map: Map<K, V[]>, key: K, value: V) {
	const list = map.get(key);
	if (list) list.push(value);
	else map.set(key, [value]);
}

async function calculateScores(
	scoring: SubmitScoring,
	attemptId: number,
	context?: AttemptScoringContext,
): Promise<TryoutScoreResult> {
	const category = context?.category ?? "utbk";
	const [subtestAttempts, userAnswers] = await Promise.all([
		scoring.listSubtestAttemptScoreInputs(attemptId),
		scoring.listAnswersWithSelectedChoice(attemptId),
	]);
	const allSubtestIds = Array.from(
		new Set([...subtestAttempts.map((sa) => sa.subtestId), ...(context?.tryoutSubtestIds ?? [])]),
	);
	if (allSubtestIds.length === 0) {
		return { subtests: [], totalScore: 0 };
	}

	const answerMap = new Map(userAnswers.map((answer) => [answer.questionId, answer]));
	const joinedQuestions = await scoring.listSubtestQuestionsForScoring(allSubtestIds);
	const questionsBySubtest = new Map<number, number[]>();
	const questionMap = new Map<number, { id: number; type: QuestionType; essayCorrectAnswer: string | null }>();
	const complexQuestionIds: number[] = [];

	for (const row of joinedQuestions) {
		pushToGroup(questionsBySubtest, row.subtestId, row.questionId);
		if (!questionMap.has(row.questionId)) {
			questionMap.set(row.questionId, {
				id: row.questionId,
				type: row.type,
				essayCorrectAnswer: row.essayCorrectAnswer,
			});
			if (row.type === "multiple_choice_complex") {
				complexQuestionIds.push(row.questionId);
			}
		}
	}
	const allComplexChoices =
		complexQuestionIds.length > 0 ? await scoring.listChoiceCorrectness(complexQuestionIds) : [];
	const choicesByQuestion = new Map<number, Array<{ id: number; isCorrect: boolean }>>();
	for (const choice of allComplexChoices) {
		pushToGroup(choicesByQuestion, choice.questionId, { id: choice.id, isCorrect: choice.isCorrect });
	}

	const subtestScores: SubtestScoreResult[] = [];
	const subtestScoreBySubtestId = new Map<number, number>();

	for (const subtestAttempt of subtestAttempts) {
		const subtestQuestionIds = questionsBySubtest.get(subtestAttempt.subtestId) ?? [];
		if (subtestQuestionIds.length === 0) {
			continue;
		}

		let correctCount = 0;
		const totalCount = subtestQuestionIds.length;

		for (const questionId of subtestQuestionIds) {
			const userAnswer = answerMap.get(questionId);
			const questionData = questionMap.get(questionId);
			if (!userAnswer || !questionData) {
				continue;
			}

			if (questionData.type === "multiple_choice") {
				if (scoreMultipleChoice(userAnswer.selectedChoiceCorrect)) {
					correctCount++;
				}
			} else if (questionData.type === "multiple_choice_complex") {
				const selectedIds = userAnswer.selectedChoiceIds ?? [];
				const choices = choicesByQuestion.get(questionId) ?? [];
				if (scoreComplexChoice(selectedIds, choices)) {
					correctCount++;
				}
			} else if (questionData.type === "essay") {
				if (scoreEssay(userAnswer.essayAnswer, questionData.essayCorrectAnswer)) {
					correctCount++;
				}
			}
		}

		const score = getScoreFromMap(subtestAttempt.scoringMap, correctCount, totalCount, category);
		subtestScoreBySubtestId.set(subtestAttempt.subtestId, score);
		subtestScores.push({
			subtestAttemptId: subtestAttempt.id,
			subtestId: subtestAttempt.subtestId,
			score,
			correct: correctCount,
			total: totalCount,
		});
	}

	const scoresForTotal: number[] = [];
	for (const subtestId of allSubtestIds) {
		const subtestQuestionIds = questionsBySubtest.get(subtestId) ?? [];
		if (subtestQuestionIds.length === 0) {
			continue;
		}
		scoresForTotal.push(subtestScoreBySubtestId.get(subtestId) ?? 0);
	}

	const totalScore = calcTotalScore(scoresForTotal, category);
	return { subtests: subtestScores, totalScore };
}

const EXPIRED_ATTEMPT_BATCH = 200;

export function createSubmitService(deps: SubmitServiceDependencies) {
	const { repository } = deps;

	async function closeAndScoreAttempt(
		tx: TimelineWriters,
		attemptId: number,
		completedAt?: Date,
		options?: AttemptScoringContext & { autoSubmitted?: boolean },
	) {
		await tx.repository.finishAttempt(attemptId, { completedAt, autoSubmitted: options?.autoSubmitted ?? true });
		const scores = await calculateScores(tx.scoring, attemptId, {
			category: options?.category,
			tryoutSubtestIds: options?.tryoutSubtestIds,
		});
		await tx.scoring.saveScores(attemptId, scores);
		return scores;
	}

	async function finalizeAttempt(attemptId: number, now = new Date()): Promise<void> {
		await deps.withTransaction(async (tx) => {
			const repo = tx.repository;
			await repo.lockAttemptByIdForUpdate(attemptId);
			const attempt = await repo.findAttemptForSubmissionById(attemptId);
			if (attempt?.status === "finished") return;
			if (attempt?.tryout) {
				const missing = planMissingSubtestsForFinalization(toTimelineInput(attempt, attempt.tryout.subtests), now);
				await repo.insertSubtestAttempts(
					missing.map(({ kind: _k, ...subtestAttempt }) => ({ tryoutAttemptId: attemptId, ...subtestAttempt })),
				);
			}
			await closeAndScoreAttempt(tx, attemptId, now, {
				autoSubmitted: true,
				category: attempt?.tryout?.category,
				tryoutSubtestIds: attempt?.tryout?.subtests.map((s) => s.id),
			});
		});
	}

	async function finalizeExpiredAttempt(attemptId: number): Promise<void> {
		await withErrorFallback("Gagal menyimpan skor tryout.", () => finalizeAttempt(attemptId));
	}

	async function applyTimelineMutations(
		tx: TimelineWriters,
		attemptId: number,
		mutations: TimelineMutation[],
		scoringContext?: AttemptScoringContext,
	) {
		const repo = tx.repository;
		const inserts: SubtestAttemptInsert[] = [];
		for (const mutation of mutations) {
			if (mutation.kind === "finish_subtest") {
				await repo.finishSubtestAttempt(mutation.subtestAttemptId, {
					completedAt: mutation.completedAt,
					autoSubmitted: mutation.autoSubmitted,
				});
			} else if (mutation.kind === "insert_subtest") {
				const { kind: _kind, ...values } = mutation;
				inserts.push({ tryoutAttemptId: attemptId, ...values });
			}
		}
		const insertedSubtests = await repo.insertSubtestAttempts(inserts);
		let scores: TryoutScoreResult | null = null;
		for (const mutation of mutations) {
			if (mutation.kind === "set_break")
				await repo.updateAttemptBreakAndDeadline(attemptId, mutation.breakEndsAt, mutation.overallDeadline);
			if (mutation.kind === "finish_attempt") {
				scores = await withErrorFallback("Gagal menyimpan skor tryout.", () =>
					closeAndScoreAttempt(tx, attemptId, mutation.completedAt, {
						autoSubmitted: true,
						category: scoringContext?.category,
						tryoutSubtestIds: scoringContext?.tryoutSubtestIds,
					}),
				);
			}
		}
		return { insertedSubtests, scores };
	}

	return {
		applyTimelineMutations,
		finalizeExpiredAttempt,

		async reconcileFindAttempt(tryoutId: number, userId: string, now = new Date()) {
			return withErrorFallback("Gagal memproses batas waktu subtest.", () =>
				deps.withTransaction(async (tx) => {
					const repo = tx.repository;
					await repo.lockAttemptForUpdate(tryoutId, userId);
					const attempt = await repo.findAttemptForSubmission(tryoutId, userId);
					if (!attempt || attempt.isRevoked || !attempt.tryout) {
						return { attempt, phase: { phase: "finished" as const, autoSubmittedSubtestId: null } };
					}

					const reconciled = reconcileTimeline(toTimelineInput(attempt, attempt.tryout.subtests), now);
					if (reconciled.mutations.length === 0) return { attempt, phase: reconciled.phase };

					await applyTimelineMutations(tx, attempt.id, reconciled.mutations, {
						category: attempt.tryout.category,
						tryoutSubtestIds: attempt.tryout.subtests.map((subtest) => subtest.id),
					});
					return {
						attempt: (await repo.findAttemptForSubmission(tryoutId, userId)) ?? attempt,
						phase: reconciled.phase,
					};
				}),
			);
		},

		async sweepExpiredAttempts(now = new Date()): Promise<{ finalized: number; failedAttemptIds: number[] }> {
			const attemptIds = await repository.listExpiredOngoingAttemptIds(now, EXPIRED_ATTEMPT_BATCH);
			const failedAttemptIds: number[] = [];
			let finalized = 0;

			for (const attemptId of attemptIds) {
				try {
					await finalizeAttempt(attemptId, now);
					finalized++;
				} catch (error) {
					failedAttemptIds.push(attemptId);
					console.error(`[cron] Gagal menyelesaikan pengerjaan ${attemptId}.`, error);
				}
			}

			return { finalized, failedAttemptIds };
		},

		async submitSubtest(input: { tryoutId: number; subtestId: number }, userId: string, now = new Date()) {
			return withErrorFallback("Gagal menyimpan progres subtest.", () =>
				deps.withTransaction(async (tx) => {
					const repo = tx.repository;
					await repo.lockAttemptForUpdate(input.tryoutId, userId);
					const attempt = await repo.findAttemptForSubmission(input.tryoutId, userId);
					if (!attempt) throw new DomainError("BAD_REQUEST", "Gagal menemukan pengerjaan tryout.");
					if (attempt.isRevoked) throw new DomainError("FORBIDDEN", "Pengerjaan telah dibatalkan");
					if (!attempt.tryout) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");

					const plan = planSubmitSubtest(toTimelineInput(attempt, attempt.tryout.subtests), input.subtestId, now);
					if (plan.kind === "invalid") throw new DomainError("BAD_REQUEST", "Subtest tidak aktif");

					const applied =
						plan.mutations.length > 0
							? await applyTimelineMutations(tx, attempt.id, plan.mutations, {
									category: attempt.tryout.category,
									tryoutSubtestIds: attempt.tryout.subtests.map((subtest) => subtest.id),
								})
							: null;
					if (plan.kind === "next") {
						return {
							success: true as const,
							tryoutCompleted: false as const,
							nextSubtestId: plan.nextSubtestId,
							breakDeadline: plan.breakDeadline,
							autoCompletedByTimer: plan.autoCompletedByTimer,
						};
					}

					return {
						success: true as const,
						tryoutCompleted: true as const,
						score: applied?.scores?.totalScore ?? attempt.score ?? 0,
						autoCompletedByTimer: plan.autoCompletedByTimer,
					};
				}),
			);
		},

		async submitTryout(input: { tryoutId: number }, userId: string, now = new Date()) {
			return withErrorFallback("Gagal menyimpan skor tryout.", () =>
				deps.withTransaction(async (tx) => {
					const repo = tx.repository;
					await repo.lockAttemptForUpdate(input.tryoutId, userId);
					const attempt = await repo.findAttemptForSubmission(input.tryoutId, userId);
					if (!attempt) throw new DomainError("BAD_REQUEST", "Gagal menemukan pengerjaan tryout.");
					if (attempt.isRevoked) throw new DomainError("FORBIDDEN", "Pengerjaan telah dibatalkan");
					if (attempt.status === "finished") {
						return { success: true as const, score: attempt.score ?? 0 };
					}

					if (attempt.tryout) {
						const missing = planMissingSubtestsForFinalization(toTimelineInput(attempt, attempt.tryout.subtests), now);
						await repo.insertSubtestAttempts(
							missing.map(({ kind: _k, ...subtestAttempt }) => ({
								tryoutAttemptId: attempt.id,
								...subtestAttempt,
								autoSubmitted: false,
							})),
						);
					}

					const scores = await closeAndScoreAttempt(tx, attempt.id, now, {
						autoSubmitted: false,
						category: attempt.tryout?.category,
						tryoutSubtestIds: attempt.tryout?.subtests.map((subtest) => subtest.id),
					});

					return { success: true as const, score: scores.totalScore };
				}),
			);
		},
	};
}

export const submitService = createSubmitService({
	repository: createTryoutRepository(db),
	scoring: createScoringRepository(db),
	withTransaction: runInTransaction,
});
