import { describe, expect, test } from "bun:test";
import { createDateIdCursor, createRankingCursor } from "@/lib/pagination/cursor";
import { makeAttemptRow, makeSubtest, makeSubtestAttempt, makeTryout, makeUser } from "@/test-fixtures";
import type { SubtestQuestionRow } from "./question-utils";
import type { TryoutReadServiceDependencies } from "./read.service";
import { createTryoutReadService } from "./read.service";
import type {
	ActiveAttemptRow,
	AttemptRow,
	AttemptWithSubtestAttempts,
	FeaturedTryoutRow,
	HistoryRow,
	MemberListQuery,
	MemberTryoutListItem,
	RankingListQuery,
	RankingRow,
	ResultRow,
	ReviewAttemptRow,
	TryoutPreviewRow,
	TryoutRow,
	TryoutWithSubtests,
	UserFinishedAttemptSummary,
	UserRankingRow,
} from "./repository";
import type { ExportSubtestScoreRow, SubtestScoringInput } from "./scoring.repository";
import type { TimelinePhase } from "./timeline";

const caller = makeUser();
const subtests = [makeSubtest({ id: 10, name: "First", order: 1 }), makeSubtest({ id: 11, name: "Second", order: 2 })];
const tryout: TryoutWithSubtests = { ...makeTryout(), subtests };
const subtestAttemptFinished = makeSubtestAttempt({
	subtestId: 10,
	completedAt: new Date(),
	status: "finished",
	score: 800,
});
const subtestAttemptOngoing = makeSubtestAttempt({ id: 6, subtestId: 11 });
const attempt: AttemptWithSubtestAttempts = {
	...makeAttemptRow({ usedCredit: true }),
	subtestAttempts: [subtestAttemptFinished],
};
const questionRows = [
	{
		questionId: 21,
		questionContent: "Berapa hasil 1 + 1?",
		questionContentJson: null,
		questionType: "multiple_choice" as const,
		essayCorrectAnswer: null,
		discussion: "Pembahasan",
		discussionJson: null,
		choiceId: 31,
		choiceContent: "2",
		choiceCode: "A",
		isCorrectChoice: true,
		userSelectedChoiceId: 31,
		userSelectedChoiceIds: null,
		userEssayAnswer: null,
		userIsDoubtful: false,
	},
];

type ReadRepositoryOverrides = {
	tryoutById?: TryoutRow | undefined;
	tryouts?: Array<TryoutWithSubtests | undefined>;
	tryout?: TryoutWithSubtests | undefined;
	preview?: TryoutPreviewRow | undefined;
	rawAttempt?: AttemptRow | undefined;
	attempts?: Array<AttemptWithSubtestAttempts | undefined>;
	attempt?: AttemptWithSubtestAttempts | undefined;
	activeAttempts?: ActiveAttemptRow[];
	featured?: FeaturedTryoutRow | undefined;
	history?: HistoryRow[];
	scoringInputs?: SubtestScoringInput[];
	exportSubtestScores?: ExportSubtestScoreRow[];
	userFinishedAttempts?: UserFinishedAttemptSummary[];
	result?: ResultRow | undefined;
	reviewAttempt?: ReviewAttemptRow | undefined;
	subtestName?: { name: string } | undefined;
	rows?: SubtestQuestionRow[][];
	subtestQuestionRows?: SubtestQuestionRow[][];
	rankingRows?: RankingRow[];
	rankingQueries?: RankingListQuery[];
	userRanking?: UserRankingRow | undefined;
	reconciled?: Array<{ tryoutId: number; userId: string }>;
	reconcileResult?: { attempt: AttemptWithSubtestAttempts | undefined; phase: TimelinePhase };
};

function makeRepository(overrides: ReadRepositoryOverrides) {
	const pendingTryouts = overrides.tryouts ? [...overrides.tryouts] : [];
	const pendingAttempts = overrides.attempts ? [...overrides.attempts] : [];
	const pendingRows = overrides.subtestQuestionRows ? [...overrides.subtestQuestionRows] : [];
	return {
		getTryoutById: async () => overrides.tryoutById,
		getPublishedTryoutWithSubtestsById: async () =>
			pendingTryouts.length > 0 ? pendingTryouts.shift() : overrides.tryout,
		getPublishedTryoutPreviewById: async () => overrides.preview,
		getAttemptByTryoutIdAndUserId: async () => overrides.rawAttempt,
		getAttemptWithSubtestAttemptsByTryoutIdAndUserId: async () =>
			pendingAttempts.length > 0 ? pendingAttempts.shift() : overrides.attempt,
		getTryoutsForMember: async (): Promise<MemberTryoutListItem[]> => [],
		getActiveAttemptsByUserId: async (): Promise<ActiveAttemptRow[]> => overrides.activeAttempts ?? [],
		getFeaturedTryoutByUserId: async () => overrides.featured,
		getAttemptHistoryByUserId: async () => overrides.history ?? [],
		getFinishedAttemptsByTryoutIdAndUserId: async () => overrides.userFinishedAttempts ?? [],
		getFinishedAttemptResultByIdAndUserId: async () => overrides.result,
		getAttemptForReviewByIdAndUserId: async () => overrides.reviewAttempt,
		getSubtestNameById: async () => overrides.subtestName,
		getActiveSubtestQuestionsBySubtestIdAndAttemptId: async () => pendingRows.shift() ?? questionRows,
		getReviewSubtestQuestionsBySubtestIdAndAttemptId: async () => pendingRows.shift() ?? questionRows,
		getRankingsByTryoutId: async (query: RankingListQuery) => {
			overrides.rankingQueries?.push(query);
			return overrides.rankingRows ?? [];
		},
		getRankingByTryoutIdAndUserId: async () => overrides.userRanking,
	};
}

