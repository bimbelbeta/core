import type { DbClient } from "@bimbelbeta/db";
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
import { and, asc, count, desc, eq, gt, ilike, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import type { CreditRepository } from "@/features/credit/repository";
import type { RankingCursor } from "@/lib/pagination/cursor";
import { escapeLikePattern } from "@/lib/utils";
import type { ActiveSubtestQuestionRow, SubtestQuestionRow } from "./question-utils";
import type { ScoringRepository } from "./scoring.repository";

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
			.select({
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
			})
			.from(tryoutSubtestQuestion)
			.innerJoin(question, eq(question.id, tryoutSubtestQuestion.questionId))
			.leftJoin(questionChoice, eq(questionChoice.questionId, question.id))
			.leftJoin(
				tryoutUserAnswer,
				and(eq(tryoutUserAnswer.questionId, question.id), eq(tryoutUserAnswer.attemptId, attemptId)),
			)
			.where(eq(tryoutSubtestQuestion.subtestId, subtestId))
			.orderBy(tryoutSubtestQuestion.order);
	}

	async function getReviewSubtestQuestionsBySubtestIdAndAttemptId(
		subtestId: number,
		attemptId: number,
	): Promise<SubtestQuestionRow[]> {
		return client
			.select({
				questionId: question.id,
				questionContent: question.content,
				questionContentJson: question.contentJson,
				questionType: question.type,
				essayCorrectAnswer: question.essayCorrectAnswer,
				discussion: question.discussion,
				discussionJson: question.discussionJson,
				choiceId: questionChoice.id,
				choiceContent: questionChoice.content,
				choiceCode: questionChoice.code,
				isCorrectChoice: questionChoice.isCorrect,
				userSelectedChoiceId: tryoutUserAnswer.selectedChoiceId,
				userSelectedChoiceIds: tryoutUserAnswer.selectedChoiceIds,
				userEssayAnswer: tryoutUserAnswer.essayAnswer,
				userIsDoubtful: tryoutUserAnswer.isDoubtful,
			})
			.from(tryoutSubtestQuestion)
			.innerJoin(question, eq(question.id, tryoutSubtestQuestion.questionId))
			.leftJoin(questionChoice, eq(questionChoice.questionId, question.id))
			.leftJoin(
				tryoutUserAnswer,
				and(eq(tryoutUserAnswer.questionId, question.id), eq(tryoutUserAnswer.attemptId, attemptId)),
			)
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
