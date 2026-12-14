import type { QuestionType } from "@bimbelbeta/contract/common/enums";
import { db, type DbClient } from "@bimbelbeta/db";
import { user } from "@bimbelbeta/db/schema/auth";
import { question, questionChoice } from "@bimbelbeta/db/schema/question";
import {
	tryout,
	tryoutAccessCode,
	tryoutAttempt,
	tryoutSubtest,
	tryoutSubtestAttempt,
	tryoutSubtestQuestion,
	tryoutUserAnswer,
} from "@bimbelbeta/db/schema/tryout";
import { studyProgram, university } from "@bimbelbeta/db/schema/university";
import {
	and,
	asc,
	count,
	desc,
	eq,
	getTableColumns,
	gt,
	ilike,
	inArray,
	isNotNull,
	isNull,
	lt,
	or,
	sql,
} from "drizzle-orm";
import { createCreditRepository, type CreditRepository } from "@/features/credit/repository";
import type { RankingCursor } from "@/lib/pagination/cursor";
import { escapeLikePattern } from "@/lib/utils";
import {
	type ActiveSubtestQuestionRow,
	calcTotalScore,
	getScoreFromMap,
	scoreComplexChoice,
	scoreEssay,
	scoreMultipleChoice,
	type SubtestMaxScoreInput,
	type SubtestQuestionRow,
	type TryoutScoreResult,
} from "./domain";

export type TryoutRow = typeof tryout.$inferSelect;

export type SubtestRow = typeof tryoutSubtest.$inferSelect;

export type AttemptRow = typeof tryoutAttempt.$inferSelect;

export type SubtestAttemptRow = typeof tryoutSubtestAttempt.$inferSelect;

export type AccessCodeRow = typeof tryoutAccessCode.$inferSelect;

export type TryoutSubtestQuestionRow = typeof tryoutSubtestQuestion.$inferSelect;

export type TryoutInsert = typeof tryout.$inferInsert;

export type SubtestInsert = typeof tryoutSubtest.$inferInsert;

export type AttemptInsert = typeof tryoutAttempt.$inferInsert;

export type SubtestAttemptInsert = typeof tryoutSubtestAttempt.$inferInsert;

export type AccessCodeInsert = typeof tryoutAccessCode.$inferInsert;

export type SubtestQuestionInsert = typeof tryoutSubtestQuestion.$inferInsert;

export type AttemptStatus = AttemptRow["status"];

export type TryoutWithSubtests = TryoutRow & { subtests: Array<SubtestRow & { questionCount?: number }> };

type PreviewSubtestRow = Pick<SubtestRow, "id" | "name" | "description" | "duration" | "order"> & {
	questionCount: number;
};

export type TryoutPreviewRow = Pick<
	TryoutRow,
	"id" | "title" | "description" | "category" | "passingGrade" | "startsAt" | "endsAt"
> & {
	subtests: PreviewSubtestRow[];
};

export type AttemptWithSubtestAttempts = AttemptRow & { subtestAttempts: SubtestAttemptRow[] };

export type SubmissionAttempt = AttemptRow & {
	tryout: TryoutWithSubtests | null;
	subtestAttempts: SubtestAttemptRow[];
};

export type SubtestStartAttempt = Pick<AttemptRow, "id" | "status" | "deadline" | "breakEndsAt" | "isRevoked"> & {
	subtestAttempts: SubtestAttemptRow[];
	tryout: (Pick<TryoutRow, "id"> & { category?: TryoutRow["category"]; subtests: SubtestRow[] }) | null;
};

export type ActiveSessionAttempt = Pick<AttemptRow, "id" | "breakEndsAt"> & {
	subtestAttempts: Array<Pick<SubtestAttemptRow, "subtestId" | "status" | "deadline">>;
};

export type MemberTryoutListItem = {
	id: number;
	title: string;
	passingGrade: number;
	startsAt: Date | null;
	endsAt: Date | null;
	attemptId: number | null;
	attemptNumber: number | null;
	category: TryoutRow["category"];
	attemptStatus: AttemptStatus | null;
};

export type FeaturedTryoutRow = Omit<MemberTryoutListItem, "attemptNumber"> & {
	startedAt: Date | null;
	completedAt: Date | null;
};

export type HistoryRow = {
	id: number;
	attemptNumber: number;
	score: number | null;
	status: AttemptStatus;
	startedAt: Date;
	completedAt: Date | null;
	tryout: { id: number; title: string; category: TryoutRow["category"] };
};

export type ResultRow = {
	id: number;
	attemptNumber: number;
	startedAt: Date;
	score: number | null;
	deadline: Date;
	completedAt: Date | null;
	status: AttemptStatus;
	usedCredit: boolean;
	usedAccessCode: boolean;
	tryout: {
		id: number;
		title: string;
		category: TryoutRow["category"];
		passingGrade: number;
		subtests: Array<Pick<SubtestRow, "id" | "name" | "duration">>;
	};
	subtestAttempts: Array<Pick<SubtestAttemptRow, "id" | "subtestId" | "status" | "completedAt" | "score">>;
};

export type ReviewAttemptRow = Pick<AttemptRow, "id" | "attemptNumber"> & {
	tryout?: { id: number; title: string; category: TryoutRow["category"] } | null;
	subtestAttempts: SubtestAttemptRow[];
};

export type ActiveAttemptRow = Pick<AttemptRow, "id" | "attemptNumber" | "breakEndsAt"> & {
	tryout:
		| (Pick<TryoutRow, "id" | "title" | "category" | "status"> & {
				subtests: Array<Pick<SubtestRow, "id" | "name" | "order">>;
		  })
		| null;
	subtestAttempts: Array<Pick<SubtestAttemptRow, "subtestId" | "status" | "deadline">>;
};

export type AnswerFields = {
	selectedChoiceId: number | null;
	selectedChoiceIds: number[] | null;
	essayAnswer: string | null;
};

export type UserFinishedAttemptSummary = Pick<AttemptRow, "id" | "attemptNumber" | "score" | "status" | "completedAt">;

export type RankingListQuery = {
	tryoutId: number;
	limit: number;
	backward: boolean;
	cursor?: RankingCursor;
	search?: string;
	universityId?: number;
};

export type RankingRow = {
	id: number;
	rank: number;
	userId: string;
	name: string;
	targetUniversityName: string | null;
	targetStudyProgramName: string | null;
	score: number;
	completedAt: Date | null;
};

export type UserRankingRow = {
	rank: number;
	score: number;
	totalParticipants: number;
	countStrictlyHigher: number;
};

export function officialRankEligibility() {
	return and(
		eq(tryoutAttempt.attemptNumber, 1),
		eq(tryoutAttempt.status, "finished"),
		isNotNull(tryoutAttempt.score),
		eq(tryoutAttempt.isRevoked, false),
	);
}

export type MemberListQuery = {
	userId: string;
	limit: number;
	backward: boolean;
	cursorStartsAt: { date: Date | null; id: number } | null;
	level?: "utbk" | "tka";
	category?: TryoutRow["category"];
};

function memberCursorFilter(cursor: { date: Date | null; id: number }, backward: boolean) {
	if (cursor.date === null) {
		return backward
			? and(isNull(tryout.startsAt), gt(tryout.id, cursor.id))
			: or(isNotNull(tryout.startsAt), and(isNull(tryout.startsAt), lt(tryout.id, cursor.id)));
	}
	return or(
		backward ? or(isNull(tryout.startsAt), gt(tryout.startsAt, cursor.date)) : lt(tryout.startsAt, cursor.date),
		and(eq(tryout.startsAt, cursor.date), backward ? gt(tryout.id, cursor.id) : lt(tryout.id, cursor.id)),
	);
}

const subtestQuestionWithAnswerColumns = {
	questionId: question.id,
	questionContent: question.content,
	questionContentJson: question.contentJson,
	questionType: question.type,
	choiceId: questionChoice.id,
	choiceContent: questionChoice.content,
	choiceCode: questionChoice.code,
	userSelectedChoiceId: tryoutUserAnswer.selectedChoiceId,
	userSelectedChoiceIds: tryoutUserAnswer.selectedChoiceIds,
	userEssayAnswer: tryoutUserAnswer.essayAnswer,
	userIsDoubtful: tryoutUserAnswer.isDoubtful,
};

function userAnswerForAttempt(attemptId: number) {
	return and(eq(tryoutUserAnswer.questionId, question.id), eq(tryoutUserAnswer.attemptId, attemptId));
}

