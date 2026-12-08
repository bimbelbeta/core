import type { DbClient } from "@bimbelbeta/db";
import { user } from "@bimbelbeta/db/schema/auth";
import { question, questionChoice } from "@bimbelbeta/db/schema/question";
import {
	tryout,
	tryoutAttempt,
	tryoutSubtest,
	tryoutSubtestAttempt,
	tryoutSubtestQuestion,
	tryoutUserAnswer,
} from "@bimbelbeta/db/schema/tryout";
import { studyProgram, university } from "@bimbelbeta/db/schema/university";
import { and, asc, desc, eq, getTableColumns, gt, ilike, inArray, lt, sql } from "drizzle-orm";
import { escapeLikePattern } from "@/lib/utils";
import type { AttemptRow, SubtestInsert, SubtestRow, TryoutInsert, TryoutRow } from "./repository";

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

export type ExportSubtestScoreRow = {
	tryoutAttemptId: number;
	subtestId: number;
	score: number | null;
	correctCount: number;
	questionCount: number;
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
	async function insertTryout(values: TryoutInsert): Promise<TryoutRow | undefined> {
		const [row] = await client.insert(tryout).values(values).returning();
		return row;
	}

	async function listForAdmin({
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

	async function countForAdmin(filters: AdminFilters): Promise<number> {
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

	async function listAttemptsWithUsers(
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

	async function listSubtestAttemptScores(tryoutAttemptIds: number[]): Promise<SubtestScorePair[]> {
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

	async function listExportAttempts(tryoutId: number, includeRetakes: boolean): Promise<ExportAttemptRow[]> {
		const eligibleForRank = sql`
			${tryoutAttempt.attemptNumber} = 1
			and ${tryoutAttempt.status} = 'finished'
			and ${tryoutAttempt.score} is not null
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

	async function listExportSubtestScores(tryoutAttemptIds: number[]): Promise<ExportSubtestScoreRow[]> {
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
					and not exists (
						select 1
						from ${questionChoice}
						where ${questionChoice.questionId} = ${question.id}
						and (
							(${questionChoice.isCorrect} and not (${questionChoice.id} = any(${tryoutUserAnswer.selectedChoiceIds})))
							or (not ${questionChoice.isCorrect} and ${questionChoice.id} = any(${tryoutUserAnswer.selectedChoiceIds}))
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

	async function findSubtestById(id: number): Promise<SubtestRow | undefined> {
		const [row] = await client.select().from(tryoutSubtest).where(eq(tryoutSubtest.id, id)).limit(1);
		return row;
	}

	async function maxSubtestOrder(tryoutId: number): Promise<number | null> {
		const [row] = await client
			.select({ maxOrder: sql<number | null>`max(${tryoutSubtest.order})` })
			.from(tryoutSubtest)
			.where(eq(tryoutSubtest.tryoutId, tryoutId));
		return row?.maxOrder ?? null;
	}

	async function insertSubtest(values: SubtestInsert): Promise<SubtestRow | undefined> {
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

	async function listRecentWithCounts(limit: number): Promise<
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

	async function findTryoutById(id: number): Promise<TryoutRow | undefined> {
		const [row] = await client.select().from(tryout).where(eq(tryout.id, id)).limit(1);
		return row;
	}

	async function findTryoutId(id: number): Promise<Pick<TryoutRow, "id"> | undefined> {
		const [row] = await client.select({ id: tryout.id }).from(tryout).where(eq(tryout.id, id)).limit(1);
		return row;
	}

	async function listSubtestsForTryout(tryoutId: number): Promise<(SubtestRow & { questionCount: number })[]> {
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
		listSubtestsForTryout,
		findTryoutId,
		findTryoutById,
		insertTryout,
		listForAdmin,
		countForAdmin,
		updateTryout,
		deleteTryout,
		listAttemptsWithUsers,
		listSubtestAttemptScores,
		listExportAttempts,
		listExportSubtestScores,
		findSubtestById,
		maxSubtestOrder,
		insertSubtest,
		updateSubtest,
		deleteSubtest,
		listRecentWithCounts,
	};
}

export type TryoutAdminRepository = ReturnType<typeof createTryoutAdminRepository>;