function makeService(overrides: ReadRepositoryOverrides) {
	const tryoutRepository = makeRepository(overrides);
	const dependencies: TryoutReadServiceDependencies = {
		tryoutRepository,
		scoringRepository: {
			getSubtestScoringInputsByTryoutIds: async () => overrides.scoringInputs ?? [],
			getExportSubtestScoresByAttemptIds: async () => overrides.exportSubtestScores ?? [],
		},
		reconcileFindAttempt: async (tryoutId: number, userId: string) => {
			overrides.reconciled = overrides.reconciled ?? [];
			overrides.reconciled.push({ tryoutId, userId });
			return (
				overrides.reconcileResult ?? {
					attempt: overrides.attempt,
					phase: { phase: "finished", autoSubmittedSubtestId: null },
				}
			);
		},
	};
	return { service: createTryoutReadService(dependencies), repository: tryoutRepository };
}

function baseOverrides(): ReadRepositoryOverrides {
	return {};
}

describe("tryout find (resume)", () => {
	test("rejects a tryout that is not published", async () => {
		const { service } = makeService({ ...baseOverrides(), tryout: undefined });
		await expect(service.getTryout({ id: 1 }, caller)).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "Tryout tidak ditemukan.",
		});
	});

	test("rejects a caller without an attempt or with a revoked attempt", async () => {
		const missing = makeService({ ...baseOverrides(), tryout, attempt: undefined });
		await expect(missing.service.getTryout({ id: 1 }, caller)).rejects.toMatchObject({
			code: "UNAUTHORIZED",
			message: "Gagal menemukan pengerjaan tryout.",
		});
		const revoked = makeService({
			...baseOverrides(),
			tryout,
			attempt: { ...attempt, isRevoked: true },
		});
		await expect(revoked.service.getTryout({ id: 1 }, caller)).rejects.toMatchObject({
			code: "UNAUTHORIZED",
			message: "Gagal menemukan pengerjaan tryout.",
		});
	});

	test("returns a finished attempt with no current subtest", async () => {
		const { service } = makeService({
			...baseOverrides(),
			tryout,
			attempt: { ...attempt, status: "finished" as const, completedAt: new Date(), score: 700 },
		});
		const found = await service.getTryout({ id: 1 }, caller);
		expect(found).toMatchObject({
			id: 1,
			currentSubtest: null,
			totalSubtests: 2,
			completedSubtests: 2,
		});
		expect(found.attempt.status).toBe("finished");
		expect(found.attempt.score).toBe(700);
	});

	test("chain-finishes an expired ongoing attempt via locked reconciliation", async () => {
		const expiredFirst = {
			...subtestAttemptOngoing,
			id: 5,
			subtestId: 10,
			deadline: new Date(Date.now() - 180 * 60_000),
		};
		const finishedSecond = {
			...subtestAttemptFinished,
			id: 6,
			subtestId: 11,
			completedAt: new Date(Date.now() - 140 * 60_000),
			autoSubmitted: true,
		};
		const overrides: ReadRepositoryOverrides = {
			...baseOverrides(),
			tryout,
			attempt: { ...attempt, deadline: new Date(Date.now() - 60_000), subtestAttempts: [expiredFirst] },
			reconcileResult: {
				attempt: {
					...attempt,
					status: "finished",
					completedAt: finishedSecond.completedAt,
					score: 400,
					subtestAttempts: [{ ...expiredFirst, status: "finished", autoSubmitted: true }, finishedSecond],
				},
				phase: { phase: "finished", autoSubmittedSubtestId: 11 },
			},
		};
		const found = await makeService(overrides).service.getTryout({ id: 1 }, caller);
		expect(overrides.reconciled).toEqual([{ tryoutId: 1, userId: "user-1" }]);
		expect(found).toMatchObject({
			currentSubtest: null,
			breakDeadline: null,
			autoSubmittedSubtestId: 11,
			totalSubtests: 2,
			completedSubtests: 2,
		});
		expect(found.attempt.status).toBe("finished");
		expect(found.attempt.score).toBe(400);
	});

	test("resumes the current subtest with its questions and deadline", async () => {
		const { service } = makeService({
			...baseOverrides(),
			tryout,
			attempt: { ...attempt, subtestAttempts: [subtestAttemptFinished, subtestAttemptOngoing] },
		});
		const found = await service.getTryout({ id: 1 }, caller);
		expect(found).toMatchObject({
			totalSubtests: 2,
			completedSubtests: 1,
			overallDeadline: attempt.deadline,
		});
		expect(found.currentSubtest).toMatchObject({
			id: 11,
			name: "Second",
			deadline: subtestAttemptOngoing.deadline,
			status: "ongoing",
		});
		expect(found.currentSubtest?.questions).toEqual([
			{
				id: 21,
				content: {
					type: "doc",
					content: [{ type: "paragraph", content: [{ type: "text", text: "Berapa hasil 1 + 1?" }] }],
				},
				type: "multiple_choice",
				choices: [{ id: 31, content: "2", code: "A" }],
				userAnswer: {
					selectedChoiceId: 31,
					selectedChoiceIds: null,
					essayAnswer: null,
					isDoubtful: false,
				},
			},
		]);
	});

	test("presents an active break subtest as not_started without questions and zero locks", async () => {
		const breakEndsAt = new Date(Date.now() + 45_000);
		const breakOverallDeadline = new Date(breakEndsAt.getTime() + 30 * 60_000);
		const manualOverrides = baseOverrides();
		const manualFound = await makeService({
			...manualOverrides,
			tryout,
			attempt: { ...attempt, deadline: breakOverallDeadline, breakEndsAt, subtestAttempts: [subtestAttemptFinished] },
		}).service.getTryout({ id: 1 }, caller);
		expect(manualOverrides.reconciled).toBeUndefined();
		expect(manualFound.currentSubtest).toMatchObject({
			id: 11,
			questions: [],
			deadline: null,
			status: "not_started",
		});
		expect(manualFound.breakDeadline).toEqual(breakEndsAt);
		expect(manualFound.autoSubmittedSubtestId).toBeNull();

		const timeoutOverrides = baseOverrides();
		const timeoutFound = await makeService({
			...timeoutOverrides,
			tryout,
			attempt: {
				...attempt,
				deadline: breakOverallDeadline,
				breakEndsAt,
				subtestAttempts: [{ ...subtestAttemptFinished, autoSubmitted: true }],
			},
		}).service.getTryout({ id: 1 }, caller);
		expect(timeoutOverrides.reconciled).toBeUndefined();
		expect(timeoutFound.breakDeadline).toEqual(breakEndsAt);
		expect(timeoutFound.autoSubmittedSubtestId).toBe(10);
	});

	test("reconciles expired subtest into finished when all subtests are done", async () => {
		const finishedSecond = { ...subtestAttemptFinished, subtestId: 11, id: 7 };
		const overrides: ReadRepositoryOverrides = {
			...baseOverrides(),
			tryout,
			attempt: { ...attempt, subtestAttempts: [subtestAttemptFinished, finishedSecond] },
			reconcileResult: {
				attempt: { ...attempt, status: "finished", subtestAttempts: [subtestAttemptFinished, finishedSecond] },
				phase: { phase: "finished", autoSubmittedSubtestId: null },
			},
		};
		const found = await makeService(overrides).service.getTryout({ id: 1 }, caller);
		expect(overrides.reconciled).toEqual([{ tryoutId: 1, userId: "user-1" }]);
		expect(found.currentSubtest).toBeNull();
		expect(found.completedSubtests).toBe(2);
	});

	test("uses lock-free fast path when active subtest has not expired or attempt is finished", async () => {
		const activeOverrides = baseOverrides();
		const activeResult = await makeService({
			...activeOverrides,
			tryout,
			attempt: { ...attempt, subtestAttempts: [subtestAttemptFinished, subtestAttemptOngoing] },
		}).service.getTryout({ id: 1 }, caller);
		expect(activeOverrides.reconciled).toBeUndefined();
		expect(activeResult.autoSubmittedSubtestId).toBeNull();

		const finishedOverrides = baseOverrides();
		const finishedResult = await makeService({
			...finishedOverrides,
			tryout,
			attempt: { ...attempt, status: "finished", completedAt: new Date(), score: 750 },
		}).service.getTryout({ id: 1 }, caller);
		expect(finishedOverrides.reconciled).toBeUndefined();
		expect(finishedResult.autoSubmittedSubtestId).toBeNull();
	});

	test("reconciles expired ongoing subtest within 60s into break with autoSubmittedSubtestId", async () => {
		const subtestDeadline = new Date(Date.now() - 10_000);
		const breakEndsAt = new Date(subtestDeadline.getTime() + 60_000);
		const expiredFirst = { ...subtestAttemptOngoing, id: 5, subtestId: 10, deadline: subtestDeadline };
		const overrides: ReadRepositoryOverrides = {
			...baseOverrides(),
			tryout,
			attempt: { ...attempt, subtestAttempts: [expiredFirst] },
			reconcileResult: {
				attempt: {
					...attempt,
					breakEndsAt,
					subtestAttempts: [{ ...expiredFirst, status: "finished", completedAt: subtestDeadline, autoSubmitted: true }],
				},
				phase: { phase: "break", nextSubtestId: 11, breakEndsAt, autoSubmittedSubtestId: 10 },
			},
		};
		const found = await makeService(overrides).service.getTryout({ id: 1 }, caller);
		expect(overrides.reconciled).toEqual([{ tryoutId: 1, userId: "user-1" }]);
		expect(found.autoSubmittedSubtestId).toBe(10);
		expect(found.breakDeadline).toEqual(breakEndsAt);
		expect(found.currentSubtest).toMatchObject({ id: 11, status: "not_started", deadline: null, questions: [] });
		expect(found.completedSubtests).toBe(1);
	});

	test("reconciles expired break / offline advance to ongoing next subtest with null autoSubmittedSubtestId", async () => {
		const expiredFirst = { ...subtestAttemptOngoing, id: 5, subtestId: 10, deadline: new Date(Date.now() - 300_000) };
		const startedAt = new Date(expiredFirst.deadline.getTime() + 60_000);
		const openedSecond = {
			...subtestAttemptOngoing,
			id: 6,
			subtestId: 11,
			startedAt,
			deadline: new Date(Date.now() + 600_000),
		};
		const overrides: ReadRepositoryOverrides = {
			...baseOverrides(),
			tryout,
			attempt: { ...attempt, subtestAttempts: [expiredFirst] },
			reconcileResult: {
				attempt: {
					...attempt,
					subtestAttempts: [
						{ ...expiredFirst, status: "finished", completedAt: expiredFirst.deadline, autoSubmitted: true },
						openedSecond,
					],
				},
				phase: { phase: "ongoing_subtest", subtestId: 11, startedAt, deadline: openedSecond.deadline },
			},
		};
		const found = await makeService(overrides).service.getTryout({ id: 1 }, caller);
		expect(overrides.reconciled).toEqual([{ tryoutId: 1, userId: "user-1" }]);
		expect(found.autoSubmittedSubtestId).toBeNull();
		expect(found.breakDeadline).toBeNull();
		expect(found.currentSubtest).toMatchObject({ id: 11, status: "ongoing", deadline: openedSecond.deadline });
		expect(found.completedSubtests).toBe(1);
	});

	test("reconciles expired final subtest to finished status with autoSubmittedSubtestId", async () => {
		const expiredFinal = { ...subtestAttemptOngoing, id: 6, subtestId: 11, deadline: new Date(Date.now() - 60_000) };
		const overrides: ReadRepositoryOverrides = {
			...baseOverrides(),
			tryout,
			attempt: { ...attempt, subtestAttempts: [subtestAttemptFinished, expiredFinal] },
			reconcileResult: {
				attempt: {
					...attempt,
					status: "finished",
					completedAt: expiredFinal.deadline,
					score: 900,
					subtestAttempts: [
						subtestAttemptFinished,
						{ ...expiredFinal, status: "finished", completedAt: expiredFinal.deadline, autoSubmitted: true },
					],
				},
				phase: { phase: "finished", autoSubmittedSubtestId: 11 },
			},
		};
		const found = await makeService(overrides).service.getTryout({ id: 1 }, caller);
		expect(overrides.reconciled).toEqual([{ tryoutId: 1, userId: "user-1" }]);
		expect(found.attempt.status).toBe("finished");
		expect(found.attempt.score).toBe(900);
		expect(found.currentSubtest).toBeNull();
		expect(found.autoSubmittedSubtestId).toBe(11);
	});
});