export function createTryoutRepository(client: DbClient) {
	async function getPublishedTryoutWithSubtestsById(id: number): Promise<TryoutWithSubtests | undefined> {
		const row = await client.query.tryout.findFirst({
			where: { id: { eq: id }, status: { eq: "published" } },
			with: { subtests: { orderBy: (subtests, { asc }) => [asc(subtests.order)] } },
		});
		if (!row) return undefined;
		const subtestIds = row.subtests.map((subtest) => subtest.id);
		if (subtestIds.length === 0) return row;

		const countRows = await client
			.select({
				subtestId: tryoutSubtestQuestion.subtestId,
				questionCount: count(),
			})
			.from(tryoutSubtestQuestion)
			.where(inArray(tryoutSubtestQuestion.subtestId, subtestIds))
			.groupBy(tryoutSubtestQuestion.subtestId);

		const countBySubtest = new Map(countRows.map((entry) => [entry.subtestId, entry.questionCount]));
		return {
			...row,
			subtests: row.subtests.map((subtest) => ({
				...subtest,
				questionCount: countBySubtest.get(subtest.id) ?? 0,
			})),
		};
	}

	async function getPublishedTryoutPreviewById(id: number): Promise<TryoutPreviewRow | undefined> {
		const [tryoutRow] = await client
			.select({
				id: tryout.id,
				title: tryout.title,
				description: tryout.description,
				category: tryout.category,
				passingGrade: tryout.passingGrade,
				startsAt: tryout.startsAt,
				endsAt: tryout.endsAt,
			})
			.from(tryout)
			.where(and(eq(tryout.id, id), eq(tryout.status, "published")))
			.limit(1);

		if (!tryoutRow) return undefined;

		const subtests = await client
			.select({
				id: tryoutSubtest.id,
				name: tryoutSubtest.name,
				description: tryoutSubtest.description,
				duration: tryoutSubtest.duration,
				order: tryoutSubtest.order,
				questionCount: sql<number>`count(${tryoutSubtestQuestion.questionId})`.mapWith(Number),
			})
			.from(tryoutSubtest)
			.leftJoin(tryoutSubtestQuestion, eq(tryoutSubtestQuestion.subtestId, tryoutSubtest.id))
			.where(eq(tryoutSubtest.tryoutId, tryoutRow.id))
			.groupBy(tryoutSubtest.id)
			.orderBy(asc(tryoutSubtest.order));

		return { ...tryoutRow, subtests };
	}

	async function getTryoutsForMember({
		userId,
		limit,
		cursorStartsAt,
		backward,
		level,
		category,
	}: MemberListQuery): Promise<MemberTryoutListItem[]> {
		const latestAttempt = client
			.selectDistinctOn([tryoutAttempt.tryoutId], {
				id: tryoutAttempt.id,
				tryoutId: tryoutAttempt.tryoutId,
				attemptNumber: tryoutAttempt.attemptNumber,
				status: tryoutAttempt.status,
			})
			.from(tryoutAttempt)
			.where(eq(tryoutAttempt.userId, userId))
			.orderBy(tryoutAttempt.tryoutId, desc(tryoutAttempt.attemptNumber))
			.as("latest_attempt");

		return client
			.select({
				id: tryout.id,
				title: tryout.title,
				passingGrade: tryout.passingGrade,
				startsAt: tryout.startsAt,
				endsAt: tryout.endsAt,
				attemptId: latestAttempt.id,
				attemptNumber: latestAttempt.attemptNumber,
				category: tryout.category,
				attemptStatus: latestAttempt.status,
			})
			.from(tryout)
			.leftJoin(latestAttempt, eq(latestAttempt.tryoutId, tryout.id))
			.where(
				and(
					eq(tryout.status, "published"),
					category ? eq(tryout.category, category) : undefined,
					level === "utbk"
						? eq(tryout.category, "utbk")
						: level === "tka"
							? inArray(tryout.category, ["sd", "smp", "sma"])
							: undefined,
					cursorStartsAt ? memberCursorFilter(cursorStartsAt, backward) : undefined,
				),
			)
			.orderBy(backward ? asc(tryout.startsAt) : desc(tryout.startsAt), backward ? asc(tryout.id) : desc(tryout.id))
			.limit(limit + 1);
	}

	async function getActiveAttemptsByUserId(userId: string, now: Date): Promise<ActiveAttemptRow[]> {
		return client.query.tryoutAttempt.findMany({
			columns: { id: true, attemptNumber: true, breakEndsAt: true },
			where: { userId: { eq: userId }, status: { eq: "ongoing" }, isRevoked: { eq: false }, deadline: { gt: now } },
			orderBy: { startedAt: "desc" },
			with: {
				tryout: {
					columns: { id: true, title: true, category: true, status: true },
					with: {
						subtests: {
							orderBy: (subtests, { asc }) => [asc(subtests.order)],
							columns: { id: true, name: true, order: true },
						},
					},
				},
				subtestAttempts: {
					columns: { subtestId: true, status: true, deadline: true },
				},
			},
		});
	}

	async function getFeaturedTryoutByUserId(userId: string): Promise<FeaturedTryoutRow | undefined> {
		const [row] = await client
			.select({
				id: tryout.id,
				title: tryout.title,
				category: tryout.category,
				passingGrade: tryout.passingGrade,
				startsAt: tryout.startsAt,
				endsAt: tryout.endsAt,
				startedAt: tryoutAttempt.startedAt,
				completedAt: tryoutAttempt.completedAt,
				attemptId: tryoutAttempt.id,
				attemptStatus: tryoutAttempt.status,
			})
			.from(tryout)
			.leftJoin(tryoutAttempt, and(eq(tryoutAttempt.tryoutId, tryout.id), eq(tryoutAttempt.userId, userId)))
			.where(eq(tryout.status, "published"))
			.orderBy(desc(tryout.startsAt), desc(tryoutAttempt.attemptNumber))
			.limit(1);
		return row;
	}

	async function getAttemptHistoryByUserId(userId: string): Promise<HistoryRow[]> {
		const rows = await client.query.tryoutAttempt.findMany({
			columns: { id: true, attemptNumber: true, score: true, status: true, startedAt: true, completedAt: true },
			where: { userId: { eq: userId }, status: { eq: "finished" }, isRevoked: { eq: false } },
			orderBy: { startedAt: "desc" },
			with: { tryout: { columns: { id: true, title: true, category: true } } },
		});
		return rows.map((row) => ({ ...row, tryout: row.tryout! }));
	}

	async function getFinishedAttemptResultByIdAndUserId(
		attemptId: number,
		userId: string,
	): Promise<ResultRow | undefined> {
		const attempt = await client.query.tryoutAttempt.findFirst({
			columns: {
				id: true,
				attemptNumber: true,
				startedAt: true,
				score: true,
				deadline: true,
				completedAt: true,
				status: true,
				usedCredit: true,
				usedAccessCode: true,
			},
			where: { id: { eq: attemptId }, userId: { eq: userId }, status: { eq: "finished" }, isRevoked: { eq: false } },
			with: {
				tryout: {
					columns: { id: true, title: true, category: true, passingGrade: true },
					with: {
						subtests: {
							orderBy: (subtests, { asc }) => [asc(subtests.order)],
							columns: { id: true, name: true, duration: true },
						},
					},
				},
				subtestAttempts: {
					columns: { id: true, subtestId: true, status: true, completedAt: true, score: true },
				},
			},
		});
		if (!attempt?.tryout) return undefined;
		return { ...attempt, tryout: attempt.tryout };
	}

	async function getAttemptForReviewByIdAndUserId(
		attemptId: number,
		userId: string,
	): Promise<ReviewAttemptRow | undefined> {
		return client.query.tryoutAttempt.findFirst({
			columns: { id: true, attemptNumber: true },
			where: { id: { eq: attemptId }, userId: { eq: userId } },
			with: {
				subtestAttempts: true,
				tryout: { columns: { id: true, title: true, category: true } },
			},
		});
	}

	async function getSubtestNameById(subtestId: number): Promise<Pick<SubtestRow, "name"> | undefined> {
		const [row] = await client
			.select({ name: tryoutSubtest.name })
			.from(tryoutSubtest)
			.where(eq(tryoutSubtest.id, subtestId))
			.limit(1);
		return row;
	}

	async function getActiveSubtestQuestionsBySubtestIdAndAttemptId(
		subtestId: number,
		attemptId: number,
	): Promise<ActiveSubtestQuestionRow[]> {
		return client
			.select(subtestQuestionWithAnswerColumns)
			.from(tryoutSubtestQuestion)
			.innerJoin(question, eq(question.id, tryoutSubtestQuestion.questionId))
			.leftJoin(questionChoice, eq(questionChoice.questionId, question.id))
			.leftJoin(tryoutUserAnswer, userAnswerForAttempt(attemptId))
			.where(eq(tryoutSubtestQuestion.subtestId, subtestId))
			.orderBy(tryoutSubtestQuestion.order);
	}

	async function getReviewSubtestQuestionsBySubtestIdAndAttemptId(
		subtestId: number,
		attemptId: number,
	): Promise<SubtestQuestionRow[]> {
		return client
			.select({
				...subtestQuestionWithAnswerColumns,
				essayCorrectAnswer: question.essayCorrectAnswer,
				discussion: question.discussion,
				discussionJson: question.discussionJson,
				isCorrectChoice: questionChoice.isCorrect,
			})
			.from(tryoutSubtestQuestion)
			.innerJoin(question, eq(question.id, tryoutSubtestQuestion.questionId))
			.leftJoin(questionChoice, eq(questionChoice.questionId, question.id))
			.leftJoin(tryoutUserAnswer, userAnswerForAttempt(attemptId))
			.where(eq(tryoutSubtestQuestion.subtestId, subtestId))
			.orderBy(tryoutSubtestQuestion.order);
	}

	async function lockAttemptByIdForUpdate(id: number): Promise<AttemptRow | undefined> {
		const [row] = await client.select().from(tryoutAttempt).where(eq(tryoutAttempt.id, id)).for("update").limit(1);
		return row;
	}

	async function lockAttemptByTryoutIdAndUserIdForUpdate(
		tryoutId: number,
		userId: string,
	): Promise<AttemptRow | undefined> {
		const [row] = await client
			.select()
			.from(tryoutAttempt)
			.where(and(eq(tryoutAttempt.tryoutId, tryoutId), eq(tryoutAttempt.userId, userId)))
			.orderBy(desc(tryoutAttempt.attemptNumber))
			.for("update")
			.limit(1);
		return row;
	}

	async function getAttemptByTryoutIdAndUserId(tryoutId: number, userId: string): Promise<AttemptRow | undefined> {
		const [row] = await client
			.select()
			.from(tryoutAttempt)
			.where(and(eq(tryoutAttempt.tryoutId, tryoutId), eq(tryoutAttempt.userId, userId)))
			.orderBy(desc(tryoutAttempt.attemptNumber))
			.limit(1);
		return row;
	}

	async function getAttemptWithSubtestAttemptsByTryoutIdAndUserId(
		tryoutId: number,
		userId: string,
	): Promise<AttemptWithSubtestAttempts | undefined> {
		return client.query.tryoutAttempt.findFirst({
			where: { tryoutId: { eq: tryoutId }, userId: { eq: userId } },
			orderBy: { attemptNumber: "desc" },
			with: { subtestAttempts: true },
		});
	}

	async function getOngoingAttemptByTryoutIdAndUserId(
		tryoutId: number,
		userId: string,
	): Promise<ActiveSessionAttempt | undefined> {
		return client.query.tryoutAttempt.findFirst({
			columns: { id: true, breakEndsAt: true },
			where: {
				tryoutId: { eq: tryoutId },
				userId: { eq: userId },
				status: { eq: "ongoing" },
				isRevoked: { eq: false },
			},
			orderBy: { attemptNumber: "desc" },
			with: {
				subtestAttempts: {
					where: { status: { eq: "ongoing" } },
					columns: { subtestId: true, status: true, deadline: true },
				},
			},
		});
	}

	async function isQuestionInSubtest(subtestId: number, questionId: number): Promise<boolean> {
		const [row] = await client
			.select({ questionId: tryoutSubtestQuestion.questionId })
			.from(tryoutSubtestQuestion)
			.where(and(eq(tryoutSubtestQuestion.subtestId, subtestId), eq(tryoutSubtestQuestion.questionId, questionId)))
			.limit(1);
		return row !== undefined;
	}

	async function getAttemptForSubmissionByTryoutIdAndUserId(
		tryoutId: number,
		userId: string,
	): Promise<SubmissionAttempt | undefined> {
		return client.query.tryoutAttempt.findFirst({
			where: { tryoutId: { eq: tryoutId }, userId: { eq: userId } },
			orderBy: { attemptNumber: "desc" },
			with: {
				subtestAttempts: true,
				tryout: { with: { subtests: { orderBy: (subtests, { asc }) => [asc(subtests.order)] } } },
			},
		});
	}

	async function getAttemptForSubmissionById(id: number): Promise<SubmissionAttempt | undefined> {
		return client.query.tryoutAttempt.findFirst({
			where: { id: { eq: id } },
			with: {
				subtestAttempts: true,
				tryout: { with: { subtests: { orderBy: (subtests, { asc }) => [asc(subtests.order)] } } },
			},
		});
	}

	async function getFinishedAttemptsByTryoutIdAndUserId(
		tryoutId: number,
		userId: string,
	): Promise<UserFinishedAttemptSummary[]> {
		return client
			.select({
				id: tryoutAttempt.id,
				attemptNumber: tryoutAttempt.attemptNumber,
				score: tryoutAttempt.score,
				status: tryoutAttempt.status,
				completedAt: tryoutAttempt.completedAt,
			})
			.from(tryoutAttempt)
			.where(
				and(
					eq(tryoutAttempt.tryoutId, tryoutId),
					eq(tryoutAttempt.userId, userId),
					eq(tryoutAttempt.status, "finished"),
					eq(tryoutAttempt.isRevoked, false),
				),
			)
			.orderBy(asc(tryoutAttempt.attemptNumber));
	}

	async function getAttemptForSubtestStartByTryoutIdAndUserId(
		tryoutId: number,
		userId: string,
	): Promise<SubtestStartAttempt | undefined> {
		return client.query.tryoutAttempt.findFirst({
			columns: { id: true, status: true, deadline: true, breakEndsAt: true, isRevoked: true },
			where: { tryoutId: { eq: tryoutId }, userId: { eq: userId } },
			orderBy: { attemptNumber: "desc" },
			with: {
				subtestAttempts: true,
				tryout: {
					columns: { id: true, category: true },
					with: { subtests: { orderBy: (subtests, { asc }) => [asc(subtests.order)] } },
				},
			},
		});
	}

	async function createAttempt(values: AttemptInsert): Promise<AttemptRow | undefined> {
		const [row] = await client
			.insert(tryoutAttempt)
			.values(values)
			.onConflictDoNothing({ target: [tryoutAttempt.userId, tryoutAttempt.tryoutId, tryoutAttempt.attemptNumber] })
			.returning();
		return row;
	}

	async function createSubtestAttempt(values: SubtestAttemptInsert): Promise<SubtestAttemptRow | undefined> {
		const [row] = await client.insert(tryoutSubtestAttempt).values(values).returning();
		return row;
	}

	async function createSubtestAttempts(values: SubtestAttemptInsert[]): Promise<SubtestAttemptRow[]> {
		if (values.length === 0) return [];
		return client.insert(tryoutSubtestAttempt).values(values).returning();
	}

	async function updateAttemptBreakAndDeadline(
		attemptId: number,
		breakEndsAt: Date | null,
		deadline: Date,
	): Promise<void> {
		await client.update(tryoutAttempt).set({ breakEndsAt, deadline }).where(eq(tryoutAttempt.id, attemptId));
	}

	async function upsertAnswer(attemptId: number, questionId: number, fields: AnswerFields): Promise<void> {
		await client
			.insert(tryoutUserAnswer)
			.values({ attemptId, questionId, ...fields })
			.onConflictDoUpdate({
				target: [tryoutUserAnswer.attemptId, tryoutUserAnswer.questionId],
				set: fields,
			});
	}

	async function toggleAnswerDoubtful(attemptId: number, questionId: number): Promise<void> {
		await client
			.insert(tryoutUserAnswer)
			.values({ attemptId, questionId, isDoubtful: true })
			.onConflictDoUpdate({
				target: [tryoutUserAnswer.attemptId, tryoutUserAnswer.questionId],
				set: { isDoubtful: sql`NOT ${tryoutUserAnswer.isDoubtful}` },
			});
	}

	async function getExpiredOngoingAttemptIds(now: Date, limit: number): Promise<number[]> {
		const rows = await client
			.select({ id: tryoutAttempt.id })
			.from(tryoutAttempt)
			.where(and(eq(tryoutAttempt.status, "ongoing"), lt(tryoutAttempt.deadline, now)))
			.orderBy(asc(tryoutAttempt.deadline))
			.limit(limit);
		return rows.map((row) => row.id);
	}

	async function finishSubtestAttempt(id: number, options?: { completedAt?: Date; autoSubmitted?: boolean }) {
		await client
			.update(tryoutSubtestAttempt)
			.set({
				status: "finished",
				completedAt: options?.completedAt ?? new Date(),
				autoSubmitted: options?.autoSubmitted ?? false,
			})
			.where(eq(tryoutSubtestAttempt.id, id));
	}

	async function finishAttempt(id: number, options?: { completedAt?: Date; autoSubmitted?: boolean }) {
		const completedAt = options?.completedAt ?? new Date();
		await client
			.update(tryoutAttempt)
			.set({ completedAt, status: "finished", breakEndsAt: null })
			.where(and(eq(tryoutAttempt.id, id), eq(tryoutAttempt.status, "ongoing")));
		await client
			.update(tryoutSubtestAttempt)
			.set({ status: "finished", completedAt, autoSubmitted: options?.autoSubmitted ?? false })
			.where(and(eq(tryoutSubtestAttempt.tryoutAttemptId, id), eq(tryoutSubtestAttempt.status, "ongoing")));
	}

	async function getTryoutById(id: number): Promise<TryoutRow | undefined> {
		const [row] = await client.select().from(tryout).where(eq(tryout.id, id)).limit(1);
		return row;
	}

	async function getRankingsByTryoutId({
		tryoutId,
		limit,
		backward,
		cursor,
		search,
		universityId,
	}: RankingListQuery): Promise<RankingRow[]> {
		const ranked = client.$with("ranked").as(
			client
				.select({
					id: tryoutAttempt.id,
					userId: tryoutAttempt.userId,
					score: tryoutAttempt.score,
					completedAt: tryoutAttempt.completedAt,
					rank: sql<number>`dense_rank() over (order by ${tryoutAttempt.score} desc)::int`.as("rank"),
				})
				.from(tryoutAttempt)
				.where(and(eq(tryoutAttempt.tryoutId, tryoutId), officialRankEligibility())),
		);

		const cursorFilter = (() => {
			if (!cursor) return undefined;
			const cursorScore = sql`${cursor.score}::numeric`;
			if (backward) {
				return or(
					gt(ranked.score, cursorScore),
					and(
						eq(ranked.score, cursorScore),
						cursor.completedAt === null
							? or(isNotNull(ranked.completedAt), and(isNull(ranked.completedAt), lt(ranked.id, cursor.id)))
							: or(
									lt(ranked.completedAt, cursor.completedAt),
									and(eq(ranked.completedAt, cursor.completedAt), lt(ranked.id, cursor.id)),
								),
					),
				);
			}
			return or(
				lt(ranked.score, cursorScore),
				and(
					eq(ranked.score, cursorScore),
					cursor.completedAt === null
						? and(isNull(ranked.completedAt), gt(ranked.id, cursor.id))
						: or(
								gt(ranked.completedAt, cursor.completedAt),
								isNull(ranked.completedAt),
								and(eq(ranked.completedAt, cursor.completedAt), gt(ranked.id, cursor.id)),
							),
				),
			);
		})();

		const rows = await client
			.with(ranked)
			.select({
				id: ranked.id,
				rank: ranked.rank,
				userId: user.id,
				name: user.name,
				targetUniversityName: university.name,
				targetStudyProgramName: studyProgram.name,
				score: ranked.score,
				completedAt: ranked.completedAt,
			})
			.from(ranked)
			.innerJoin(user, eq(user.id, ranked.userId))
			.leftJoin(university, eq(university.id, user.targetUniversityId))
			.leftJoin(studyProgram, eq(studyProgram.id, user.targetStudyProgramId))
			.where(
				and(
					universityId !== undefined ? eq(user.targetUniversityId, universityId) : undefined,
					search ? ilike(user.name, `%${escapeLikePattern(search)}%`) : undefined,
					cursorFilter,
				),
			)
			.orderBy(
				backward ? asc(ranked.score) : desc(ranked.score),
				backward ? sql`${ranked.completedAt} desc nulls first` : sql`${ranked.completedAt} asc nulls last`,
				backward ? desc(ranked.id) : asc(ranked.id),
			)
			.limit(limit + 1);

		return rows.flatMap((row) => (row.score === null ? [] : [{ ...row, score: row.score }]));
	}

	async function getRankingByTryoutIdAndUserId(tryoutId: number, userId: string): Promise<UserRankingRow | undefined> {
		const ranked = client.$with("ranked").as(
			client
				.select({
					userId: tryoutAttempt.userId,
					score: tryoutAttempt.score,
					rank: sql<number>`dense_rank() over (order by ${tryoutAttempt.score} desc)::int`.as("rank"),
					totalParticipants: sql<number>`count(*) over ()::int`.as("total_participants"),
					countStrictlyHigher: sql<number>`(rank() over (order by ${tryoutAttempt.score} desc) - 1)::int`.as(
						"count_strictly_higher",
					),
				})
				.from(tryoutAttempt)
				.where(and(eq(tryoutAttempt.tryoutId, tryoutId), officialRankEligibility())),
		);

		const [row] = await client
			.with(ranked)
			.select({
				rank: ranked.rank,
				score: ranked.score,
				totalParticipants: ranked.totalParticipants,
				countStrictlyHigher: ranked.countStrictlyHigher,
			})
			.from(ranked)
			.where(eq(ranked.userId, userId))
			.limit(1);

		if (!row || row.score === null) return undefined;
		return { ...row, score: row.score };
	}

	return {
		getTryoutById,
		getPublishedTryoutWithSubtestsById,
		getPublishedTryoutPreviewById,
		getTryoutsForMember,
		getActiveAttemptsByUserId,
		getFeaturedTryoutByUserId,
		getAttemptHistoryByUserId,
		getFinishedAttemptResultByIdAndUserId,
		getFinishedAttemptsByTryoutIdAndUserId,
		getAttemptForReviewByIdAndUserId,
		getSubtestNameById,
		getActiveSubtestQuestionsBySubtestIdAndAttemptId,
		getReviewSubtestQuestionsBySubtestIdAndAttemptId,
		lockAttemptByIdForUpdate,
		lockAttemptByTryoutIdAndUserIdForUpdate,
		getAttemptByTryoutIdAndUserId,
		getAttemptWithSubtestAttemptsByTryoutIdAndUserId,
		getOngoingAttemptByTryoutIdAndUserId,
		isQuestionInSubtest,
		getAttemptForSubmissionByTryoutIdAndUserId,
		getAttemptForSubmissionById,
		getAttemptForSubtestStartByTryoutIdAndUserId,
		createAttempt,
		createSubtestAttempt,
		createSubtestAttempts,
		updateAttemptBreakAndDeadline,
		upsertAnswer,
		toggleAnswerDoubtful,
		getExpiredOngoingAttemptIds,
		finishSubtestAttempt,
		finishAttempt,
		getRankingsByTryoutId,
		getRankingByTryoutIdAndUserId,
	};
}

