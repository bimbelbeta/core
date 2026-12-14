import type { TryoutCategory } from "@bimbelbeta/contract/common/enums";
import { db } from "@bimbelbeta/db";
import type { Session } from "@/context";
import { DomainError } from "@/lib/domain-error";
import {
	buildDateIdCursorPage,
	buildRankingCursorPage,
	decodeDateIdPage,
	decodeRankingPage,
} from "@/lib/pagination/cursor";
import { availabilityOf } from "./availability";
import { flattenReviewQuestions, flattenTryoutQuestions } from "./question-utils";
import { type AttemptWithSubtestAttempts, createTryoutRepository, type TryoutRepository } from "./repository";
import { calcTryoutMaxScore } from "./scoring";
import { createScoringRepository, type ScoringRepository } from "./scoring.repository";
import { submitService, toTimelineInput } from "./submit.service";
import { reconcileTimeline, type TimelinePhase } from "./timeline";

export type ReadRepository = Pick<
	TryoutRepository,
	| "getTryoutById"
	| "getPublishedTryoutWithSubtestsById"
	| "getPublishedTryoutPreviewById"
	| "getAttemptByTryoutIdAndUserId"
	| "getAttemptWithSubtestAttemptsByTryoutIdAndUserId"
	| "getTryoutsForMember"
	| "getActiveAttemptsByUserId"
	| "getFeaturedTryoutByUserId"
	| "getAttemptHistoryByUserId"
	| "getFinishedAttemptResultByIdAndUserId"
	| "getFinishedAttemptsByTryoutIdAndUserId"
	| "getAttemptForReviewByIdAndUserId"
	| "getSubtestNameById"
	| "getActiveSubtestQuestionsBySubtestIdAndAttemptId"
	| "getReviewSubtestQuestionsBySubtestIdAndAttemptId"
	| "getRankingsByTryoutId"
	| "getRankingByTryoutIdAndUserId"
>;

export type TryoutReadServiceDependencies = {
	tryoutRepository: ReadRepository;
	scoringRepository: Pick<
		ScoringRepository,
		"getSubtestScoringInputsByTryoutIds" | "getExportSubtestScoresByAttemptIds"
	>;
	reconcileFindAttempt: (
		tryoutId: number,
		userId: string,
		now: Date,
	) => Promise<{ attempt: AttemptWithSubtestAttempts | undefined; phase: TimelinePhase }>;
};