describe("featured tryout", () => {
	test("rejects a member with no published tryout", async () => {
		const { service } = makeService({ ...baseOverrides(), featured: undefined });
		await expect(service.getFeaturedTryout(caller)).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "Gagal menemukan paket Tryout!",
		});
	});

	test("maps the attempt state to a status", async () => {
		const { service } = makeService({
			...baseOverrides(),
			featured: {
				id: 1,
				title: "Tryout",
				passingGrade: 600,
				startsAt: null,
				endsAt: null,
				attemptId: 8,
				category: "utbk" as const,
				attemptStatus: null,
				startedAt: null,
				completedAt: null,
			},
		});
		expect(await service.getFeaturedTryout(caller)).toMatchObject({ id: 1, status: "not_started" });

		const { service: ongoing } = makeService({
			...baseOverrides(),
			featured: {
				id: 1,
				title: "Tryout",
				passingGrade: 600,
				startsAt: null,
				endsAt: null,
				attemptId: 8,
				category: "utbk" as const,
				attemptStatus: "ongoing" as const,
				startedAt: new Date(),
				completedAt: null,
			},
		});
		expect(await ongoing.getFeaturedTryout(caller)).toMatchObject({ status: "ongoing" });
	});
});

describe("tryout list", () => {
	test("marks published tryouts open by their window", async () => {
		const now = new Date();
		const rows = [
			{
				id: 1,
				title: "Open",
				passingGrade: 600,
				startsAt: null,
				endsAt: null,
				attemptId: null,
				attemptNumber: null,
				category: "utbk" as const,
				attemptStatus: null,
			},
			{
				id: 2,
				title: "Upcoming",
				passingGrade: 600,
				startsAt: new Date(now.getTime() + 60_000),
				endsAt: null,
				attemptId: null,
				attemptNumber: null,
				category: "utbk" as const,
				attemptStatus: null,
			},
			{
				id: 3,
				title: "Closed",
				passingGrade: 600,
				startsAt: null,
				endsAt: new Date(now.getTime() - 60_000),
				attemptId: null,
				attemptNumber: null,
				category: "utbk" as const,
				attemptStatus: null,
			},
			{
				id: 4,
				title: "Closing now",
				passingGrade: 600,
				startsAt: null,
				endsAt: new Date(now.getTime() + 60_000),
				attemptId: null,
				attemptNumber: null,
				category: "utbk" as const,
				attemptStatus: null,
			},
		];
		const listCalls: MemberListQuery[] = [];
		const tryoutRepository = {
			getTryoutById: async () => undefined,
			getPublishedTryoutWithSubtestsById: async () => undefined,
			getPublishedTryoutPreviewById: async () => undefined,
			getAttemptByTryoutIdAndUserId: async () => undefined,
			getAttemptWithSubtestAttemptsByTryoutIdAndUserId: async () => undefined,
			getTryoutsForMember: async (query: MemberListQuery) => {
				listCalls.push(query);
				return rows;
			},
			getActiveAttemptsByUserId: async () => [],
			getFeaturedTryoutByUserId: async () => undefined,
			getAttemptHistoryByUserId: async () => [],
			getFinishedAttemptsByTryoutIdAndUserId: async () => [],
			getFinishedAttemptResultByIdAndUserId: async () => undefined,
			getAttemptForReviewByIdAndUserId: async () => undefined,
			getSubtestNameById: async () => undefined,
			getActiveSubtestQuestionsBySubtestIdAndAttemptId: async () => [],
			getReviewSubtestQuestionsBySubtestIdAndAttemptId: async () => [],
			getRankingsByTryoutId: async () => [],
			getRankingByTryoutIdAndUserId: async () => undefined,
		};
		const service = createTryoutReadService({
			tryoutRepository,
			scoringRepository: {
				getSubtestScoringInputsByTryoutIds: async () => [],
				getExportSubtestScoresByAttemptIds: async () => [],
			},
			reconcileFindAttempt: async () => ({
				attempt: undefined,
				phase: { phase: "finished", autoSubmittedSubtestId: null },
			}),
		});

		const listed = await service.getTryouts({ limit: 20, after: createDateIdCursor(rows[0]!.startsAt, 1) }, caller);

		expect(listed.items.map((item) => [item.id, item.isOpen])).toEqual([
			[1, true],
			[2, false],
			[3, false],
			[4, true],
		]);
		expect(listed.pageInfo).toEqual({
			hasNextPage: false,
			hasPreviousPage: true,
			startCursor: createDateIdCursor(rows[0]!.startsAt, 1),
			endCursor: createDateIdCursor(rows[3]!.startsAt, 4),
		});

		await service.getTryouts({ level: "tka", category: "smp" }, caller);
		expect(listCalls[1]).toMatchObject({
			userId: caller.id,
			level: "tka",
			category: "smp",
		});
	});
});