export type TryoutRepository = ReturnType<typeof createTryoutRepository>;

export type TryoutTransaction<Repository = TryoutRepository, Scoring = ScoringRepository> = {
	tryoutRepository: Repository;
	scoringRepository: Scoring;
	creditRepository: Pick<CreditRepository, "deductCreditForTryoutAttempt">;
};

export type TryoutChanges = Partial<TryoutInsert>;

export type SubtestChanges = Partial<SubtestInsert>;

export type TryoutStatus = TryoutRow["status"];

export type AdminAttemptItem = {
	attempt: AttemptRow;
	user: { id: string; name: string; email: string; image: string | null; createdAt: Date };
};

export type SubtestScorePair = {
	tryoutAttemptId: number;
	subtestId: number;
	score: number | null;
};

export type AttemptRankRow = {
	attemptId: number;
	rank: number;
};

export type ExportAttemptRow = Pick<
	AttemptRow,
	"id" | "attemptNumber" | "status" | "startedAt" | "completedAt" | "score"
> & {
	rank: number | null;
	userId: string;
	userName: string;
	userEmail: string;
	targetUniversityName: string | null;
	targetStudyProgramName: string | null;
};

export type AdminListQuery = {
	limit: number;
	backward: boolean;
	cursorId?: number;
	search?: string;
	category?: TryoutRow["category"];
	status?: TryoutStatus;
	newestFirst: boolean;
};