export function createTryoutReadService({
	tryoutRepository,
	reconcileFindAttempt,
	scoringRepository,
}: TryoutReadServiceDependencies) {
	return {
		async getTryouts(
			input:
				| {
						limit?: number;
						after?: string;
						before?: string;
						level?: "utbk" | "tka";
						category?: TryoutCategory;
				  }
				| undefined,
			caller: Session["user"],
		) {
			const now = new Date();
			const { limit, backward: isBackward, cursorDateId, hasCursor } = decodeDateIdPage(input);

			const rows = await tryoutRepository.getTryoutsForMember({
				userId: caller.id,
				limit,
				backward: isBackward,
				cursorStartsAt: cursorDateId ?? null,
				level: input?.level,
				category: input?.category,
			});

			const { items, pageInfo } = buildDateIdCursorPage(rows, limit, isBackward, hasCursor);

			return {
				items: items.map((tryout) => ({
					...tryout,
					isOpen: availabilityOf(tryout, now) === "open",
				})),
				pageInfo,
			};
		},

		async getActiveAttempts(caller: Session["user"]) {
			const now = new Date();
			const rows = await tryoutRepository.getActiveAttemptsByUserId(caller.id, now);
			return rows.flatMap((row) => {
				if (row.tryout?.status !== "published") return [];
				const tryoutData = row.tryout;
				const completedSubtestIds = new Set(
					row.subtestAttempts
						.filter((sa) => sa.status === "finished" || (sa.status === "ongoing" && sa.deadline && sa.deadline <= now))
						.map((sa) => sa.subtestId),
				);
				const ongoing = row.subtestAttempts.find(
					(sa) => sa.status === "ongoing" && (!sa.deadline || sa.deadline > now),
				);
				const activeSubtest = ongoing
					? tryoutData.subtests.find((subtest) => subtest.id === ongoing.subtestId)
					: tryoutData.subtests.find((subtest) => !completedSubtestIds.has(subtest.id));

				return [
					{
						id: tryoutData.id,
						attemptId: row.id,
						attemptNumber: row.attemptNumber,
						title: tryoutData.title,
						category: tryoutData.category,
						totalSubtests: tryoutData.subtests.length,
						completedSubtests: completedSubtestIds.size,
						activeSubtestName: activeSubtest?.name ?? null,
						activeDeadline: ongoing ? ongoing.deadline : null,
						breakDeadline: ongoing ? null : (row.breakEndsAt ?? null),
					},
				];
			});
		},

		async getFeaturedTryout(caller: Session["user"]) {
			const data = await tryoutRepository.getFeaturedTryoutByUserId(caller.id);
			if (!data) throw new DomainError("NOT_FOUND", "Gagal menemukan paket Tryout!");

			let status: "finished" | "not_started" | "ongoing" = "not_started";
			if (data.startedAt) status = "ongoing";
			if (data.completedAt) status = "finished";

			return { ...data, status };
		},

		async getTryoutPreview(input: { id: number }, caller: Session["user"]) {
			const [tryoutData, attempt] = await Promise.all([
				tryoutRepository.getPublishedTryoutPreviewById(input.id),
				tryoutRepository.getAttemptByTryoutIdAndUserId(input.id, caller.id),
			]);
			if (!tryoutData) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan.");

			const visibleAttempt = attempt && !attempt.isRevoked ? attempt : null;
			return {
				...tryoutData,
				isOpen: availabilityOf(tryoutData, new Date()) === "open",
				attemptId: visibleAttempt?.id ?? null,
				attemptNumber: visibleAttempt?.attemptNumber ?? null,
				attemptStatus: visibleAttempt?.status ?? null,
			};
		},

		async getTryout(input: { id: number }, caller: Session["user"]) {
			const [tryoutData, initialAttempt] = await Promise.all([
				tryoutRepository.getPublishedTryoutWithSubtestsById(input.id),
				tryoutRepository.getAttemptWithSubtestAttemptsByTryoutIdAndUserId(input.id, caller.id),
			]);
			if (!tryoutData) throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan.");
			if (!initialAttempt || initialAttempt.isRevoked) {
				throw new DomainError("UNAUTHORIZED", "Gagal menemukan pengerjaan tryout.");
			}

			const now = new Date();
			const initialReconciled = reconcileTimeline(toTimelineInput(initialAttempt, tryoutData.subtests), now);
			const reconciled =
				initialReconciled.mutations.length > 0 ? await reconcileFindAttempt(input.id, caller.id, now) : null;
			const attempt = reconciled ? reconciled.attempt : initialAttempt;
			if (!attempt || attempt.isRevoked) {
				throw new DomainError("UNAUTHORIZED", "Gagal menemukan pengerjaan tryout.");
			}
			const phase = reconciled ? reconciled.phase : initialReconciled.phase;

			const mappedSubtests = tryoutData.subtests.map((subtest) => ({
				...subtest,
				questionCount: subtest.questionCount ?? 0,
			}));
			const baseTryoutData = { ...tryoutData, subtests: mappedSubtests };

			if (phase.phase === "finished") {
				return {
					...baseTryoutData,
					attempt: attempt,
					currentSubtest: null,
					overallDeadline: attempt.deadline,
					breakDeadline: null,
					autoSubmittedSubtestId: phase.autoSubmittedSubtestId,
					totalSubtests: mappedSubtests.length,
					completedSubtests: mappedSubtests.length,
				};
			}

			const completedSubtestIds = new Set(
				attempt.subtestAttempts.filter((sa) => sa.status === "finished").map((sa) => sa.subtestId),
			);
			const targetSubtestId = phase.phase === "break" ? phase.nextSubtestId : phase.subtestId;
			const currentSubtest = mappedSubtests.find((subtest) => subtest.id === targetSubtestId);

			if (!currentSubtest) {
				return {
					...baseTryoutData,
					attempt: attempt,
					currentSubtest: null,
					overallDeadline: attempt.deadline,
					breakDeadline: phase.phase === "break" ? phase.breakEndsAt : null,
					autoSubmittedSubtestId: phase.phase === "break" ? phase.autoSubmittedSubtestId : null,
					totalSubtests: mappedSubtests.length,
					completedSubtests: completedSubtestIds.size,
				};
			}

			if (phase.phase === "break") {
				return {
					...baseTryoutData,
					attempt: attempt,
					currentSubtest: {
						...currentSubtest,
						questions: [],
						deadline: null,
						status: "not_started" as const,
					},
					overallDeadline: attempt.deadline,
					breakDeadline: phase.breakEndsAt,
					autoSubmittedSubtestId: phase.autoSubmittedSubtestId,
					totalSubtests: mappedSubtests.length,
					completedSubtests: completedSubtestIds.size,
				};
			}

			const rows = await tryoutRepository.getActiveSubtestQuestionsBySubtestIdAndAttemptId(
				currentSubtest.id,
				attempt.id,
			);
			const questions = flattenTryoutQuestions(rows);

			return {
				...baseTryoutData,
				attempt: attempt,
				currentSubtest: {
					...currentSubtest,
					questions,
					deadline: phase.deadline,
					status: "ongoing" as const,
				},
				overallDeadline: attempt.deadline,
				breakDeadline: null,
				autoSubmittedSubtestId: null,
				totalSubtests: mappedSubtests.length,
				completedSubtests: completedSubtestIds.size,
			};
		},

		async getAttemptHistory(caller: Session["user"]) {
			const attempts = await tryoutRepository.getAttemptHistoryByUserId(caller.id);
			if (attempts.length === 0) return [];
			const scoringInputs = await scoringRepository.getSubtestScoringInputsByTryoutIds(
				attempts.map((attempt) => attempt.tryout.id),
			);
			const inputsByTryout = new Map<number, typeof scoringInputs>();
			for (const input of scoringInputs) {
				const list = inputsByTryout.get(input.tryoutId);
				if (list) list.push(input);
				else inputsByTryout.set(input.tryoutId, [input]);
			}
			return attempts.map((attempt) => ({
				...attempt,
				maxScore: calcTryoutMaxScore(inputsByTryout.get(attempt.tryout.id) ?? [], attempt.tryout.category),
			}));
		},

		async getAttemptResult(input: { attemptId: number }, caller: Session["user"]) {
			const attempt = await tryoutRepository.getFinishedAttemptResultByIdAndUserId(input.attemptId, caller.id);
			if (!attempt) throw new DomainError("NOT_FOUND", "Gagal menemukan pengerjaan tryout.");

			const [scoringInputs, subtestScoreRows, userAttempts] = await Promise.all([
				scoringRepository.getSubtestScoringInputsByTryoutIds([attempt.tryout.id]),
				scoringRepository.getExportSubtestScoresByAttemptIds([attempt.id]),
				tryoutRepository.getFinishedAttemptsByTryoutIdAndUserId(attempt.tryout.id, caller.id),
			]);
			const countsBySubtestId = new Map(
				subtestScoreRows.map((row) => [
					row.subtestId,
					{ correctCount: row.correctCount, questionCount: row.questionCount },
				]),
			);

			return {
				...attempt,
				isRetake: attempt.attemptNumber > 1,
				maxScore: calcTryoutMaxScore(scoringInputs, attempt.tryout.category),
				subtestAttempts: attempt.subtestAttempts.map((sa) => {
					const counts = countsBySubtestId.get(sa.subtestId);
					return {
						...sa,
						correctCount: counts?.correctCount ?? 0,
						questionCount: counts?.questionCount ?? 0,
					};
				}),
				allAttempts: userAttempts.map((attempt) => ({
					id: attempt.id,
					attemptNumber: attempt.attemptNumber,
					score: attempt.score,
					status: attempt.status,
					completedAt: attempt.completedAt,
				})),
			};
		},

		async getRankings(
			input: { id: number; limit?: number; after?: string; before?: string; search?: string; universityId?: number },
			caller: Session["user"],
		) {
			const tryoutData = await tryoutRepository.getTryoutById(input.id);
			if (!tryoutData || tryoutData.status === "draft") {
				throw new DomainError("NOT_FOUND", "Tryout tidak ditemukan");
			}

			const myRankRow = await tryoutRepository.getRankingByTryoutIdAndUserId(input.id, caller.id);
			if (!myRankRow) {
				return {
					items: [],
					myRank: null,
					pageInfo: {
						hasNextPage: false,
						hasPreviousPage: false,
						startCursor: null,
						endCursor: null,
					},
				};
			}

			const { limit, backward: isBackward, cursorRanking, hasCursor } = decodeRankingPage(input);
			const search = input.search?.trim() || undefined;

			const rows = await tryoutRepository.getRankingsByTryoutId({
				tryoutId: input.id,
				limit,
				backward: isBackward,
				cursor: cursorRanking,
				search,
				universityId: input.universityId,
			});

			const { items, pageInfo } = buildRankingCursorPage(rows, limit, isBackward, hasCursor);

			return {
				items: items.map((row) => ({
					rank: row.rank,
					userId: row.userId,
					name: row.name,
					targetUniversityName: row.targetUniversityName,
					targetStudyProgramName: row.targetStudyProgramName,
					score: Number(row.score),
				})),
				myRank: {
					rank: myRankRow.rank,
					score: Number(myRankRow.score),
					totalParticipants: myRankRow.totalParticipants,
					percentile: Math.ceil(((myRankRow.countStrictlyHigher + 1) / myRankRow.totalParticipants) * 100),
				},
				pageInfo,
			};
		},

		async getAttemptReview(input: { attemptId: number; subtestId: number }, caller: Session["user"]) {
			const attempt = await tryoutRepository.getAttemptForReviewByIdAndUserId(input.attemptId, caller.id);
			if (!attempt) throw new DomainError("NOT_FOUND", "Gagal menemukan pengerjaan tryout.");

			const subtestAttempt = attempt.subtestAttempts.find((sa) => sa.subtestId === input.subtestId);
			if (subtestAttempt?.status !== "finished") {
				throw new DomainError("BAD_REQUEST", "Subtest belum selesai atau tidak ditemukan.");
			}

			const [rows, subtestData] = await Promise.all([
				tryoutRepository.getReviewSubtestQuestionsBySubtestIdAndAttemptId(input.subtestId, attempt.id),
				tryoutRepository.getSubtestNameById(input.subtestId),
			]);
			if (!subtestData) throw new DomainError("NOT_FOUND", "Subtest tidak ditemukan");
			const questions = flattenReviewQuestions(rows);

			return {
				tryout: attempt.tryout ?? { id: 0, title: "", category: "utbk" as const },
				attemptNumber: attempt.attemptNumber,
				isRetake: attempt.attemptNumber > 1,
				subtest: subtestData,
				questions,
			};
		},
	};
}

export const tryoutReadService = createTryoutReadService({
	tryoutRepository: createTryoutRepository(db),
	scoringRepository: createScoringRepository(db),
	reconcileFindAttempt: (tryoutId, userId, now) => submitService.reconcileFindAttempt(tryoutId, userId, now),
});