describe("active tryouts", () => {
	test("maps ongoing, break, and non-published active attempts", async () => {
		const ongoingDeadline = new Date("2100-01-01T10:00:00Z");
		const breakDeadline = new Date("2100-01-01T10:05:00Z");
		const activeAttempts: ActiveAttemptRow[] = [
			{
				id: 101,
				attemptNumber: 1,
				breakEndsAt: new Date("2100-01-01T09:59:00Z"),
				tryout: {
					id: 1,
					title: "UTBK Ongoing",
					category: "utbk",
					status: "published",
					subtests: [
						{ id: 10, name: "PU", order: 1 },
						{ id: 11, name: "PBM", order: 2 },
					],
				},
				subtestAttempts: [
					{ subtestId: 10, status: "finished", deadline: new Date("2100-01-01T09:30:00Z") },
					{ subtestId: 11, status: "ongoing", deadline: ongoingDeadline },
				],
			},
			{
				id: 102,
				attemptNumber: 2,
				breakEndsAt: breakDeadline,
				tryout: {
					id: 2,
					title: "TKA Break",
					category: "sma",
					status: "published",
					subtests: [
						{ id: 20, name: "Matematika", order: 1 },
						{ id: 21, name: "Fisika", order: 2 },
						{ id: 22, name: "Kimia", order: 3 },
					],
				},
				subtestAttempts: [{ subtestId: 20, status: "finished", deadline: new Date("2100-01-01T09:30:00Z") }],
			},
			{
				id: 103,
				attemptNumber: 1,
				breakEndsAt: null,
				tryout: {
					id: 3,
					title: "Draft Hidden",
					category: "sd",
					status: "draft",
					subtests: [{ id: 30, name: "Sub", order: 1 }],
				},
				subtestAttempts: [{ subtestId: 30, status: "ongoing", deadline: ongoingDeadline }],
			},
			{
				id: 104,
				attemptNumber: 1,
				breakEndsAt: null,
				tryout: null,
				subtestAttempts: [],
			},
			{
				id: 105,
				attemptNumber: 1,
				breakEndsAt: null,
				tryout: {
					id: 5,
					title: "All Finished",
					category: "smp",
					status: "published",
					subtests: [{ id: 50, name: "Only", order: 1 }],
				},
				subtestAttempts: [{ subtestId: 50, status: "finished", deadline: new Date("2100-01-01T09:30:00Z") }],
			},
		];
		const { service } = makeService({ ...baseOverrides(), activeAttempts });

		const result = await service.getActiveAttempts(caller);

		expect(result).toEqual([
			{
				id: 1,
				attemptId: 101,
				attemptNumber: 1,
				title: "UTBK Ongoing",
				category: "utbk",
				totalSubtests: 2,
				completedSubtests: 1,
				activeSubtestName: "PBM",
				activeDeadline: ongoingDeadline,
				breakDeadline: null,
			},
			{
				id: 2,
				attemptId: 102,
				attemptNumber: 2,
				title: "TKA Break",
				category: "sma",
				totalSubtests: 3,
				completedSubtests: 1,
				activeSubtestName: "Fisika",
				activeDeadline: null,
				breakDeadline,
			},
			{
				id: 5,
				attemptId: 105,
				attemptNumber: 1,
				title: "All Finished",
				category: "smp",
				totalSubtests: 1,
				completedSubtests: 1,
				activeSubtestName: null,
				activeDeadline: null,
				breakDeadline: null,
			},
		]);
	});
});