type AdminFilters = { search?: string; category?: TryoutRow["category"]; status?: TryoutStatus };

function adminFilters({ search, category, status }: AdminFilters) {
	return and(
		search ? ilike(tryout.title, `%${escapeLikePattern(search)}%`) : undefined,
		category ? eq(tryout.category, category) : undefined,
		status ? eq(tryout.status, status) : undefined,
	);
}

const subtestCountColumn =
	sql<number>`(select count(*) from ${tryoutSubtest} where ${tryoutSubtest.tryoutId} = ${tryout.id})`.mapWith(Number);

const attemptCountColumn =
	sql<number>`(select count(*) from ${tryoutAttempt} where ${tryoutAttempt.tryoutId} = ${tryout.id})`.mapWith(Number);

export function createTryoutAdminRepository(client: DbClient) {
	async function createTryout(values: TryoutInsert): Promise<TryoutRow | undefined> {
		const [row] = await client.insert(tryout).values(values).returning();
		return row;
	}

	async function getTryoutsForAdmin({
		limit,
		backward,
		cursorId,
		search,
		category,
		status,
		newestFirst,
	}: AdminListQuery): Promise<(TryoutRow & { subtestCount: number; attemptCount: number })[]> {
		const descending = newestFirst !== backward;
		return client
			.select({ ...getTableColumns(tryout), subtestCount: subtestCountColumn, attemptCount: attemptCountColumn })
			.from(tryout)
			.where(
				and(
					adminFilters({ search, category, status }),
					cursorId !== undefined ? (descending ? lt(tryout.id, cursorId) : gt(tryout.id, cursorId)) : undefined,
				),
			)
			.orderBy(descending ? desc(tryout.id) : asc(tryout.id))
			.limit(limit + 1);
	}

	async function countTryoutsForAdmin(filters: AdminFilters): Promise<number> {
		const [row] = await client
			.select({ count: sql<number>`count(*)::int` })
			.from(tryout)
			.where(adminFilters(filters));
		return row?.count ?? 0;
	}

	async function updateTryout(id: number, changes: TryoutChanges): Promise<TryoutRow | undefined> {
		const [row] = await client.update(tryout).set(changes).where(eq(tryout.id, id)).returning();
		return row;
	}

	async function deleteTryout(id: number): Promise<TryoutRow | undefined> {
		const [row] = await client.delete(tryout).where(eq(tryout.id, id)).returning();
		return row;
	}

	async function getAttemptsWithUsersByTryoutId(
		tryoutId: number,
		{ limit, backward, cursorId }: { limit: number; backward: boolean; cursorId?: number },
	): Promise<AdminAttemptItem[]> {
		return client
			.select({
				attempt: tryoutAttempt,
				user: {
					id: user.id,
					name: user.name,
					email: user.email,
					image: user.image,
					createdAt: user.createdAt,
				},
			})
			.from(tryoutAttempt)
			.innerJoin(user, eq(user.id, tryoutAttempt.userId))
			.where(
				and(
					eq(tryoutAttempt.tryoutId, tryoutId),
					cursorId !== undefined
						? backward
							? lt(tryoutAttempt.id, cursorId)
							: gt(tryoutAttempt.id, cursorId)
						: undefined,
				),
			)
			.orderBy(backward ? desc(tryoutAttempt.id) : asc(tryoutAttempt.id))
			.limit(limit + 1);
	}

	async function getSubtestAttemptScoresByAttemptIds(tryoutAttemptIds: number[]): Promise<SubtestScorePair[]> {
		return client
			.select({
				tryoutAttemptId: tryoutSubtestAttempt.tryoutAttemptId,
				subtestId: tryoutSubtestAttempt.subtestId,
				score: tryoutSubtestAttempt.score,
			})
			.from(tryoutSubtestAttempt)
			.where(inArray(tryoutSubtestAttempt.tryoutAttemptId, tryoutAttemptIds))
			.orderBy(asc(tryoutSubtestAttempt.subtestId));
	}

	async function getAttemptRanksByTryoutId(tryoutId: number, attemptIds: number[]): Promise<AttemptRankRow[]> {
		if (attemptIds.length === 0) return [];
		const ranked = client.$with("ranked").as(
			client
				.select({
					attemptId: tryoutAttempt.id,
					rank: sql<number>`dense_rank() over (order by ${tryoutAttempt.score} desc)::int`.as("rank"),
				})
				.from(tryoutAttempt)
				.where(and(eq(tryoutAttempt.tryoutId, tryoutId), officialRankEligibility())),
		);

		return client
			.with(ranked)
			.select({
				attemptId: ranked.attemptId,
				rank: ranked.rank,
			})
			.from(ranked)
			.where(inArray(ranked.attemptId, attemptIds));
	}

	async function getExportAttemptsByTryoutId(tryoutId: number, includeRetakes: boolean): Promise<ExportAttemptRow[]> {
		const eligibleForRank = sql`
			${tryoutAttempt.attemptNumber} = 1
			and ${tryoutAttempt.status} = 'finished'
			and ${tryoutAttempt.score} is not null
			and not ${tryoutAttempt.isRevoked}
		`;
		const rank = sql<number | null>`
			case when ${eligibleForRank} then dense_rank() over (
				order by case when ${eligibleForRank} then 0 else 1 end, ${tryoutAttempt.score} desc nulls last
			) end
		`.mapWith((value) => (value === null ? null : Number(value)));

		return client
			.select({
				id: tryoutAttempt.id,
				attemptNumber: tryoutAttempt.attemptNumber,
				rank,
				userId: user.id,
				userName: user.name,
				userEmail: user.email,
				targetUniversityName: university.name,
				targetStudyProgramName: studyProgram.name,
				status: tryoutAttempt.status,
				startedAt: tryoutAttempt.startedAt,
				completedAt: tryoutAttempt.completedAt,
				score: tryoutAttempt.score,
			})
			.from(tryoutAttempt)
			.innerJoin(user, eq(user.id, tryoutAttempt.userId))
			.leftJoin(university, eq(university.id, user.targetUniversityId))
			.leftJoin(studyProgram, eq(studyProgram.id, user.targetStudyProgramId))
			.where(and(eq(tryoutAttempt.tryoutId, tryoutId), includeRetakes ? undefined : eq(tryoutAttempt.attemptNumber, 1)))
			.orderBy(asc(tryoutAttempt.attemptNumber), asc(tryoutAttempt.id));
	}

	const { getExportSubtestScoresByAttemptIds } = createScoringRepository(client);

	async function getSubtestById(id: number): Promise<SubtestRow | undefined> {
		const [row] = await client.select().from(tryoutSubtest).where(eq(tryoutSubtest.id, id)).limit(1);
		return row;
	}

	async function getMaxSubtestOrderByTryoutId(tryoutId: number): Promise<number | null> {
		const [row] = await client
			.select({ maxOrder: sql<number | null>`max(${tryoutSubtest.order})` })
			.from(tryoutSubtest)
			.where(eq(tryoutSubtest.tryoutId, tryoutId));
		return row?.maxOrder ?? null;
	}

	async function createSubtest(values: SubtestInsert): Promise<SubtestRow | undefined> {
		const [row] = await client.insert(tryoutSubtest).values(values).returning();
		return row;
	}

	async function updateSubtest(id: number, changes: SubtestChanges): Promise<SubtestRow | undefined> {
		const [row] = await client.update(tryoutSubtest).set(changes).where(eq(tryoutSubtest.id, id)).returning();
		return row;
	}

	async function deleteSubtest(id: number): Promise<SubtestRow | undefined> {
		const [row] = await client.delete(tryoutSubtest).where(eq(tryoutSubtest.id, id)).returning();
		return row;
	}

	async function getRecentTryoutsWithCounts(limit: number): Promise<
		{
			id: number;
			title: string;
			status: TryoutStatus;
			category: TryoutRow["category"];
			updatedAt: Date | null;
			subtestCount: number;
			attemptCount: number;
		}[]
	> {
		return client
			.select({
				id: tryout.id,
				title: tryout.title,
				status: tryout.status,
				category: tryout.category,
				updatedAt: tryout.updatedAt,
				subtestCount: subtestCountColumn,
				attemptCount: attemptCountColumn,
			})
			.from(tryout)
			.orderBy(desc(tryout.updatedAt))
			.limit(limit);
	}

	async function getTryoutById(id: number): Promise<TryoutRow | undefined> {
		const [row] = await client.select().from(tryout).where(eq(tryout.id, id)).limit(1);
		return row;
	}

	async function getTryoutIdById(id: number): Promise<Pick<TryoutRow, "id"> | undefined> {
		const [row] = await client.select({ id: tryout.id }).from(tryout).where(eq(tryout.id, id)).limit(1);
		return row;
	}

	async function getSubtestsByTryoutId(tryoutId: number): Promise<(SubtestRow & { questionCount: number })[]> {
		const questionCount =
			sql<number>`(select count(*) from ${tryoutSubtestQuestion} where ${tryoutSubtestQuestion.subtestId} = ${tryoutSubtest.id})`.mapWith(
				Number,
			);
		return client
			.select({ ...getTableColumns(tryoutSubtest), questionCount })
			.from(tryoutSubtest)
			.where(eq(tryoutSubtest.tryoutId, tryoutId))
			.orderBy(tryoutSubtest.order);
	}

	return {
		getSubtestsByTryoutId,
		getTryoutIdById,
		getTryoutById,
		createTryout,
		getTryoutsForAdmin,
		countTryoutsForAdmin,
		updateTryout,
		deleteTryout,
		getAttemptsWithUsersByTryoutId,
		getSubtestAttemptScoresByAttemptIds,
		getAttemptRanksByTryoutId,
		getExportAttemptsByTryoutId,
		getExportSubtestScoresByAttemptIds,
		getSubtestById,
		getMaxSubtestOrderByTryoutId,
		createSubtest,
		updateSubtest,
		deleteSubtest,
		getRecentTryoutsWithCounts,
	};
}