describe("history and result", () => {
	test("normalizes history scores and keeps the tryout summary", async () => {
		const historyRow: HistoryRow = {
			id: 8,
			attemptNumber: 1,
			score: 700,
			status: "finished",
			startedAt: new Date(),
			completedAt: new Date(),
			tryout: { id: 1, title: "Tryout", category: "utbk" },
		};
		const { service } = makeService({ ...baseOverrides(), history: [historyRow] });
		const items = await service.getAttemptHistory(caller);
		expect(items).toEqual([
			{
				id: 8,
				attemptNumber: 1,
				score: 700,
				maxScore: 0,
				status: "finished",
				startedAt: historyRow.startedAt,
				completedAt: historyRow.completedAt,
				tryout: { id: 1, title: "Tryout", category: "utbk" },
			},
		]);
	});

	test("derives the history max score from the tryout's scoring maps", async () => {
		const historyRow: HistoryRow = {
			id: 8,
			attemptNumber: 1,
			score: 700,
			status: "finished",
			startedAt: new Date(),
			completedAt: new Date(),
			tryout: { id: 1, title: "Tryout", category: "utbk" },
		};
		const { service } = makeService({
			...baseOverrides(),
			history: [historyRow],
			scoringInputs: [
				{ tryoutId: 1, scoringMap: { "10": 800 }, questionCount: 10 },
				{ tryoutId: 2, scoringMap: null, questionCount: 5 },
			],
		});
		const items = await service.getAttemptHistory(caller);
		expect(items.map((item) => item.maxScore)).toEqual([800]);
	});

	test("rejects a result that is not the caller's finished attempt", async () => {
		const { service } = makeService({ ...baseOverrides(), result: undefined });
		await expect(service.getAttemptResult({ attemptId: 99 }, caller)).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "Gagal menemukan pengerjaan tryout.",
		});
	});

	test("normalizes the result scores of the attempt and its subtests", async () => {
		const completedAt = new Date();
		const result: ResultRow = {
			id: 8,
			attemptNumber: 1,
			startedAt: new Date(),
			score: 700,
			deadline: new Date("2100-01-01"),
			completedAt,
			status: "finished",
			usedCredit: true,
			usedAccessCode: false,
			tryout: {
				id: 1,
				title: "Tryout",
				category: "utbk",
				passingGrade: 600,
				subtests: [{ id: 10, name: "First", duration: 30 }],
			},
			subtestAttempts: [{ id: 5, subtestId: 10, status: "finished", completedAt, score: 800 }],
		};
		const { service } = makeService({
			...baseOverrides(),
			result,
			scoringInputs: [{ tryoutId: 1, scoringMap: { "10": 800 }, questionCount: 10 }],
			exportSubtestScores: [{ tryoutAttemptId: 8, subtestId: 10, score: 800, correctCount: 8, questionCount: 10 }],
			userFinishedAttempts: [
				{ id: 8, attemptNumber: 1, score: 700, status: "finished", completedAt },
				{ id: 9, attemptNumber: 2, score: 850, status: "finished", completedAt },
			],
		});
		const found = await service.getAttemptResult({ attemptId: 8 }, caller);
		expect(found.score).toBe(700);
		expect(found.maxScore).toBe(800);
		expect(found.subtestAttempts).toEqual([
			{
				id: 5,
				subtestId: 10,
				status: "finished",
				completedAt,
				score: 800,
				correctCount: 8,
				questionCount: 10,
			},
		]);
		expect(found.isRetake).toBe(false);
		expect(found.allAttempts).toEqual([
			{ id: 8, attemptNumber: 1, score: 700, status: "finished", completedAt },
			{ id: 9, attemptNumber: 2, score: 850, status: "finished", completedAt },
		]);
	});

	test("uses TKA maxScore 100 for history and result regardless of scoringMap", async () => {
		const completedAt = new Date();
		const historyRow: HistoryRow = {
			id: 8,
			attemptNumber: 1,
			score: 66.67,
			status: "finished",
			startedAt: new Date(),
			completedAt,
			tryout: { id: 1, title: "TKA SMA", category: "sma" },
		};
		const result: ResultRow = {
			id: 8,
			attemptNumber: 1,
			startedAt: new Date(),
			score: 66.67,
			deadline: new Date("2100-01-01"),
			completedAt,
			status: "finished",
			usedCredit: false,
			usedAccessCode: false,
			tryout: {
				id: 1,
				title: "TKA SMA",
				category: "sma",
				passingGrade: 60,
				subtests: [{ id: 10, name: "Matematika", duration: 30 }],
			},
			subtestAttempts: [{ id: 5, subtestId: 10, status: "finished", completedAt, score: 66.67 }],
		};
		const { service } = makeService({
			...baseOverrides(),
			history: [historyRow],
			result,
			scoringInputs: [{ tryoutId: 1, scoringMap: { "3": 900 }, questionCount: 3 }],
			exportSubtestScores: [{ tryoutAttemptId: 8, subtestId: 10, score: 66.67, correctCount: 2, questionCount: 3 }],
		});
		const history = await service.getAttemptHistory(caller);
		expect(history[0]?.maxScore).toBe(100);
		expect(history[0]?.score).toBe(66.67);

		const found = await service.getAttemptResult({ attemptId: 8 }, caller);
		expect(found.maxScore).toBe(100);
		expect(found.score).toBe(66.67);
		expect(found.subtestAttempts[0]).toMatchObject({ score: 66.67, correctCount: 2, questionCount: 3 });
	});

	test("populates allAttempts and marks isRetake for retake results", async () => {
		const completedAt1 = new Date("2026-01-01T10:00:00Z");
		const completedAt2 = new Date("2026-01-02T10:00:00Z");
		const userFinishedAttempts: UserFinishedAttemptSummary[] = [
			{ id: 8, attemptNumber: 1, score: 650, status: "finished", completedAt: completedAt1 },
			{ id: 9, attemptNumber: 2, score: 820, status: "finished", completedAt: completedAt2 },
		];
		const result: ResultRow = {
			id: 9,
			attemptNumber: 2,
			startedAt: new Date("2026-01-02T09:00:00Z"),
			score: 820,
			deadline: new Date("2100-01-01"),
			completedAt: completedAt2,
			status: "finished",
			usedCredit: false,
			usedAccessCode: false,
			tryout: {
				id: 1,
				title: "Tryout",
				category: "utbk",
				passingGrade: 600,
				subtests: [{ id: 10, name: "First", duration: 30 }],
			},
			subtestAttempts: [{ id: 6, subtestId: 10, status: "finished", completedAt: completedAt2, score: 820 }],
		};
		const { service } = makeService({
			...baseOverrides(),
			result,
			userFinishedAttempts,
			scoringInputs: [{ tryoutId: 1, scoringMap: { "10": 900 }, questionCount: 10 }],
		});

		const found = await service.getAttemptResult({ attemptId: 9 }, caller);

		expect(found.attemptNumber).toBe(2);
		expect(found.isRetake).toBe(true);
		expect(found.allAttempts).toEqual(userFinishedAttempts);
	});
});

describe("subtest review", () => {
	test("rejects an attempt the caller does not own", async () => {
		const { service } = makeService({ ...baseOverrides(), reviewAttempt: undefined });
		await expect(service.getAttemptReview({ attemptId: 8, subtestId: 10 }, caller)).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "Gagal menemukan pengerjaan tryout.",
		});
	});

	test("rejects a subtest that is not finished", async () => {
		const { service } = makeService({
			...baseOverrides(),
			reviewAttempt: {
				id: 8,
				attemptNumber: 1,
				subtestAttempts: [subtestAttemptOngoing],
			},
		});
		await expect(service.getAttemptReview({ attemptId: 8, subtestId: 11 }, caller)).rejects.toMatchObject({
			code: "BAD_REQUEST",
			message: "Subtest belum selesai atau tidak ditemukan.",
		});
	});

	test("always exposes discussions and essay correct answers for finished subtests", async () => {
		const essayRows = [
			{
				questionId: 22,
				questionContent: "Jelaskan!",
				questionContentJson: null,
				questionType: "essay" as const,
				essayCorrectAnswer: "Kunci esai",
				discussion: "Pembahasan esai",
				discussionJson: null,
				choiceId: null,
				choiceContent: null,
				choiceCode: null,
				isCorrectChoice: null,
				userSelectedChoiceId: null,
				userSelectedChoiceIds: null,
				userEssayAnswer: "Jawaban",
				userIsDoubtful: false,
			},
		];
		const free = makeService({
			...baseOverrides(),
			reviewAttempt: {
				id: 8,
				attemptNumber: 1,
				subtestAttempts: [subtestAttemptFinished],
			},
			subtestName: { name: "First" },
			subtestQuestionRows: [[...questionRows, ...essayRows]],
		});
		const result = await free.service.getAttemptReview({ attemptId: 8, subtestId: 10 }, caller);
		expect(result.questions[0]?.discussion).toEqual({
			type: "doc",
			content: [{ type: "paragraph", content: [{ type: "text", text: "Pembahasan" }] }],
		});
		expect(result.questions[1]?.discussion).toEqual({
			type: "doc",
			content: [{ type: "paragraph", content: [{ type: "text", text: "Pembahasan esai" }] }],
		});
		expect(result.questions[1]?.essayCorrectAnswer).toBe("Kunci esai");
		expect(result.subtest).toEqual({ name: "First" });
		expect(result.attemptNumber).toBe(1);
		expect(result.isRetake).toBe(false);
	});

	test("marks retake attempts in review response", async () => {
		const { service } = makeService({
			...baseOverrides(),
			reviewAttempt: {
				id: 9,
				attemptNumber: 2,
				tryout: { id: 1, title: "Tryout", category: "utbk" },
				subtestAttempts: [subtestAttemptFinished],
			},
			subtestName: { name: "First" },
			subtestQuestionRows: [questionRows],
		});

		const result = await service.getAttemptReview({ attemptId: 9, subtestId: 10 }, caller);

		expect(result.attemptNumber).toBe(2);
		expect(result.isRetake).toBe(true);
	});

	test("rejects a removed subtest after the attempt check", async () => {
		const { service } = makeService({
			...baseOverrides(),
			reviewAttempt: {
				id: 8,
				attemptNumber: 1,
				subtestAttempts: [subtestAttemptFinished],
			},
			subtestName: undefined,
		});
		await expect(service.getAttemptReview({ attemptId: 8, subtestId: 10 }, caller)).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "Subtest tidak ditemukan",
		});
	});
});