export type TryoutAdminRepository = ReturnType<typeof createTryoutAdminRepository>;

const BATCH_UPDATE_CHUNK_SIZE = 500;

export type ScoringAnswerRow = {
	questionId: number;
	selectedChoiceId: number | null;
	selectedChoiceIds: number[] | null;
	essayAnswer: string | null;
	selectedChoiceCorrect: boolean | null;
};

export type SubtestScoringInput = SubtestMaxScoreInput & { tryoutId: number };

export type ExportSubtestScoreRow = {
	tryoutAttemptId: number;
	subtestId: number;
	score: number | null;
	correctCount: number;
	questionCount: number;
};

export type SubtestQuestionForScoring = {
	subtestId: number;
	questionId: number;
	type: QuestionType;
	essayCorrectAnswer: string | null;
};

export function createScoringRepository(client: DbClient) {
	async function getSubtestAttemptScoreInputsByAttemptId(
		attemptId: number,
	): Promise<Array<Pick<SubtestAttemptRow, "id" | "subtestId"> & { scoringMap: SubtestRow["scoringMap"] }>> {
		return client
			.select({
				id: tryoutSubtestAttempt.id,
				subtestId: tryoutSubtestAttempt.subtestId,
				scoringMap: tryoutSubtest.scoringMap,
			})
			.from(tryoutSubtestAttempt)
			.innerJoin(tryoutSubtest, eq(tryoutSubtest.id, tryoutSubtestAttempt.subtestId))
			.where(eq(tryoutSubtestAttempt.tryoutAttemptId, attemptId));
	}

	async function getSubtestScoringInputsByTryoutIds(tryoutIds: number[]): Promise<SubtestScoringInput[]> {
		const uniqueIds = Array.from(new Set(tryoutIds));
		if (uniqueIds.length === 0) return [];
		return client
			.select({
				tryoutId: tryoutSubtest.tryoutId,
				scoringMap: tryoutSubtest.scoringMap,
				questionCount: sql<number>`count(${tryoutSubtestQuestion.questionId})`.mapWith(Number),
			})
			.from(tryoutSubtest)
			.leftJoin(tryoutSubtestQuestion, eq(tryoutSubtestQuestion.subtestId, tryoutSubtest.id))
			.where(inArray(tryoutSubtest.tryoutId, uniqueIds))
			.groupBy(tryoutSubtest.id, tryoutSubtest.tryoutId, tryoutSubtest.scoringMap);
	}

	async function getAnswersWithSelectedChoiceByAttemptId(attemptId: number): Promise<ScoringAnswerRow[]> {
		return client
			.select({
				questionId: tryoutUserAnswer.questionId,
				selectedChoiceId: tryoutUserAnswer.selectedChoiceId,
				selectedChoiceIds: tryoutUserAnswer.selectedChoiceIds,
				essayAnswer: tryoutUserAnswer.essayAnswer,
				selectedChoiceCorrect: questionChoice.isCorrect,
			})
			.from(tryoutUserAnswer)
			.leftJoin(questionChoice, eq(questionChoice.id, tryoutUserAnswer.selectedChoiceId))
			.where(eq(tryoutUserAnswer.attemptId, attemptId));
	}

	async function getSubtestQuestionsForScoringBySubtestIds(subtestIds: number[]): Promise<SubtestQuestionForScoring[]> {
		if (subtestIds.length === 0) return [];
		return client
			.select({
				subtestId: tryoutSubtestQuestion.subtestId,
				questionId: tryoutSubtestQuestion.questionId,
				type: question.type,
				essayCorrectAnswer: question.essayCorrectAnswer,
			})
			.from(tryoutSubtestQuestion)
			.innerJoin(question, eq(question.id, tryoutSubtestQuestion.questionId))
			.where(inArray(tryoutSubtestQuestion.subtestId, subtestIds));
	}

	async function getChoiceCorrectnessByQuestionIds(
		questionIds: number[],
	): Promise<Array<{ questionId: number; id: number; isCorrect: boolean }>> {
		if (questionIds.length === 0) return [];
		return client
			.select({ questionId: questionChoice.questionId, id: questionChoice.id, isCorrect: questionChoice.isCorrect })
			.from(questionChoice)
			.where(inArray(questionChoice.questionId, questionIds));
	}

	async function updateAttemptScores(attemptId: number, scores: TryoutScoreResult): Promise<void> {
		if (scores.subtests.length > 0) {
			const caseExpr = sql.join(
				scores.subtests.map(
					(subtestScore) =>
						sql`WHEN ${tryoutSubtestAttempt.id} = ${subtestScore.subtestAttemptId} THEN ${subtestScore.score}::numeric`,
				),
				sql` `,
			);
			const ids = scores.subtests.map((subtestScore) => subtestScore.subtestAttemptId);
			await client
				.update(tryoutSubtestAttempt)
				.set({ score: sql`CASE ${caseExpr} END` })
				.where(inArray(tryoutSubtestAttempt.id, ids));
		}
		await client.update(tryoutAttempt).set({ score: scores.totalScore }).where(eq(tryoutAttempt.id, attemptId));
	}

	async function getExportSubtestScoresByAttemptIds(tryoutAttemptIds: number[]): Promise<ExportSubtestScoreRow[]> {
		if (tryoutAttemptIds.length === 0) return [];
		const isCorrect = sql<boolean>`
			case
				when ${question.type} = 'multiple_choice' then exists (
					select 1
					from ${questionChoice}
					where ${questionChoice.id} = ${tryoutUserAnswer.selectedChoiceId}
					and ${questionChoice.isCorrect}
				)
				when ${question.type} = 'multiple_choice_complex' then
					${tryoutUserAnswer.selectedChoiceIds} is not null
					and exists (
						select 1
						from ${questionChoice}
						where ${questionChoice.questionId} = ${question.id}
						and ${questionChoice.isCorrect}
					)
					and not exists (
						select 1
						from ${questionChoice}
						where ${questionChoice.questionId} = ${question.id}
						and (
							(${questionChoice.isCorrect} and not (${questionChoice.id} = any(${tryoutUserAnswer.selectedChoiceIds})))
							or (not ${questionChoice.isCorrect} and ${questionChoice.id} = any(${tryoutUserAnswer.selectedChoiceIds}))
						)
					)
					and not exists (
						select 1
						from unnest(${tryoutUserAnswer.selectedChoiceIds}) as selected_id
						where not exists (
							select 1
							from ${questionChoice}
							where ${questionChoice.questionId} = ${question.id}
							and ${questionChoice.id} = selected_id
						)
					)
				when ${question.type} = 'essay' then
					${tryoutUserAnswer.essayAnswer} is not null
					and ${question.essayCorrectAnswer} is not null
					and btrim(${tryoutUserAnswer.essayAnswer}) <> ''
					and btrim(${question.essayCorrectAnswer}) <> ''
					and lower(btrim(${tryoutUserAnswer.essayAnswer})) = lower(btrim(${question.essayCorrectAnswer}))
				else false
			end
		`;

		return client
			.select({
				tryoutAttemptId: tryoutSubtestAttempt.tryoutAttemptId,
				subtestId: tryoutSubtestAttempt.subtestId,
				score: tryoutSubtestAttempt.score,
				correctCount: sql<number>`count(*) filter (where ${isCorrect})`.mapWith(Number),
				questionCount: sql<number>`count(${question.id})`.mapWith(Number),
			})
			.from(tryoutSubtestAttempt)
			.innerJoin(tryoutSubtest, eq(tryoutSubtest.id, tryoutSubtestAttempt.subtestId))
			.leftJoin(tryoutSubtestQuestion, eq(tryoutSubtestQuestion.subtestId, tryoutSubtestAttempt.subtestId))
			.leftJoin(question, eq(question.id, tryoutSubtestQuestion.questionId))
			.leftJoin(
				tryoutUserAnswer,
				and(
					eq(tryoutUserAnswer.attemptId, tryoutSubtestAttempt.tryoutAttemptId),
					eq(tryoutUserAnswer.questionId, tryoutSubtestQuestion.questionId),
				),
			)
			.where(inArray(tryoutSubtestAttempt.tryoutAttemptId, tryoutAttemptIds))
			.groupBy(
				tryoutSubtestAttempt.tryoutAttemptId,
				tryoutSubtestAttempt.subtestId,
				tryoutSubtestAttempt.score,
				tryoutSubtest.order,
			)
			.orderBy(asc(tryoutSubtestAttempt.tryoutAttemptId), asc(tryoutSubtest.order));
	}

	async function getAffectedTryoutIdsByQuestionId(questionId: number): Promise<number[]> {
		const rows = await client
			.selectDistinct({ tryoutId: tryoutSubtest.tryoutId })
			.from(tryoutSubtestQuestion)
			.innerJoin(tryoutSubtest, eq(tryoutSubtest.id, tryoutSubtestQuestion.subtestId))
			.where(eq(tryoutSubtestQuestion.questionId, questionId));
		return rows.map((row) => row.tryoutId);
	}

	async function getAffectedTryoutIdsByChoiceId(choiceId: number): Promise<number[]> {
		const rows = await client
			.selectDistinct({ tryoutId: tryoutSubtest.tryoutId })
			.from(questionChoice)
			.innerJoin(tryoutSubtestQuestion, eq(tryoutSubtestQuestion.questionId, questionChoice.questionId))
			.innerJoin(tryoutSubtest, eq(tryoutSubtest.id, tryoutSubtestQuestion.subtestId))
			.where(eq(questionChoice.id, choiceId));
		return rows.map((row) => row.tryoutId);
	}

	async function getTryoutIdBySubtestId(subtestId: number): Promise<number | undefined> {
		const [row] = await client
			.select({ tryoutId: tryoutSubtest.tryoutId })
			.from(tryoutSubtest)
			.where(eq(tryoutSubtest.id, subtestId))
			.limit(1);
		return row?.tryoutId;
	}

	async function recalculateTryoutScores(tryoutIds: number[]): Promise<void> {
		const uniqueTryoutIds = Array.from(new Set(tryoutIds));
		if (uniqueTryoutIds.length === 0) return;

		const tryoutRows = await client
			.select({ id: tryout.id, category: tryout.category })
			.from(tryout)
			.where(inArray(tryout.id, uniqueTryoutIds));
		if (tryoutRows.length === 0) return;

		const tryoutCategoryById = new Map(tryoutRows.map((row) => [row.id, row.category]));

		const finishedAttempts = await client
			.select({ id: tryoutAttempt.id, tryoutId: tryoutAttempt.tryoutId })
			.from(tryoutAttempt)
			.where(and(inArray(tryoutAttempt.tryoutId, uniqueTryoutIds), eq(tryoutAttempt.status, "finished")));
		if (finishedAttempts.length === 0) return;

		const attemptIds = finishedAttempts.map((attempt) => attempt.id);
		const [subtests, subtestAttempts] = await Promise.all([
			client
				.select({
					id: tryoutSubtest.id,
					tryoutId: tryoutSubtest.tryoutId,
					scoringMap: tryoutSubtest.scoringMap,
				})
				.from(tryoutSubtest)
				.where(inArray(tryoutSubtest.tryoutId, uniqueTryoutIds)),
			client
				.select({
					id: tryoutSubtestAttempt.id,
					tryoutAttemptId: tryoutSubtestAttempt.tryoutAttemptId,
					subtestId: tryoutSubtestAttempt.subtestId,
				})
				.from(tryoutSubtestAttempt)
				.where(inArray(tryoutSubtestAttempt.tryoutAttemptId, attemptIds)),
		]);

		const subtestIds = subtests.map((subtest) => subtest.id);
		const allSubtestQuestions =
			subtestIds.length > 0
				? await client
						.select({
							subtestId: tryoutSubtestQuestion.subtestId,
							questionId: tryoutSubtestQuestion.questionId,
						})
						.from(tryoutSubtestQuestion)
						.where(inArray(tryoutSubtestQuestion.subtestId, subtestIds))
				: [];

		const questionsBySubtest = new Map<number, number[]>();
		for (const row of allSubtestQuestions) {
			const list = questionsBySubtest.get(row.subtestId);
			if (list) {
				list.push(row.questionId);
			} else {
				questionsBySubtest.set(row.subtestId, [row.questionId]);
			}
		}

		const allQuestionIds = Array.from(new Set(allSubtestQuestions.map((row) => row.questionId)));
		const [questions, userAnswers] =
			allQuestionIds.length > 0
				? await Promise.all([
						client
							.select({
								id: question.id,
								type: question.type,
								essayCorrectAnswer: question.essayCorrectAnswer,
							})
							.from(question)
							.where(inArray(question.id, allQuestionIds)),
						client
							.select({
								attemptId: tryoutUserAnswer.attemptId,
								questionId: tryoutUserAnswer.questionId,
								selectedChoiceIds: tryoutUserAnswer.selectedChoiceIds,
								essayAnswer: tryoutUserAnswer.essayAnswer,
								selectedChoiceCorrect: questionChoice.isCorrect,
							})
							.from(tryoutUserAnswer)
							.leftJoin(questionChoice, eq(questionChoice.id, tryoutUserAnswer.selectedChoiceId))
							.where(
								and(
									inArray(tryoutUserAnswer.attemptId, attemptIds),
									inArray(tryoutUserAnswer.questionId, allQuestionIds),
								),
							),
					])
				: [[], []];

		const questionMap = new Map(questions.map((row) => [row.id, row]));
		const complexQuestionIds = questions.filter((row) => row.type === "multiple_choice_complex").map((row) => row.id);
		const complexChoices =
			complexQuestionIds.length > 0
				? await client
						.select({
							questionId: questionChoice.questionId,
							id: questionChoice.id,
							isCorrect: questionChoice.isCorrect,
						})
						.from(questionChoice)
						.where(inArray(questionChoice.questionId, complexQuestionIds))
				: [];

		const choicesByQuestion = new Map<number, Array<{ id: number; isCorrect: boolean }>>();
		for (const choice of complexChoices) {
			const list = choicesByQuestion.get(choice.questionId);
			if (list) {
				list.push({ id: choice.id, isCorrect: choice.isCorrect });
			} else {
				choicesByQuestion.set(choice.questionId, [{ id: choice.id, isCorrect: choice.isCorrect }]);
			}
		}

		const answersByAttempt = new Map<number, Map<number, (typeof userAnswers)[number]>>();
		for (const answer of userAnswers) {
			let byQuestion = answersByAttempt.get(answer.attemptId);
			if (!byQuestion) {
				byQuestion = new Map();
				answersByAttempt.set(answer.attemptId, byQuestion);
			}
			byQuestion.set(answer.questionId, answer);
		}

		const subtestsByTryout = new Map<number, typeof subtests>();
		for (const subtest of subtests) {
			const list = subtestsByTryout.get(subtest.tryoutId);
			if (list) {
				list.push(subtest);
			} else {
				subtestsByTryout.set(subtest.tryoutId, [subtest]);
			}
		}

		const subtestAttemptsByAttempt = new Map<number, Map<number, number>>();
		for (const sa of subtestAttempts) {
			let bySubtest = subtestAttemptsByAttempt.get(sa.tryoutAttemptId);
			if (!bySubtest) {
				bySubtest = new Map();
				subtestAttemptsByAttempt.set(sa.tryoutAttemptId, bySubtest);
			}
			bySubtest.set(sa.subtestId, sa.id);
		}

		const subtestUpdates: Array<{ id: number; score: number }> = [];
		const attemptUpdates: Array<{ id: number; score: number }> = [];

		for (const attempt of finishedAttempts) {
			const category = tryoutCategoryById.get(attempt.tryoutId) ?? "utbk";
			const tryoutSubtests = subtestsByTryout.get(attempt.tryoutId) ?? [];
			const attemptSubtestMap = subtestAttemptsByAttempt.get(attempt.id);
			const attemptAnswers = answersByAttempt.get(attempt.id);
			const scoresForTotal: number[] = [];

			for (const subtest of tryoutSubtests) {
				const questionIds = questionsBySubtest.get(subtest.id) ?? [];
				const subtestAttemptId = attemptSubtestMap?.get(subtest.id);
				if (questionIds.length === 0) {
					if (subtestAttemptId !== undefined) {
						subtestUpdates.push({ id: subtestAttemptId, score: 0 });
					}
					continue;
				}
				if (subtestAttemptId === undefined) {
					scoresForTotal.push(0);
					continue;
				}

				let correctCount = 0;
				for (const questionId of questionIds) {
					const userAnswer = attemptAnswers?.get(questionId);
					const questionData = questionMap.get(questionId);
					if (!userAnswer || !questionData) continue;

					if (questionData.type === "multiple_choice") {
						if (scoreMultipleChoice(userAnswer.selectedChoiceCorrect)) correctCount++;
					} else if (questionData.type === "multiple_choice_complex") {
						const choices = choicesByQuestion.get(questionId) ?? [];
						if (scoreComplexChoice(userAnswer.selectedChoiceIds ?? [], choices)) correctCount++;
					} else if (questionData.type === "essay") {
						if (scoreEssay(userAnswer.essayAnswer, questionData.essayCorrectAnswer)) correctCount++;
					}
				}

				const score = getScoreFromMap(subtest.scoringMap, correctCount, questionIds.length, category);
				subtestUpdates.push({ id: subtestAttemptId, score });
				scoresForTotal.push(score);
			}

			attemptUpdates.push({ id: attempt.id, score: calcTotalScore(scoresForTotal, category) });
		}

		for (let i = 0; i < subtestUpdates.length; i += BATCH_UPDATE_CHUNK_SIZE) {
			const chunk = subtestUpdates.slice(i, i + BATCH_UPDATE_CHUNK_SIZE);
			const caseExpr = sql.join(
				chunk.map((item) => sql`WHEN ${tryoutSubtestAttempt.id} = ${item.id} THEN ${item.score}::numeric`),
				sql` `,
			);
			await client
				.update(tryoutSubtestAttempt)
				.set({ score: sql`CASE ${caseExpr} END` })
				.where(
					inArray(
						tryoutSubtestAttempt.id,
						chunk.map((item) => item.id),
					),
				);
		}

		for (let i = 0; i < attemptUpdates.length; i += BATCH_UPDATE_CHUNK_SIZE) {
			const chunk = attemptUpdates.slice(i, i + BATCH_UPDATE_CHUNK_SIZE);
			const caseExpr = sql.join(
				chunk.map((item) => sql`WHEN ${tryoutAttempt.id} = ${item.id} THEN ${item.score}::numeric`),
				sql` `,
			);
			await client
				.update(tryoutAttempt)
				.set({ score: sql`CASE ${caseExpr} END` })
				.where(
					inArray(
						tryoutAttempt.id,
						chunk.map((item) => item.id),
					),
				);
		}
	}

	return {
		getSubtestAttemptScoreInputsByAttemptId,
		getSubtestScoringInputsByTryoutIds,
		getAnswersWithSelectedChoiceByAttemptId,
		getSubtestQuestionsForScoringBySubtestIds,
		getChoiceCorrectnessByQuestionIds,
		updateAttemptScores,
		getExportSubtestScoresByAttemptIds,
		getAffectedTryoutIdsByQuestionId,
		getAffectedTryoutIdsByChoiceId,
		getTryoutIdBySubtestId,
		recalculateTryoutScores,
	};
}

export type ScoringRepository = ReturnType<typeof createScoringRepository>;

export type AccessCodeSummary = Pick<AccessCodeRow, "id" | "isActive" | "expiresAt" | "maxUses" | "usedCount">;

export type AccessCodeView = Pick<
	AccessCodeRow,
	"id" | "codePreview" | "label" | "isActive" | "expiresAt" | "maxUses" | "usedCount" | "createdAt" | "updatedAt"
>;

const accessCodeViewColumns = {
	id: tryoutAccessCode.id,
	codePreview: tryoutAccessCode.codePreview,
	label: tryoutAccessCode.label,
	isActive: tryoutAccessCode.isActive,
	expiresAt: tryoutAccessCode.expiresAt,
	maxUses: tryoutAccessCode.maxUses,
	usedCount: tryoutAccessCode.usedCount,
	createdAt: tryoutAccessCode.createdAt,
	updatedAt: tryoutAccessCode.updatedAt,
};

export function createAccessCodeRepository(client: DbClient) {
	async function getAccessCodeByTryoutIdAndCodeHash(
		tryoutId: number,
		codeHash: string,
	): Promise<AccessCodeSummary | undefined> {
		const [row] = await client
			.select({
				id: tryoutAccessCode.id,
				isActive: tryoutAccessCode.isActive,
				expiresAt: tryoutAccessCode.expiresAt,
				maxUses: tryoutAccessCode.maxUses,
				usedCount: tryoutAccessCode.usedCount,
			})
			.from(tryoutAccessCode)
			.where(and(eq(tryoutAccessCode.tryoutId, tryoutId), eq(tryoutAccessCode.codeHash, codeHash)))
			.limit(1);
		return row;
	}

	async function getAccessCodesByTryoutId(tryoutId: number): Promise<AccessCodeView[]> {
		return client
			.select(accessCodeViewColumns)
			.from(tryoutAccessCode)
			.where(eq(tryoutAccessCode.tryoutId, tryoutId))
			.orderBy(desc(tryoutAccessCode.createdAt));
	}

	async function createAccessCode(values: AccessCodeInsert): Promise<AccessCodeView | undefined> {
		const [row] = await client.insert(tryoutAccessCode).values(values).returning(accessCodeViewColumns);
		return row;
	}

	async function updateAccessCodeStatus(
		tryoutId: number,
		accessCodeId: number,
		isActive: boolean,
	): Promise<Pick<AccessCodeRow, "id" | "isActive"> | undefined> {
		const [row] = await client
			.update(tryoutAccessCode)
			.set({ isActive, updatedAt: new Date() })
			.where(and(eq(tryoutAccessCode.id, accessCodeId), eq(tryoutAccessCode.tryoutId, tryoutId)))
			.returning({ id: tryoutAccessCode.id, isActive: tryoutAccessCode.isActive });
		return row;
	}

	return {
		getAccessCodeByTryoutIdAndCodeHash,
		getAccessCodesByTryoutId,
		createAccessCode,
		updateAccessCodeStatus,
	};
}