describe("tryout ranking", () => {
	test("rejects missing and draft tryouts", async () => {
		const missing = makeService({ ...baseOverrides(), tryoutById: undefined });
		await expect(missing.service.getRankings({ id: 99 }, caller)).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "Tryout tidak ditemukan",
		});

		const draft = makeService({
			...baseOverrides(),
			tryoutById: { ...tryout, status: "draft" },
		});
		await expect(draft.service.getRankings({ id: 1 }, caller)).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "Tryout tidak ditemukan",
		});
	});

	test("returns leaderboard items, composite cursors, and global myRank percentile for published and archived tryouts", async () => {
		const completedAt = new Date("2025-06-15T10:00:00.000Z");
		const rankingQueries: RankingListQuery[] = [];
		const { service } = makeService({
			...baseOverrides(),
			tryoutById: { ...tryout, status: "archived" },
			rankingQueries,
			rankingRows: [
				{
					id: 11,
					rank: 1,
					userId: "user-a",
					name: "Alice",
					targetUniversityName: "UI",
					targetStudyProgramName: "Ilmu Komputer",
					score: 850.5,
					completedAt,
				},
				{
					id: 12,
					rank: 2,
					userId: "user-1",
					name: "Budi",
					targetUniversityName: null,
					targetStudyProgramName: null,
					score: 700,
					completedAt: null,
				},
				{
					id: 13,
					rank: 3,
					userId: "user-c",
					name: "Citra",
					targetUniversityName: "ITB",
					targetStudyProgramName: "STEI",
					score: 600,
					completedAt,
				},
			],
			userRanking: {
				rank: 2,
				score: 700,
				totalParticipants: 4,
				countStrictlyHigher: 2,
			},
		});

		const result = await service.getRankings({ id: 1, limit: 2, search: "  budi  ", universityId: 5 }, caller);

		expect(rankingQueries).toEqual([
			{
				tryoutId: 1,
				limit: 2,
				backward: false,
				cursor: undefined,
				search: "budi",
				universityId: 5,
			},
		]);
		expect(result.items).toEqual([
			{
				rank: 1,
				userId: "user-a",
				name: "Alice",
				targetUniversityName: "UI",
				targetStudyProgramName: "Ilmu Komputer",
				score: 850.5,
			},
			{
				rank: 2,
				userId: "user-1",
				name: "Budi",
				targetUniversityName: null,
				targetStudyProgramName: null,
				score: 700,
			},
		]);
		expect(result.myRank).toEqual({
			rank: 2,
			score: 700,
			totalParticipants: 4,
			percentile: 75,
		});
		expect(result.pageInfo).toEqual({
			hasNextPage: true,
			hasPreviousPage: false,
			startCursor: createRankingCursor(850.5, completedAt, 11),
			endCursor: createRankingCursor(700, null, 12),
		});
	});

	test("withholds leaderboard items and returns null myRank when caller has no eligible official attempt", async () => {
		const rankingQueries: RankingListQuery[] = [];
		const { service } = makeService({
			...baseOverrides(),
			tryoutById: tryout,
			rankingQueries,
			rankingRows: [],
			userRanking: undefined,
		});

		const result = await service.getRankings({ id: 1, search: "   " }, caller);

		expect(rankingQueries).toEqual([]);
		expect(result.myRank).toBeNull();
		expect(result.items).toEqual([]);
	});
});