export type AccessCodeRepository = ReturnType<typeof createAccessCodeRepository>;

export type AdminSubtestQuestion = {
	id: number;
	order: number | null;
	question: {
		id: number;
		type: QuestionType;
		content: string;
		contentJson: unknown;
	};
};

export function createSubtestQuestionRepository(client: DbClient) {
	async function getSubtestQuestionsBySubtestId(subtestId: number): Promise<AdminSubtestQuestion[]> {
		return client
			.select({
				id: tryoutSubtestQuestion.questionId,
				order: tryoutSubtestQuestion.order,
				question: {
					id: question.id,
					type: question.type,
					content: question.content,
					contentJson: question.contentJson,
				},
			})
			.from(tryoutSubtestQuestion)
			.innerJoin(question, eq(question.id, tryoutSubtestQuestion.questionId))
			.where(eq(tryoutSubtestQuestion.subtestId, subtestId))
			.orderBy(tryoutSubtestQuestion.order);
	}

	async function getSubtestQuestionBySubtestIdAndQuestionId(
		subtestId: number,
		questionId: number,
	): Promise<Pick<TryoutSubtestQuestionRow, "subtestId" | "questionId"> | undefined> {
		const [row] = await client
			.select({ subtestId: tryoutSubtestQuestion.subtestId, questionId: tryoutSubtestQuestion.questionId })
			.from(tryoutSubtestQuestion)
			.where(and(eq(tryoutSubtestQuestion.subtestId, subtestId), eq(tryoutSubtestQuestion.questionId, questionId)))
			.limit(1);
		return row;
	}

	async function getSubtestQuestionIdsBySubtestId(subtestId: number): Promise<Array<{ questionId: number }>> {
		return client
			.select({ questionId: tryoutSubtestQuestion.questionId })
			.from(tryoutSubtestQuestion)
			.where(eq(tryoutSubtestQuestion.subtestId, subtestId));
	}

	async function getMaxSubtestQuestionOrderBySubtestId(subtestId: number): Promise<number | null> {
		const [row] = await client
			.select({ maxOrder: sql<number | null>`max(${tryoutSubtestQuestion.order})` })
			.from(tryoutSubtestQuestion)
			.where(eq(tryoutSubtestQuestion.subtestId, subtestId));
		return row?.maxOrder ?? null;
	}

	async function createSubtestQuestions(values: SubtestQuestionInsert[]): Promise<void> {
		await client.insert(tryoutSubtestQuestion).values(values);
	}

	async function updateSubtestQuestionOrder(questionId: number, order: number): Promise<TryoutSubtestQuestionRow[]> {
		return client
			.update(tryoutSubtestQuestion)
			.set({ order })
			.where(eq(tryoutSubtestQuestion.questionId, questionId))
			.returning();
	}

	async function deleteSubtestQuestions(subtestId: number, questionIds: number[]): Promise<TryoutSubtestQuestionRow[]> {
		return client
			.delete(tryoutSubtestQuestion)
			.where(
				and(eq(tryoutSubtestQuestion.subtestId, subtestId), inArray(tryoutSubtestQuestion.questionId, questionIds)),
			)
			.returning();
	}

	return {
		getSubtestQuestionsBySubtestId,
		getSubtestQuestionBySubtestIdAndQuestionId,
		getSubtestQuestionIdsBySubtestId,
		getMaxSubtestQuestionOrderBySubtestId,
		createSubtestQuestions,
		updateSubtestQuestionOrder,
		deleteSubtestQuestions,
	};
}

export type SubtestQuestionRepository = ReturnType<typeof createSubtestQuestionRepository>;

export const runInTransaction = <T>(fn: (transaction: TryoutTransaction) => Promise<T>): Promise<T> =>
	db.transaction((tx) =>
		fn({
			tryoutRepository: createTryoutRepository(tx),
			scoringRepository: createScoringRepository(tx),
			creditRepository: createCreditRepository(tx),
		}),
	);

export type TryoutAdminTransaction<
	AdminRepository = Omit<TryoutAdminRepository, "getRecentTryoutsWithCounts">,
	SubtestQuestions = SubtestQuestionRepository,
> = {
	tryoutAdminRepository: AdminRepository;
	subtestQuestionRepository: SubtestQuestions;
	scoringRepository: Pick<ScoringRepository, "getTryoutIdBySubtestId" | "recalculateTryoutScores">;
};

export const runAdminTransaction = <T>(fn: (transaction: TryoutAdminTransaction) => Promise<T>): Promise<T> =>
	db.transaction((tx) =>
		fn({
			tryoutAdminRepository: createTryoutAdminRepository(tx),
			subtestQuestionRepository: createSubtestQuestionRepository(tx),
			scoringRepository: createScoringRepository(tx),
		}),
	);