describe("tryout preview", () => {
	const basePreview: TryoutPreviewRow = {
		id: 1,
		title: "Tryout UTBK #1",
		description: "Simulasi lengkap",
		category: "utbk",
		passingGrade: 650,
		startsAt: null,
		endsAt: null,
		subtests: [
			{ id: 10, name: "Penalaran Umum", description: "Logika", duration: 30, order: 1, questionCount: 20 },
			{ id: 11, name: "Literasi", description: null, duration: 45, order: 2, questionCount: 0 },
		],
	};

	test("rejects a draft, archived, or missing tryout with NOT_FOUND", async () => {
		const { service } = makeService({ ...baseOverrides(), preview: undefined });
		await expect(service.getTryoutPreview({ id: 999 }, caller)).rejects.toMatchObject({
			code: "NOT_FOUND",
			message: "Tryout tidak ditemukan.",
		});
	});

	test("returns ordered subtests with questionCount and null attempt metadata before start", async () => {
		const { service } = makeService({
			...baseOverrides(),
			preview: basePreview,
			rawAttempt: undefined,
		});
		const result = await service.getTryoutPreview({ id: 1 }, caller);
		expect(result).toEqual({
			...basePreview,
			isOpen: true,
			attemptId: null,
			attemptNumber: null,
			attemptStatus: null,
		});
	});

	test("marks upcoming and expired published tryouts as closed", async () => {
		const now = Date.now();
		const { service: upcoming } = makeService({
			...baseOverrides(),
			preview: { ...basePreview, startsAt: new Date(now + 60_000), endsAt: null },
		});
		expect((await upcoming.getTryoutPreview({ id: 1 }, caller)).isOpen).toBe(false);

		const { service: expired } = makeService({
			...baseOverrides(),
			preview: { ...basePreview, startsAt: null, endsAt: new Date(now - 60_000) },
		});
		expect((await expired.getTryoutPreview({ id: 1 }, caller)).isOpen).toBe(false);

		const { service: openWindow } = makeService({
			...baseOverrides(),
			preview: {
				...basePreview,
				startsAt: new Date(now - 60_000),
				endsAt: new Date(now + 60_000),
			},
		});
		expect((await openWindow.getTryoutPreview({ id: 1 }, caller)).isOpen).toBe(true);
	});

	test("includes prior attempt metadata and hides revoked attempts", async () => {
		const existing = makeAttemptRow({ id: 42, attemptNumber: 2, status: "ongoing" });
		const { service } = makeService({
			...baseOverrides(),
			preview: basePreview,
			rawAttempt: existing,
		});
		const result = await service.getTryoutPreview({ id: 1 }, caller);
		expect(result).toMatchObject({
			id: 1,
			isOpen: true,
			attemptId: 42,
			attemptNumber: 2,
			attemptStatus: "ongoing",
		});

		const finished = makeAttemptRow({ id: 43, attemptNumber: 1, status: "finished" });
		const { service: finishedService } = makeService({
			...baseOverrides(),
			preview: basePreview,
			rawAttempt: finished,
		});
		expect(await finishedService.getTryoutPreview({ id: 1 }, caller)).toMatchObject({
			attemptId: 43,
			attemptNumber: 1,
			attemptStatus: "finished",
		});

		const revoked = makeAttemptRow({ id: 44, attemptNumber: 1, status: "finished", isRevoked: true });
		const { service: revokedService } = makeService({
			...baseOverrides(),
			preview: basePreview,
			rawAttempt: revoked,
		});
		expect(await revokedService.getTryoutPreview({ id: 1 }, caller)).toMatchObject({
			attemptId: null,
			attemptNumber: null,
			attemptStatus: null,
		});
	});
});
