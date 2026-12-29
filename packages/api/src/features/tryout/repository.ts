import type { LiveAttemptStatus, TryoutLevel } from "@bimbelbeta/contract/common/enums";
import { db } from "@bimbelbeta/db";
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
import {
	and,
	asc,
	desc,
	eq,
	getTableColumns,
	gt,
	ilike,
	inArray,
	isNotNull,
	isNull,
	lt,
	max,
	not,
	notExists,
	or,
	sql,
} from "drizzle-orm";
import type { SQL, WithSubquery } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { createCreditRepository } from "@/features/credit/repository";
import type { CreditRepository } from "@/features/credit/repository";
import type { RankingCursor } from "@/lib/pagination/cursor";
import { reorderRows } from "@/lib/reorder";
import { escapeLikePattern } from "@/lib/utils";
import type {
	ActiveSubtestQuestionRow,
	ExportSubtestScoreData,
	RecalculationScoringData,
	SubtestQuestionRow,
	TryoutScoreResult,
} from "./domain";

type TryoutRow = typeof tryout.$inferSelect;
type SubtestRow = typeof tryoutSubtest.$inferSelect;
type AttemptRow = typeof tryoutAttempt.$inferSelect;
type SubtestAttemptRow = typeof tryoutSubtestAttempt.$inferSelect;
type AccessCodeRow = typeof tryoutAccessCode.$inferSelect;
type TryoutInsert = typeof tryout.$inferInsert;
type SubtestInsert = typeof tryoutSubtest.$inferInsert;
type AttemptInsert = typeof tryoutAttempt.$inferInsert;
export type SubtestAttemptInsert = typeof tryoutSubtestAttempt.$inferInsert;
type AccessCodeInsert = typeof tryoutAccessCode.$inferInsert;
type SubtestQuestionInsert = typeof tryoutSubtestQuestion.$inferInsert;
type TryoutWithSubtests = TryoutRow & { subtests: SubtestRow[] };

export type TryoutWithSubtestCounts = TryoutRow & { subtests: (SubtestRow & { questionCount: number })[] };

export type SubmissionAttempt = AttemptRow & {
	tryout: TryoutWithSubtests | null;
	subtestAttempts: SubtestAttemptRow[];
};

export type ActiveAnswerTarget = {
	tryoutId: number;
	attemptId?: number;
	userId: string;
	questionId: number;
	now: Date;
};

export type ActiveAnswerWrite = { kind: "answer"; fields: AnswerFields } | { kind: "toggleDoubtful" };

export type ActiveAnswerScope = {
	attemptId: number;
	hasBreak: boolean;
	breakActive: boolean;
	subtestId: number | null;
	deadlinePassed: boolean | null;
	questionInSubtest: boolean | null;
};

export type TimelineWrites = {
	finishedSubtests: { id: number; completedAt: Date; autoSubmitted: boolean }[];
	insertedSubtests: Omit<SubtestAttemptInsert, "tryoutAttemptId">[];
	breakAndDeadline: { breakEndsAt: Date | null; deadline: Date } | null;
	finishedAttempt: { completedAt: Date; autoSubmitted: boolean } | null;
};

export type AnswerFields = {
	selectedChoiceId: number | null;
	selectedChoiceIds: number[] | null;
	essayAnswer: string | null;
};

type RankingListQuery = {
	tryoutId: number;
	userId: string;
	limit: number;
	backward: boolean;
	cursor?: RankingCursor;
	search?: string;
	universityId?: number;
};

function tryoutLevelFilter(level: TryoutLevel) {
	return level === "utbk" ? eq(tryout.category, "utbk") : inArray(tryout.category, ["sd", "smp", "sma"]);
}

function trimWhitespaceSql(expr: SQL) {
	return sql`regexp_replace(${expr}, '^[[:space:]]+|[[:space:]]+$', '', 'g')`;
}

function isAnswerCorrectSql() {
	const normalizedUserEssay = trimWhitespaceSql(sql`coalesce(${tryoutUserAnswer.essayAnswer}, '')`);
	const normalizedCorrectEssay = trimWhitespaceSql(sql`coalesce(${question.essayCorrectAnswer}, '')`);
	const selectedChoiceIds = sql`coalesce(${tryoutUserAnswer.selectedChoiceIds}, array[]::int[])`;
	return sql<boolean>`(
		${tryoutUserAnswer.attemptId} is not null and case ${question.type}
			when 'multiple_choice' then coalesce(${questionChoice.isCorrect}, false)
			when 'multiple_choice_complex' then (
				exists (
					select 1 from ${questionChoice} as correct_choice
					where correct_choice.question_id = ${question.id}
						and correct_choice.is_correct = true
				)
				and not exists (
					select 1 from ${questionChoice} as correct_choice
					where correct_choice.question_id = ${question.id}
						and correct_choice.is_correct = true
						and not (correct_choice.id = any(${selectedChoiceIds}))
				)
				and not exists (
					select 1 from unnest(${selectedChoiceIds}) as selected_choice(id)
					where not exists (
						select 1 from ${questionChoice} as correct_choice
						where correct_choice.question_id = ${question.id}
							and correct_choice.is_correct = true
							and correct_choice.id = selected_choice.id
					)
				)
			)
			else (${normalizedUserEssay} <> '' and lower(${normalizedUserEssay}) = lower(${normalizedCorrectEssay}))
		end
	)`;
}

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
	level?: TryoutLevel;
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

const reviewQuestionColumns = {
	essayCorrectAnswer: question.essayCorrectAnswer,
	discussion: question.discussion,
	discussionJson: question.discussionJson,
	isCorrectChoice: questionChoice.isCorrect,
};

function timestampParam(date: Date) {
	return sql`${sql.param(date, tryoutAttempt.deadline)}::timestamp`;
}

function userAnswerForAttempt(attemptId: number) {
	return and(eq(tryoutUserAnswer.questionId, question.id), eq(tryoutUserAnswer.attemptId, attemptId));
}

type TryoutChanges = Partial<TryoutInsert>;
type SubtestChanges = Partial<SubtestInsert>;
export type TryoutStatus = TryoutRow["status"];

type AdminFilters = { search?: string; category?: TryoutRow["category"]; status?: TryoutStatus };

type AdminListQuery = AdminFilters & {
	limit: number;
	backward: boolean;
	cursorId?: number;
	newestFirst: boolean;
};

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

const BATCH_UPDATE_CHUNK_SIZE = 500;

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

/** TL;DR: a "random" subtest is sorted by a hash of attempt and question, so an attempt keeps its order on reload and review. */
function attemptQuestionOrder(attemptId: number) {
	return [
		sql`case when ${tryoutSubtest.questionOrder} = 'random' then md5(concat(${attemptId}::int, ':', ${tryoutSubtestQuestion.questionId})) end`,
		asc(tryoutSubtestQuestion.order),
		asc(tryoutSubtestQuestion.questionId),
		asc(questionChoice.code),
	];
}

export function createTryoutRepository(client: DbClient) {
	async function getTryoutWithSubtestsById(id: number): Promise<TryoutWithSubtestCounts | undefined> {
		return client.query.tryout.findFirst({
			where: { id: { eq: id } },
			with: {
				subtests: {
					orderBy: (subtests, { asc }) => [asc(subtests.order)],
					extras: {
						questionCount: (subtests) =>
							sql<number>`(select count(*)::int from ${tryoutSubtestQuestion} where ${tryoutSubtestQuestion.subtestId} = ${subtests.id})`,
					},
				},
			},
		});
	}

	async function getTryoutWithQuestionsById(id: number) {
		return client.query.tryout.findFirst({
			columns: { id: true },
			where: { id: { eq: id } },
			with: {
				subtests: {
					columns: { id: true, name: true },
					orderBy: (subtests, { asc }) => [asc(subtests.order)],
					with: {
						questions: {
							columns: {},
							orderBy: (links, { asc }) => [asc(links.order), asc(links.questionId)],
							with: {
								question: {
									columns: { id: true, content: true, contentJson: true, discussion: true, discussionJson: true },
									with: { choices: { columns: { content: true } } },
								},
							},
						},
					},
				},
			},
		});
	}

	async function getTryoutPreviewById(id: number) {
		const [[tryoutRow], subtests] = await Promise.all([
			client
				.select({
					id: tryout.id,
					title: tryout.title,
					description: tryout.description,
					category: tryout.category,
					passingGrade: tryout.passingGrade,
					status: tryout.status,
					startsAt: tryout.startsAt,
					endsAt: tryout.endsAt,
				})
				.from(tryout)
				.where(eq(tryout.id, id))
				.limit(1),
			client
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
				.where(eq(tryoutSubtest.tryoutId, id))
				.groupBy(tryoutSubtest.id)
				.orderBy(asc(tryoutSubtest.order)),
		]);

		if (!tryoutRow) return undefined;

		return { ...tryoutRow, subtests };
	}

	/** Published tryouts, plus unpublished ones the member already attempted, so their exam, result, and rank stay reachable. */
	async function getTryoutsForMember({ userId, limit, cursorStartsAt, backward, level, category }: MemberListQuery) {
		const latestAttempt = client
			.selectDistinctOn([tryoutAttempt.tryoutId], {
				id: tryoutAttempt.id,
				tryoutId: tryoutAttempt.tryoutId,
				attemptNumber: tryoutAttempt.attemptNumber,
				status: tryoutAttempt.status,
			})
			.from(tryoutAttempt)
			.where(and(eq(tryoutAttempt.userId, userId), eq(tryoutAttempt.isRevoked, false)))
			.orderBy(tryoutAttempt.tryoutId, desc(tryoutAttempt.attemptNumber))
			.as("latest_attempt");

		return client
			.select({
				id: tryout.id,
				title: tryout.title,
				passingGrade: tryout.passingGrade,
				status: tryout.status,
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
					or(eq(tryout.status, "published"), isNotNull(latestAttempt.id)),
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

	async function getActiveAttemptsByUserId(userId: string, now: Date) {
		return client.query.tryoutAttempt.findMany({
			columns: { id: true, attemptNumber: true, breakEndsAt: true },
			where: { userId: { eq: userId }, status: { eq: "ongoing" }, isRevoked: { eq: false }, deadline: { gt: now } },
			orderBy: { startedAt: "desc" },
			with: {
				tryout: {
					columns: { id: true, title: true, category: true },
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

	async function getAttemptHistoryByUserId(userId: string) {
		const rows = await client.query.tryoutAttempt.findMany({
			columns: { id: true, attemptNumber: true, score: true, status: true, startedAt: true, completedAt: true },
			where: { userId: { eq: userId }, status: { eq: "finished" }, isRevoked: { eq: false } },
			orderBy: { startedAt: "desc" },
			with: { tryout: { columns: { id: true, title: true, category: true } } },
		});
		return rows.flatMap((row) => (row.tryout ? [{ ...row, tryout: row.tryout }] : []));
	}

	async function getFinishedAttemptResultByIdAndUserId(attemptId: number, userId: string) {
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
					columns: {
						id: true,
						title: true,
						category: true,
						passingGrade: true,
						status: true,
						startsAt: true,
						endsAt: true,
					},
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

	async function getAttemptForReviewByIdAndUserId(attemptId: number, userId: string) {
		return client.query.tryoutAttempt.findFirst({
			columns: { id: true, attemptNumber: true },
			where: { id: { eq: attemptId }, userId: { eq: userId }, isRevoked: { eq: false } },
			with: {
				subtestAttempts: true,
				tryout: { columns: { id: true, title: true, category: true, status: true, startsAt: true, endsAt: true } },
			},
		});
	}

	async function getAttemptWithUserByIdAndTryoutId(attemptId: number, tryoutId: number) {
		const attempt = await client.query.tryoutAttempt.findFirst({
			columns: { id: true, attemptNumber: true },
			where: { id: { eq: attemptId }, tryoutId: { eq: tryoutId } },
			with: {
				user: { columns: { name: true, email: true } },
				subtestAttempts: { columns: { subtestId: true, status: true } },
				tryout: {
					columns: {},
					with: {
						subtests: {
							orderBy: (subtests, { asc }) => [asc(subtests.order)],
							columns: { id: true, name: true },
						},
					},
				},
			},
		});
		if (!attempt?.user || !attempt.tryout) return undefined;
		return { ...attempt, user: attempt.user, subtests: attempt.tryout.subtests };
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
			.innerJoin(tryoutSubtest, eq(tryoutSubtest.id, tryoutSubtestQuestion.subtestId))
			.innerJoin(question, eq(question.id, tryoutSubtestQuestion.questionId))
			.leftJoin(questionChoice, eq(questionChoice.questionId, question.id))
			.leftJoin(tryoutUserAnswer, userAnswerForAttempt(attemptId))
			.where(eq(tryoutSubtestQuestion.subtestId, subtestId))
			.orderBy(...attemptQuestionOrder(attemptId));
	}

	async function getReviewSubtestQuestionsBySubtestIdAndAttemptId(
		subtestId: number,
		attemptId: number,
	): Promise<SubtestQuestionRow[]> {
		return client
			.select({
				...subtestQuestionWithAnswerColumns,
				...reviewQuestionColumns,
			})
			.from(tryoutSubtestQuestion)
			.innerJoin(tryoutSubtest, eq(tryoutSubtest.id, tryoutSubtestQuestion.subtestId))
			.innerJoin(question, eq(question.id, tryoutSubtestQuestion.questionId))
			.leftJoin(questionChoice, eq(questionChoice.questionId, question.id))
			.leftJoin(tryoutUserAnswer, userAnswerForAttempt(attemptId))
			.where(eq(tryoutSubtestQuestion.subtestId, subtestId))
			.orderBy(...attemptQuestionOrder(attemptId));
	}

	async function getReviewQuestionsByAttemptAnswers(
		answers: { attemptId: number; questionId: number }[],
	): Promise<SubtestQuestionRow[]> {
		if (answers.length === 0) return [];
		return client
			.select({
				...subtestQuestionWithAnswerColumns,
				...reviewQuestionColumns,
			})
			.from(question)
			.leftJoin(questionChoice, eq(questionChoice.questionId, question.id))
			.leftJoin(
				tryoutUserAnswer,
				and(
					eq(tryoutUserAnswer.questionId, question.id),
					or(
						...answers.map((answer) =>
							and(eq(tryoutUserAnswer.questionId, answer.questionId), eq(tryoutUserAnswer.attemptId, answer.attemptId)),
						),
					),
				),
			)
			.where(
				inArray(
					question.id,
					answers.map((answer) => answer.questionId),
				),
			)
			.orderBy(asc(questionChoice.code));
	}

	async function getRecentSubtestAccuraciesByUserIdAndLevel(userId: string, level: TryoutLevel, attemptLimit: number) {
		const recentAttempts = client.$with("recent_attempts").as(
			client
				.select({
					attemptId: sql<number>`${tryoutAttempt.id}`.as("attempt_id"),
					category: tryout.category,
				})
				.from(tryoutAttempt)
				.innerJoin(tryout, eq(tryout.id, tryoutAttempt.tryoutId))
				.where(
					and(
						eq(tryoutAttempt.userId, userId),
						eq(tryoutAttempt.status, "finished"),
						eq(tryoutAttempt.isRevoked, false),
						eq(tryoutAttempt.attemptNumber, 1),
						tryoutLevelFilter(level),
					),
				)
				.orderBy(desc(tryoutAttempt.startedAt), desc(tryoutAttempt.id))
				.limit(attemptLimit),
		);

		const attemptCount = client.$with("attempt_count").as(
			client
				.select({
					tryoutCount: sql<number>`count(*)::int`.as("tryout_count"),
				})
				.from(recentAttempts),
		);

		const subtestStats = client.$with("subtest_stats").as(
			client
				.select({
					attemptId: sql<number>`${tryoutSubtestAttempt.tryoutAttemptId}`.as("attempt_id"),
					subtestOrder: sql<number>`${tryoutSubtest.order}`.as("subtest_order"),
					name: tryoutSubtest.name,
					category: recentAttempts.category,
					questionCount: sql<number>`count(${tryoutSubtestQuestion.questionId})::int`.as("question_count"),
					correctCount:
						sql<number>`count(*) filter (where ${tryoutSubtestQuestion.questionId} is not null and ${isAnswerCorrectSql()})::int`.as(
							"correct_count",
						),
				})
				.from(recentAttempts)
				.innerJoin(tryoutSubtestAttempt, eq(tryoutSubtestAttempt.tryoutAttemptId, recentAttempts.attemptId))
				.innerJoin(tryoutSubtest, eq(tryoutSubtest.id, tryoutSubtestAttempt.subtestId))
				.leftJoin(tryoutSubtestQuestion, eq(tryoutSubtestQuestion.subtestId, tryoutSubtestAttempt.subtestId))
				.leftJoin(question, eq(question.id, tryoutSubtestQuestion.questionId))
				.leftJoin(
					tryoutUserAnswer,
					and(
						eq(tryoutUserAnswer.attemptId, recentAttempts.attemptId),
						eq(tryoutUserAnswer.questionId, tryoutSubtestQuestion.questionId),
					),
				)
				.leftJoin(questionChoice, eq(questionChoice.id, tryoutUserAnswer.selectedChoiceId))
				.groupBy(
					tryoutSubtestAttempt.tryoutAttemptId,
					tryoutSubtestAttempt.subtestId,
					tryoutSubtest.order,
					tryoutSubtest.name,
					recentAttempts.category,
				),
		);

		const rows = await client
			.with(recentAttempts, attemptCount, subtestStats)
			.select({
				tryoutCount: attemptCount.tryoutCount,
				subtest: {
					name: subtestStats.name,
					category: subtestStats.category,
					correctCount: subtestStats.correctCount,
					questionCount: subtestStats.questionCount,
				},
			})
			.from(attemptCount)
			.leftJoin(subtestStats, sql`true`)
			.orderBy(asc(subtestStats.attemptId), asc(subtestStats.subtestOrder));

		return {
			tryoutCount: rows[0]?.tryoutCount ?? 0,
			subtests: rows.flatMap(({ subtest }) => {
				if (
					!subtest ||
					subtest.name === null ||
					subtest.category === null ||
					subtest.correctCount === null ||
					subtest.questionCount === null
				) {
					return [];
				}
				return [
					{
						name: subtest.name,
						category: subtest.category,
						correctCount: subtest.correctCount,
						questionCount: subtest.questionCount,
					},
				];
			}),
		};
	}

	async function getWrongQuestionSliceByUserIdAndLevel({
		userId,
		level,
		subtestKey,
		limit,
		backward,
		cursorId,
	}: {
		userId: string;
		level: TryoutLevel;
		subtestKey?: string;
		limit: number;
		backward: boolean;
		cursorId?: number;
	}) {
		const latestRaw = client.$with("latest_raw").as(
			client
				.selectDistinctOn([tryoutSubtestQuestion.questionId], {
					questionId: tryoutSubtestQuestion.questionId,
					attemptId: sql<number>`${tryoutAttempt.id}`.as("attempt_id"),
					tryoutTitle: sql<string>`${tryout.title}`.as("tryout_title"),
					subtestName: sql<string>`${tryoutSubtest.name}`.as("subtest_name"),
					startedAt: sql<Date>`${tryoutAttempt.startedAt}`.as("started_at"),
					subtestOrder: sql<number>`${tryoutSubtest.order}`.as("subtest_order"),
					questionOrder: sql<number | null>`${tryoutSubtestQuestion.order}`.as("question_order"),
					isCorrect: isAnswerCorrectSql().as("is_correct"),
				})
				.from(tryoutAttempt)
				.innerJoin(tryout, eq(tryout.id, tryoutAttempt.tryoutId))
				.innerJoin(tryoutSubtestAttempt, eq(tryoutSubtestAttempt.tryoutAttemptId, tryoutAttempt.id))
				.innerJoin(tryoutSubtest, eq(tryoutSubtest.id, tryoutSubtestAttempt.subtestId))
				.innerJoin(tryoutSubtestQuestion, eq(tryoutSubtestQuestion.subtestId, tryoutSubtestAttempt.subtestId))
				.innerJoin(question, eq(question.id, tryoutSubtestQuestion.questionId))
				.leftJoin(
					tryoutUserAnswer,
					and(
						eq(tryoutUserAnswer.attemptId, tryoutAttempt.id),
						eq(tryoutUserAnswer.questionId, tryoutSubtestQuestion.questionId),
					),
				)
				.leftJoin(questionChoice, eq(questionChoice.id, tryoutUserAnswer.selectedChoiceId))
				.where(
					and(
						eq(tryoutAttempt.userId, userId),
						eq(tryoutAttempt.status, "finished"),
						eq(tryoutAttempt.isRevoked, false),
						tryoutLevelFilter(level),
					),
				)
				.orderBy(
					tryoutSubtestQuestion.questionId,
					desc(tryoutAttempt.startedAt),
					desc(tryoutAttempt.id),
					asc(tryoutSubtest.order),
					asc(tryoutSubtestQuestion.order),
				),
		);

		const orderedAnswers = client.$with("ordered_answers").as(
			client
				.select({
					questionId: latestRaw.questionId,
					attemptId: latestRaw.attemptId,
					tryoutTitle: latestRaw.tryoutTitle,
					subtestName: latestRaw.subtestName,
					subtestKey: sql<string>`lower(btrim(regexp_replace(${latestRaw.subtestName}, '[[:space:]]+', ' ', 'g')))`.as(
						"subtest_key",
					),
					isCorrect: latestRaw.isCorrect,
					pos: sql<number>`row_number() over (order by ${latestRaw.startedAt} desc, ${latestRaw.attemptId} desc, ${latestRaw.subtestOrder} asc, ${latestRaw.questionOrder} asc, ${latestRaw.questionId} asc)::int`.as(
						"pos",
					),
				})
				.from(latestRaw),
		);

		const wrongAnswers = client.$with("wrong_answers").as(
			client
				.select({
					questionId: orderedAnswers.questionId,
					attemptId: orderedAnswers.attemptId,
					tryoutTitle: orderedAnswers.tryoutTitle,
					subtestName: orderedAnswers.subtestName,
					subtestKey: orderedAnswers.subtestKey,
					pos: orderedAnswers.pos,
				})
				.from(orderedAnswers)
				.where(not(orderedAnswers.isCorrect)),
		);

		const cursorRow = client.$with("cursor_row").as(
			cursorId !== undefined
				? client
						.select({ pos: orderedAnswers.pos })
						.from(orderedAnswers)
						.where(eq(orderedAnswers.questionId, cursorId))
						.limit(1)
				: client
						.select({ pos: sql<number>`null::int`.as("pos") })
						.from(sql`(select 1) as empty_cursor`)
						.where(sql`false`),
		);

		const subtestCounts = client.$with("subtest_counts").as(
			client
				.select({
					name: sql<string>`(array_agg(${wrongAnswers.subtestName} order by ${wrongAnswers.pos} asc))[1]`.as("name"),
					wrongCount: sql<number>`count(*)::int`.as("wrong_count"),
					firstPos: sql<number>`min(${wrongAnswers.pos})::int`.as("first_pos"),
				})
				.from(wrongAnswers)
				.groupBy(wrongAnswers.subtestKey),
		);

		const page = client.$with("page").as(
			client
				.select({
					questionId: wrongAnswers.questionId,
					attemptId: wrongAnswers.attemptId,
					tryoutTitle: wrongAnswers.tryoutTitle,
					subtestName: wrongAnswers.subtestName,
					pos: wrongAnswers.pos,
				})
				.from(wrongAnswers)
				.where(
					and(
						subtestKey !== undefined ? eq(wrongAnswers.subtestKey, subtestKey) : undefined,
						cursorId !== undefined
							? sql`exists (select 1 from ${cursorRow} where ${backward ? lt(wrongAnswers.pos, cursorRow.pos) : gt(wrongAnswers.pos, cursorRow.pos)})`
							: undefined,
					),
				)
				.orderBy(backward ? desc(wrongAnswers.pos) : asc(wrongAnswers.pos))
				.limit(limit + 1),
		);

		const cursorValidSql =
			cursorId !== undefined ? sql<boolean>`exists (select 1 from ${cursorRow})` : sql<boolean>`true`;

		const rows = await client
			.with(latestRaw, orderedAnswers, wrongAnswers, cursorRow, subtestCounts, page)
			.select({
				cursorValid: cursorValidSql,
				subtests: sql<{ name: string; wrongCount: number }[]>`coalesce(
					(select json_agg(json_build_object('name', ${subtestCounts.name}, 'wrongCount', ${subtestCounts.wrongCount}) order by ${subtestCounts.firstPos} asc) from ${subtestCounts}),
					'[]'::json
				)`,
				item: {
					id: page.questionId,
					attemptId: page.attemptId,
					tryoutTitle: page.tryoutTitle,
					subtestName: page.subtestName,
				},
			})
			.from(sql`(select 1) as anchor`)
			.leftJoin(page, sql`true`)
			.orderBy(backward ? desc(page.pos) : asc(page.pos));

		const firstRow = rows[0];
		return {
			cursorValid: firstRow?.cursorValid ?? cursorId === undefined,
			subtests: firstRow?.subtests ?? [],
			rows: rows.flatMap(({ item }) => {
				if (
					!item ||
					item.id === null ||
					item.attemptId === null ||
					item.tryoutTitle === null ||
					item.subtestName === null
				) {
					return [];
				}
				return [
					{
						id: item.id,
						attemptId: item.attemptId,
						tryoutTitle: item.tryoutTitle,
						subtestName: item.subtestName,
					},
				];
			}),
		};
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

	async function getAttemptWithSubtestAttemptsByTryoutIdAndUserId(tryoutId: number, userId: string) {
		return client.query.tryoutAttempt.findFirst({
			where: { tryoutId: { eq: tryoutId }, userId: { eq: userId } },
			orderBy: { attemptNumber: "desc" },
			with: { subtestAttempts: true },
		});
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

	async function getFinishedAttemptsByTryoutIdAndUserId(tryoutId: number, userId: string) {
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

	async function getAttemptForSubtestStartByTryoutIdAndUserId(tryoutId: number, userId: string) {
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

	async function createAttemptWithFirstSubtest(
		values: AttemptInsert,
		firstSubtest: Pick<SubtestAttemptInsert, "subtestId" | "deadline">,
	): Promise<AttemptRow | undefined> {
		const inserted = client.$with("inserted_attempt").as(
			client
				.insert(tryoutAttempt)
				.values(values)
				.onConflictDoNothing({ target: [tryoutAttempt.userId, tryoutAttempt.tryoutId, tryoutAttempt.attemptNumber] })
				.returning(),
		);
		const firstSubtestAttempt = client.$with("first_subtest_attempt").as(
			client
				.insert(tryoutSubtestAttempt)
				.select(
					client
						.select({
							tryoutAttemptId: inserted.id,
							subtestId: sql<number>`${firstSubtest.subtestId}::integer`.as("subtest_id"),
							deadline: sql<Date>`${sql.param(firstSubtest.deadline, tryoutSubtestAttempt.deadline)}::timestamp`.as(
								"deadline",
							),
						})
						.from(inserted),
				)
				.returning({ id: tryoutSubtestAttempt.id }),
		);
		const [row] = await client.with(inserted, firstSubtestAttempt).select().from(inserted);
		return row;
	}

	async function applyTimelineWrites(attemptId: number, writes: TimelineWrites): Promise<SubtestAttemptRow[]> {
		const { finishedSubtests, insertedSubtests, breakAndDeadline, finishedAttempt } = writes;
		const finishedSubtestIds = finishedSubtests.map((subtest) => subtest.id);
		const writeCtes: WithSubquery[] = [];

		if (finishedSubtests.length > 0) {
			const caseById = (value: (subtest: (typeof finishedSubtests)[number]) => SQL) =>
				sql`case ${tryoutSubtestAttempt.id} ${sql.join(
					finishedSubtests.map((subtest) => sql`when ${subtest.id} then ${value(subtest)}`),
					sql` `,
				)} end`;
			writeCtes.push(
				client.$with("finished_subtests").as(
					client
						.update(tryoutSubtestAttempt)
						.set({
							status: "finished",
							completedAt: caseById(
								(subtest) => sql`${sql.param(subtest.completedAt, tryoutSubtestAttempt.completedAt)}::timestamp`,
							),
							autoSubmitted: caseById((subtest) => sql`${subtest.autoSubmitted}::boolean`),
						})
						.where(inArray(tryoutSubtestAttempt.id, finishedSubtestIds))
						.returning({ id: tryoutSubtestAttempt.id }),
				),
			);
		}

		if (breakAndDeadline || finishedAttempt) {
			writeCtes.push(
				client.$with("updated_attempt").as(
					client
						.update(tryoutAttempt)
						.set({
							...(breakAndDeadline && {
								breakEndsAt: breakAndDeadline.breakEndsAt,
								deadline: breakAndDeadline.deadline,
							}),
							...(finishedAttempt && {
								completedAt: finishedAttempt.completedAt,
								status: "finished" as const,
								breakEndsAt: null,
							}),
						})
						.where(eq(tryoutAttempt.id, attemptId))
						.returning({ id: tryoutAttempt.id }),
				),
			);
		}

		if (finishedAttempt) {
			writeCtes.push(
				client.$with("closed_subtests").as(
					client
						.update(tryoutSubtestAttempt)
						.set({
							status: "finished",
							completedAt: finishedAttempt.completedAt,
							autoSubmitted: finishedAttempt.autoSubmitted,
						})
						.where(
							and(
								eq(tryoutSubtestAttempt.tryoutAttemptId, attemptId),
								eq(tryoutSubtestAttempt.status, "ongoing"),
								finishedSubtestIds.length > 0 ? not(inArray(tryoutSubtestAttempt.id, finishedSubtestIds)) : undefined,
							),
						)
						.returning({ id: tryoutSubtestAttempt.id }),
				),
			);
		}

		if (insertedSubtests.length > 0) {
			const inserted = client.$with("inserted_subtests").as(
				client
					.insert(tryoutSubtestAttempt)
					.values(insertedSubtests.map((subtest) => ({ ...subtest, tryoutAttemptId: attemptId })))
					.returning(),
			);
			return client
				.with(...writeCtes, inserted)
				.select()
				.from(inserted);
		}

		if (writeCtes.length > 0) {
			await client
				.with(...writeCtes)
				.select({ applied: sql`1` })
				.from(sql`(select 1) as applied`);
		}
		return [];
	}

	function activeAnswerWriteQuery(kind: ActiveAnswerWrite["kind"]) {
		const now = sql.placeholder("now");
		const questionId = sql.placeholder("questionId");
		const attempt = client.$with("active_attempt").as(
			client
				.select({
					id: tryoutAttempt.id,
					hasBreak: sql<boolean>`${isNotNull(tryoutAttempt.breakEndsAt)}`.as("has_break"),
					breakActive: sql<boolean>`coalesce(${tryoutAttempt.breakEndsAt} > ${now}::timestamp, false)`.as(
						"break_active",
					),
				})
				.from(tryoutAttempt)
				.where(
					and(
						eq(tryoutAttempt.tryoutId, sql.placeholder("tryoutId")),
						eq(tryoutAttempt.userId, sql.placeholder("userId")),
						eq(tryoutAttempt.status, "ongoing"),
						eq(tryoutAttempt.isRevoked, false),
						sql`coalesce(${sql.placeholder("attemptId")}::integer, ${tryoutAttempt.id}) = ${tryoutAttempt.id}`,
					),
				)
				.orderBy(desc(tryoutAttempt.attemptNumber))
				.limit(1)
				.for("share"),
		);
		const subtest = client.$with("active_subtest").as(
			client
				.select({
					subtestId: tryoutSubtestAttempt.subtestId,
					deadlinePassed: sql<boolean>`${tryoutSubtestAttempt.deadline} <= ${now}::timestamp`.as("deadline_passed"),
					questionInSubtest: sql<boolean>`exists (
						select 1 from ${tryoutSubtestQuestion}
						where ${tryoutSubtestQuestion.subtestId} = ${tryoutSubtestAttempt.subtestId}
						and ${tryoutSubtestQuestion.questionId} = ${questionId}::integer
					)`.as("question_in_subtest"),
				})
				.from(tryoutSubtestAttempt)
				.innerJoin(attempt, eq(tryoutSubtestAttempt.tryoutAttemptId, attempt.id))
				.where(eq(tryoutSubtestAttempt.status, "ongoing"))
				.limit(1),
		);
		const writable = client
			.select({ attemptId: attempt.id, questionId: sql<number>`${questionId}::integer`.as("question_id") })
			.from(attempt)
			.innerJoin(subtest, and(not(attempt.breakActive), not(subtest.deadlinePassed), sql`${subtest.questionInSubtest}`))
			.as("writable");
		const written = client.$with("written_answer").as(
			kind === "answer"
				? client
						.insert(tryoutUserAnswer)
						.select(
							client
								.select({
									attemptId: writable.attemptId,
									questionId: writable.questionId,
									selectedChoiceId: sql`${sql.placeholder("selectedChoiceId")}::integer`.as("selected_choice_id"),
									selectedChoiceIds: sql`${sql.placeholder("selectedChoiceIds")}::integer[]`.as("selected_choice_ids"),
									essayAnswer: sql`${sql.placeholder("essayAnswer")}::text`.as("essay_answer"),
								})
								.from(writable),
						)
						.onConflictDoUpdate({
							target: [tryoutUserAnswer.attemptId, tryoutUserAnswer.questionId],
							set: {
								selectedChoiceId: sql`excluded.selected_choice_id`,
								selectedChoiceIds: sql`excluded.selected_choice_ids`,
								essayAnswer: sql`excluded.essay_answer`,
								updatedAt: sql`now()`,
							},
						})
						.returning({ attemptId: tryoutUserAnswer.attemptId })
				: client
						.insert(tryoutUserAnswer)
						.select(
							client
								.select({
									attemptId: writable.attemptId,
									questionId: writable.questionId,
									isDoubtful: sql<boolean>`true`.as("is_doubtful"),
								})
								.from(writable),
						)
						.onConflictDoUpdate({
							target: [tryoutUserAnswer.attemptId, tryoutUserAnswer.questionId],
							set: { isDoubtful: sql`not ${tryoutUserAnswer.isDoubtful}`, updatedAt: sql`now()` },
						})
						.returning({ attemptId: tryoutUserAnswer.attemptId }),
		);
		return client
			.with(attempt, subtest, written)
			.select({
				attemptId: attempt.id,
				hasBreak: attempt.hasBreak,
				breakActive: attempt.breakActive,
				subtestId: subtest.subtestId,
				deadlinePassed: subtest.deadlinePassed,
				questionInSubtest: subtest.questionInSubtest,
			})
			.from(attempt)
			.leftJoin(subtest, sql`true`)
			.prepare(`tryout_active_answer_${kind}`);
	}

	let activeAnswerWrites: Record<ActiveAnswerWrite["kind"], ReturnType<typeof activeAnswerWriteQuery>> | undefined;

	async function writeAnswerInActiveSubtest(
		{ tryoutId, attemptId, userId, questionId, now }: ActiveAnswerTarget,
		write: ActiveAnswerWrite,
	): Promise<ActiveAnswerScope | undefined> {
		activeAnswerWrites ??= {
			answer: activeAnswerWriteQuery("answer"),
			toggleDoubtful: activeAnswerWriteQuery("toggleDoubtful"),
		};
		const driverNow: unknown = tryoutAttempt.deadline.mapToDriverValue(now);
		const params = { tryoutId, attemptId: attemptId ?? null, userId, questionId, now: driverNow };
		const [row] = await activeAnswerWrites[write.kind].execute(
			write.kind === "answer" ? { ...params, ...write.fields } : params,
		);
		return row;
	}

	async function getExpiredOngoingAttemptIds(now: Date, limit: number): Promise<number[]> {
		const rows = await client
			.select({ id: tryoutAttempt.id })
			.from(tryoutAttempt)
			.where(
				and(eq(tryoutAttempt.status, "ongoing"), eq(tryoutAttempt.isRevoked, false), lt(tryoutAttempt.deadline, now)),
			)
			.orderBy(asc(tryoutAttempt.deadline))
			.limit(limit);
		return rows.map((row) => row.id);
	}

	async function getTryoutById(id: number): Promise<TryoutRow | undefined> {
		const [row] = await client.select().from(tryout).where(eq(tryout.id, id)).limit(1);
		return row;
	}

	async function getRankingsByTryoutIdAndUserId({
		tryoutId,
		userId,
		limit,
		backward,
		cursor,
		search,
		universityId,
	}: RankingListQuery) {
		const ranked = client.$with("ranked").as(
			client
				.select({
					id: tryoutAttempt.id,
					userId: tryoutAttempt.userId,
					score: tryoutAttempt.score,
					completedAt: tryoutAttempt.completedAt,
					rank: sql<number>`dense_rank() over (order by ${tryoutAttempt.score} desc)::int`.as("rank"),
					totalParticipants: sql<number>`count(*) over ()::int`.as("total_participants"),
					countStrictlyHigher: sql<number>`(rank() over (order by ${tryoutAttempt.score} desc) - 1)::int`.as(
						"count_strictly_higher",
					),
				})
				.from(tryoutAttempt)
				.where(and(eq(tryoutAttempt.tryoutId, tryoutId), officialRankEligibility())),
		);

		const myRank = client.$with("my_rank").as(
			client
				.select({
					rank: ranked.rank,
					score: ranked.score,
					totalParticipants: ranked.totalParticipants,
					countStrictlyHigher: ranked.countStrictlyHigher,
				})
				.from(ranked)
				.where(eq(ranked.userId, userId))
				.limit(1),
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

		const page = client.$with("page").as(
			client
				.select({
					id: ranked.id,
					rank: ranked.rank,
					userId: sql<string>`${user.id}`.as("page_user_id"),
					name: sql<string>`${user.name}`.as("page_user_name"),
					targetUniversityName: sql<string | null>`${university.name}`.as("target_university_name"),
					targetStudyProgramName: sql<string | null>`${studyProgram.name}`.as("target_study_program_name"),
					score: ranked.score,
					completedAt: ranked.completedAt,
				})
				.from(myRank)
				.innerJoin(ranked, sql`true`)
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
				.limit(limit + 1),
		);

		const rows = await client
			.with(ranked, myRank, page)
			.select({
				myRank: {
					rank: myRank.rank,
					score: myRank.score,
					totalParticipants: myRank.totalParticipants,
					countStrictlyHigher: myRank.countStrictlyHigher,
				},
				item: {
					id: page.id,
					rank: page.rank,
					userId: page.userId,
					name: page.name,
					targetUniversityName: page.targetUniversityName,
					targetStudyProgramName: page.targetStudyProgramName,
					score: page.score,
					completedAt: page.completedAt,
				},
			})
			.from(myRank)
			.leftJoin(page, sql`true`)
			.orderBy(
				backward ? asc(page.score) : desc(page.score),
				backward ? sql`${page.completedAt} desc nulls first` : sql`${page.completedAt} asc nulls last`,
				backward ? desc(page.id) : asc(page.id),
			);

		const firstMyRank = rows[0]?.myRank;
		if (!firstMyRank || firstMyRank.score === null) {
			return { myRank: undefined, rows: [] };
		}

		return {
			myRank: { ...firstMyRank, score: firstMyRank.score },
			rows: rows.flatMap(({ item }) => {
				if (
					!item ||
					item.id === null ||
					item.rank === null ||
					item.userId === null ||
					item.name === null ||
					item.score === null
				) {
					return [];
				}
				return [
					{
						id: item.id,
						rank: item.rank,
						userId: item.userId,
						name: item.name,
						targetUniversityName: item.targetUniversityName,
						targetStudyProgramName: item.targetStudyProgramName,
						score: item.score,
						completedAt: item.completedAt,
					},
				];
			}),
		};
	}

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

	async function hasAttemptsByTryoutId(tryoutId: number): Promise<boolean> {
		const row = await client.query.tryoutAttempt.findFirst({ where: { tryoutId }, columns: { id: true } });
		return row !== undefined;
	}

	async function hasActiveAttemptsByTryoutId(tryoutId: number, now: Date): Promise<boolean> {
		const row = await client.query.tryoutAttempt.findFirst({
			where: { tryoutId, status: "ongoing", isRevoked: false, deadline: { gt: now } },
			columns: { id: true },
		});
		return row !== undefined;
	}

	async function deleteTryout(id: number): Promise<TryoutRow | undefined> {
		const [row] = await client.delete(tryout).where(eq(tryout.id, id)).returning();
		return row;
	}

	/** Best rank first. Attempts without a rank (unfinished, revoked, retakes) follow, oldest first. */
	async function getAttemptsWithUsersByTryoutId(
		tryoutId: number,
		{
			limit,
			backward,
			cursor,
			search,
			status,
		}: {
			limit: number;
			backward: boolean;
			cursor?: { order: number; id: number };
			search?: string;
			status?: AttemptRow["status"];
		},
	) {
		const ranked = client.$with("ranked").as(
			client
				.select({
					attemptId: tryoutAttempt.id,
					rank: sql<number>`dense_rank() over (order by ${tryoutAttempt.score} desc)::int`.as("rank"),
				})
				.from(tryoutAttempt)
				.where(and(eq(tryoutAttempt.tryoutId, tryoutId), officialRankEligibility())),
		);
		const order = sql<number>`coalesce(${ranked.rank}, 2147483647)`;

		return client
			.with(ranked)
			.select({
				id: tryoutAttempt.id,
				order,
				rank: ranked.rank,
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
			.leftJoin(ranked, eq(ranked.attemptId, tryoutAttempt.id))
			.where(
				and(
					eq(tryoutAttempt.tryoutId, tryoutId),
					search
						? or(
								ilike(user.name, `%${escapeLikePattern(search)}%`),
								ilike(user.email, `%${escapeLikePattern(search)}%`),
							)
						: undefined,
					status ? eq(tryoutAttempt.status, status) : undefined,
					cursor &&
						(backward
							? sql`(${order}, ${tryoutAttempt.id}) < (${cursor.order}, ${cursor.id})`
							: sql`(${order}, ${tryoutAttempt.id}) > (${cursor.order}, ${cursor.id})`),
				),
			)
			.orderBy(backward ? desc(order) : asc(order), backward ? desc(tryoutAttempt.id) : asc(tryoutAttempt.id))
			.limit(limit + 1);
	}

	/**
	 * TL;DR: counts for the whole tryout plus one page of attempt ids: the longest idle first, finished last.
	 *
	 * Each student appears once, with their latest attempt; a retake only starts once the previous attempt is finished.
	 * An ongoing attempt past its deadline counts as finished, because the cron has not closed it yet. Only the current
	 * subtest's answers are read: submitting a subtest is already activity, so older answers cannot be the latest.
	 * A subtest whose time ran out after `breakSince` counts as a break, even before the student's next request saves it.
	 */
	async function getLiveAttemptsByTryoutId(
		tryoutId: number,
		{
			now,
			breakSince,
			idleSince,
			finishedSince,
			limit,
			backward,
			cursor,
			search,
		}: {
			now: Date;
			breakSince: Date;
			idleSince: Date;
			finishedSince: Date;
			limit: number;
			backward: boolean;
			cursor?: { order: number; id: number };
			/** Narrows the page, not the counts. */
			search?: string;
		},
	) {
		const newerAttempt = alias(tryoutAttempt, "newer_attempt");
		const isInTryout = and(eq(tryoutAttempt.tryoutId, tryoutId), eq(tryoutAttempt.isRevoked, false));
		const isRunning = sql`(${tryoutAttempt.status} = 'ongoing' and ${tryoutAttempt.deadline} > ${timestampParam(now)})`;

		const progress = client
			.select({
				subtestId:
					sql<number>`max(${tryoutSubtestAttempt.subtestId}) filter (where ${tryoutSubtestAttempt.status} = 'ongoing')`.as(
						"ongoing_subtest_id",
					),
				deadline:
					sql`max(${tryoutSubtestAttempt.deadline}) filter (where ${tryoutSubtestAttempt.status} = 'ongoing')`.as(
						"ongoing_deadline",
					),
				lastStepAt: sql`max(greatest(${tryoutSubtestAttempt.startedAt}, ${tryoutSubtestAttempt.completedAt}))`.as(
					"last_step_at",
				),
			})
			.from(tryoutSubtestAttempt)
			.where(eq(tryoutSubtestAttempt.tryoutAttemptId, tryoutAttempt.id))
			.as("progress");
		const answers = client
			.select({ lastAnsweredAt: max(tryoutUserAnswer.updatedAt).as("last_answered_at") })
			.from(tryoutSubtestQuestion)
			.innerJoin(
				tryoutUserAnswer,
				and(
					eq(tryoutUserAnswer.questionId, tryoutSubtestQuestion.questionId),
					eq(tryoutUserAnswer.attemptId, tryoutAttempt.id),
				),
			)
			.where(eq(tryoutSubtestQuestion.subtestId, progress.subtestId))
			.as("answers");
		const lastChangeAt = sql`greatest(${progress.lastStepAt}, ${answers.lastAnsweredAt}, ${tryoutAttempt.startedAt})`;
		const running = client
			.select({
				id: tryoutAttempt.id,
				status: sql<LiveAttemptStatus>`case
					when ${tryoutAttempt.breakEndsAt} > ${timestampParam(now)} then 'break'
					when ${progress.deadline} > ${timestampParam(breakSince)} and ${progress.deadline} <= ${timestampParam(now)} then 'break'
					when ${lastChangeAt} > ${timestampParam(idleSince)} then 'working'
					else 'idle'
				end`.as("live_status"),
				lastChange: sql<number>`extract(epoch from ${lastChangeAt})::bigint`.as("last_change"),
			})
			.from(tryoutAttempt)
			.leftJoinLateral(progress, sql`true`)
			.leftJoinLateral(answers, sql`true`)
			.where(and(isInTryout, isRunning));
		const recentlyFinished = client
			.select({
				id: tryoutAttempt.id,
				status: sql<LiveAttemptStatus>`'finished'`.as("live_status"),
				lastChange: sql<number>`0::bigint`.as("last_change"),
			})
			.from(tryoutAttempt)
			.where(
				and(
					isInTryout,
					not(isRunning),
					sql`coalesce(${tryoutAttempt.completedAt}, ${tryoutAttempt.deadline}) > ${timestampParam(finishedSince)}`,
					notExists(
						client
							.select({ id: newerAttempt.id })
							.from(newerAttempt)
							.where(
								and(
									eq(newerAttempt.userId, tryoutAttempt.userId),
									eq(newerAttempt.tryoutId, tryoutAttempt.tryoutId),
									gt(newerAttempt.attemptNumber, tryoutAttempt.attemptNumber),
								),
							),
					),
				),
			);
		const participant = client.$with("participant").as(running.unionAll(recentlyFinished));
		const countOf = (status: LiveAttemptStatus) =>
			sql<number>`(count(*) filter (where ${participant.status} = ${status}))::int`;
		const summary = client.$with("summary").as(
			client
				.select({
					idle: countOf("idle").as("idle_count"),
					working: countOf("working").as("working_count"),
					break: countOf("break").as("break_count"),
					finished: countOf("finished").as("finished_count"),
				})
				.from(participant),
		);
		// Idle rows sort by the second of their last change, which is always below the two fixed values.
		const order = sql<number>`case ${participant.status} when 'idle' then ${participant.lastChange} when 'finished' then 20000000000 else 10000000000 end`;
		const page = client.$with("page").as(
			client
				.select({ id: participant.id, status: participant.status, order: order.as("live_order") })
				.from(participant)
				.innerJoin(tryoutAttempt, eq(tryoutAttempt.id, participant.id))
				.innerJoin(user, eq(user.id, tryoutAttempt.userId))
				.where(
					and(
						cursor &&
							(backward
								? sql`(${order}, ${participant.id}) < (${cursor.order}, ${cursor.id})`
								: sql`(${order}, ${participant.id}) > (${cursor.order}, ${cursor.id})`),
						search
							? or(
									ilike(user.name, `%${escapeLikePattern(search)}%`),
									ilike(user.email, `%${escapeLikePattern(search)}%`),
								)
							: undefined,
					),
				)
				.orderBy(backward ? desc(order) : asc(order), backward ? desc(participant.id) : asc(participant.id))
				.limit(limit + 1),
		);

		const rows = await client
			.with(participant, summary, page)
			.select({
				summary: {
					idle: summary.idle,
					working: summary.working,
					break: summary.break,
					finished: summary.finished,
				},
				attempt: { id: page.id, status: page.status, order: sql<number>`${page.order}`.mapWith(Number) },
			})
			.from(summary)
			.leftJoin(page, sql`true`)
			.orderBy(backward ? desc(page.order) : asc(page.order), backward ? desc(page.id) : asc(page.id));

		return {
			summary: rows[0]?.summary ?? { idle: 0, working: 0, break: 0, finished: 0 },
			attempts: rows.flatMap(({ attempt }) => (attempt ? [attempt] : [])),
		};
	}

	async function getAttemptsWithTimelineByIds(attemptIds: number[]) {
		return client.query.tryoutAttempt.findMany({
			columns: { id: true, attemptNumber: true, status: true, deadline: true, breakEndsAt: true, completedAt: true },
			where: { id: { in: attemptIds } },
			with: { user: { columns: { name: true, email: true } }, subtestAttempts: true },
		});
	}

	async function getOngoingSubtestAnswerCountsByAttemptIds(attemptIds: number[]) {
		return client
			.select({
				attemptId: tryoutSubtestAttempt.tryoutAttemptId,
				subtestId: tryoutSubtestAttempt.subtestId,
				answeredCount: sql<number>`(count(*) filter (
					where ${tryoutUserAnswer.selectedChoiceId} is not null
					or cardinality(${tryoutUserAnswer.selectedChoiceIds}) > 0
					or trim(${tryoutUserAnswer.essayAnswer}) <> ''
				))::int`,
				lastAnsweredAt: max(tryoutUserAnswer.updatedAt),
			})
			.from(tryoutSubtestAttempt)
			.innerJoin(tryoutSubtestQuestion, eq(tryoutSubtestQuestion.subtestId, tryoutSubtestAttempt.subtestId))
			.innerJoin(
				tryoutUserAnswer,
				and(
					eq(tryoutUserAnswer.attemptId, tryoutSubtestAttempt.tryoutAttemptId),
					eq(tryoutUserAnswer.questionId, tryoutSubtestQuestion.questionId),
				),
			)
			.where(and(inArray(tryoutSubtestAttempt.tryoutAttemptId, attemptIds), eq(tryoutSubtestAttempt.status, "ongoing")))
			.groupBy(tryoutSubtestAttempt.tryoutAttemptId, tryoutSubtestAttempt.subtestId);
	}

	async function getSubtestAttemptScoresByAttemptIds(tryoutAttemptIds: number[]) {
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

	async function getExportAttemptsByTryoutId(tryoutId: number, includeRetakes: boolean) {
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

	async function createSubtests(values: SubtestInsert[]): Promise<SubtestRow[]> {
		return client.insert(tryoutSubtest).values(values).returning();
	}

	async function updateSubtest(id: number, changes: SubtestChanges): Promise<SubtestRow | undefined> {
		const [row] = await client.update(tryoutSubtest).set(changes).where(eq(tryoutSubtest.id, id)).returning();
		return row;
	}

	async function updateSubtestOrders(tryoutId: number, items: { id: number; order: number }[]): Promise<void> {
		await reorderRows(client, {
			table: tryoutSubtest,
			idColumn: tryoutSubtest.id,
			orderColumn: tryoutSubtest.order,
			where: eq(tryoutSubtest.tryoutId, tryoutId),
			items,
		});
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

	async function getSubtestAttemptScoreInputsByAttemptId(
		attemptId: number,
	): Promise<(Pick<SubtestAttemptRow, "id" | "subtestId"> & { scoringMap: SubtestRow["scoringMap"] })[]> {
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

	async function getSubtestScoringInputsByTryoutIds(tryoutIds: number[]) {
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

	async function getSubtestQuestionsForScoringBySubtestIdsAndAttemptId(subtestIds: number[], attemptId: number) {
		if (subtestIds.length === 0) return [];
		return client
			.select({
				subtestId: tryoutSubtestQuestion.subtestId,
				questionId: tryoutSubtestQuestion.questionId,
				type: question.type,
				essayCorrectAnswer: question.essayCorrectAnswer,
				selectedChoiceIds: tryoutUserAnswer.selectedChoiceIds,
				essayAnswer: tryoutUserAnswer.essayAnswer,
				selectedChoiceCorrect: questionChoice.isCorrect,
				complexChoices: sql<{ id: number; isCorrect: boolean }[] | null>`case
					when ${question.type} = 'multiple_choice_complex' then (
						select coalesce(json_agg(json_build_object('id', choice.id, 'isCorrect', choice.is_correct)), '[]'::json)
						from ${questionChoice} as choice
						where choice.question_id = ${question.id}
					)
				end`,
			})
			.from(tryoutSubtestQuestion)
			.innerJoin(question, eq(question.id, tryoutSubtestQuestion.questionId))
			.leftJoin(
				tryoutUserAnswer,
				and(
					eq(tryoutUserAnswer.attemptId, attemptId),
					eq(tryoutUserAnswer.questionId, tryoutSubtestQuestion.questionId),
				),
			)
			.leftJoin(questionChoice, eq(questionChoice.id, tryoutUserAnswer.selectedChoiceId))
			.where(inArray(tryoutSubtestQuestion.subtestId, subtestIds));
	}

	async function updateAttemptScores(attemptId: number, scores: TryoutScoreResult): Promise<void> {
		const attemptScore = client
			.$with("attempt_score")
			.as(
				client
					.update(tryoutAttempt)
					.set({ score: scores.totalScore })
					.where(eq(tryoutAttempt.id, attemptId))
					.returning({ id: tryoutAttempt.id }),
			);
		if (scores.subtests.length === 0) {
			await client.with(attemptScore).select({ id: attemptScore.id }).from(attemptScore);
			return;
		}
		const caseExpr = sql.join(
			scores.subtests.map(
				(subtestScore) =>
					sql`WHEN ${tryoutSubtestAttempt.id} = ${subtestScore.subtestAttemptId} THEN ${subtestScore.score}::numeric`,
			),
			sql` `,
		);
		const subtestScores = client.$with("subtest_scores").as(
			client
				.update(tryoutSubtestAttempt)
				.set({ score: sql`CASE ${caseExpr} END` })
				.where(
					inArray(
						tryoutSubtestAttempt.id,
						scores.subtests.map((subtestScore) => subtestScore.subtestAttemptId),
					),
				)
				.returning({ id: tryoutSubtestAttempt.id }),
		);
		await client.with(subtestScores, attemptScore).select({ id: attemptScore.id }).from(attemptScore);
	}

	async function getExportSubtestScoreDataByAttemptIds(tryoutAttemptIds: number[]): Promise<ExportSubtestScoreData> {
		if (tryoutAttemptIds.length === 0) {
			return { subtestAttempts: [], subtestQuestions: [], userAnswers: [], complexChoices: [] };
		}

		const subtestAttempts = await client
			.select({
				tryoutAttemptId: tryoutSubtestAttempt.tryoutAttemptId,
				subtestId: tryoutSubtestAttempt.subtestId,
				score: tryoutSubtestAttempt.score,
			})
			.from(tryoutSubtestAttempt)
			.innerJoin(tryoutSubtest, eq(tryoutSubtest.id, tryoutSubtestAttempt.subtestId))
			.where(inArray(tryoutSubtestAttempt.tryoutAttemptId, tryoutAttemptIds))
			.orderBy(asc(tryoutSubtestAttempt.tryoutAttemptId), asc(tryoutSubtest.order));

		const subtestIds = Array.from(new Set(subtestAttempts.map((row) => row.subtestId)));
		if (subtestIds.length === 0) {
			return { subtestAttempts, subtestQuestions: [], userAnswers: [], complexChoices: [] };
		}

		const subtestQuestions = await client
			.select({
				subtestId: tryoutSubtestQuestion.subtestId,
				questionId: tryoutSubtestQuestion.questionId,
				type: question.type,
				essayCorrectAnswer: question.essayCorrectAnswer,
			})
			.from(tryoutSubtestQuestion)
			.innerJoin(question, eq(question.id, tryoutSubtestQuestion.questionId))
			.where(inArray(tryoutSubtestQuestion.subtestId, subtestIds))
			.orderBy(asc(tryoutSubtestQuestion.order), asc(tryoutSubtestQuestion.questionId));

		const questionIds = Array.from(new Set(subtestQuestions.map((row) => row.questionId)));
		if (questionIds.length === 0) {
			return { subtestAttempts, subtestQuestions, userAnswers: [], complexChoices: [] };
		}

		const complexQuestionIds = Array.from(
			new Set(subtestQuestions.filter((row) => row.type === "multiple_choice_complex").map((row) => row.questionId)),
		);

		const [userAnswers, complexChoices] = await Promise.all([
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
					and(inArray(tryoutUserAnswer.attemptId, tryoutAttemptIds), inArray(tryoutUserAnswer.questionId, questionIds)),
				),
			complexQuestionIds.length > 0
				? client
						.select({
							questionId: questionChoice.questionId,
							id: questionChoice.id,
							isCorrect: questionChoice.isCorrect,
						})
						.from(questionChoice)
						.where(inArray(questionChoice.questionId, complexQuestionIds))
				: [],
		]);

		return { subtestAttempts, subtestQuestions, userAnswers, complexChoices };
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

	async function getRecalculationScoringDataByTryoutIds(
		tryoutIds: number[],
	): Promise<RecalculationScoringData | undefined> {
		const uniqueTryoutIds = Array.from(new Set(tryoutIds));
		if (uniqueTryoutIds.length === 0) return undefined;

		const tryouts = await client
			.select({ id: tryout.id, category: tryout.category })
			.from(tryout)
			.where(inArray(tryout.id, uniqueTryoutIds));
		if (tryouts.length === 0) return undefined;

		const finishedAttempts = await client
			.select({ id: tryoutAttempt.id, tryoutId: tryoutAttempt.tryoutId })
			.from(tryoutAttempt)
			.where(and(inArray(tryoutAttempt.tryoutId, uniqueTryoutIds), eq(tryoutAttempt.status, "finished")));
		if (finishedAttempts.length === 0) return undefined;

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
		const subtestQuestions =
			subtestIds.length > 0
				? await client
						.select({
							subtestId: tryoutSubtestQuestion.subtestId,
							questionId: tryoutSubtestQuestion.questionId,
						})
						.from(tryoutSubtestQuestion)
						.where(inArray(tryoutSubtestQuestion.subtestId, subtestIds))
				: [];

		const allQuestionIds = Array.from(new Set(subtestQuestions.map((row) => row.questionId)));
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

		return {
			tryouts,
			finishedAttempts,
			subtests,
			subtestAttempts,
			subtestQuestions,
			questions,
			userAnswers,
			complexChoices,
		};
	}

	async function updateBatchAttemptScores(
		subtestUpdates: { id: number; score: number }[],
		attemptUpdates: { id: number; score: number }[],
	): Promise<void> {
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

	async function getAccessCodeByTryoutIdAndCodeHash(tryoutId: number, codeHash: string) {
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

	async function getAccessCodesByTryoutId(tryoutId: number) {
		return client
			.select(accessCodeViewColumns)
			.from(tryoutAccessCode)
			.where(eq(tryoutAccessCode.tryoutId, tryoutId))
			.orderBy(desc(tryoutAccessCode.createdAt));
	}

	async function createAccessCode(values: AccessCodeInsert) {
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

	async function getSubtestQuestionsBySubtestId(subtestId: number) {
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
			.orderBy(asc(tryoutSubtestQuestion.order), asc(tryoutSubtestQuestion.questionId));
	}

	async function getSubtestQuestionBySubtestIdAndQuestionId(subtestId: number, questionId: number) {
		const [row] = await client
			.select({ subtestId: tryoutSubtestQuestion.subtestId, questionId: tryoutSubtestQuestion.questionId })
			.from(tryoutSubtestQuestion)
			.where(and(eq(tryoutSubtestQuestion.subtestId, subtestId), eq(tryoutSubtestQuestion.questionId, questionId)))
			.limit(1);
		return row;
	}

	async function getSubtestQuestionIdsBySubtestId(subtestId: number): Promise<{ questionId: number }[]> {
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

	async function updateSubtestQuestionOrders(
		subtestId: number,
		links: { questionId: number; order: number }[],
	): Promise<void> {
		await reorderRows(client, {
			table: tryoutSubtestQuestion,
			idColumn: tryoutSubtestQuestion.questionId,
			orderColumn: tryoutSubtestQuestion.order,
			where: and(
				eq(tryoutSubtestQuestion.subtestId, subtestId),
				inArray(
					tryoutSubtestQuestion.questionId,
					links.map((link) => link.questionId),
				),
			),
			items: links.map((link) => ({ id: link.questionId, order: link.order })),
		});
	}

	async function getSubtestQuestionLinksByTryoutId(tryoutId: number) {
		return client
			.select({
				subtestId: tryoutSubtestQuestion.subtestId,
				questionId: tryoutSubtestQuestion.questionId,
				order: tryoutSubtestQuestion.order,
			})
			.from(tryoutSubtestQuestion)
			.innerJoin(tryoutSubtest, eq(tryoutSubtest.id, tryoutSubtestQuestion.subtestId))
			.where(eq(tryoutSubtest.tryoutId, tryoutId));
	}

	async function deleteSubtestQuestions(subtestId: number, questionIds: number[]) {
		return client
			.delete(tryoutSubtestQuestion)
			.where(
				and(eq(tryoutSubtestQuestion.subtestId, subtestId), inArray(tryoutSubtestQuestion.questionId, questionIds)),
			)
			.returning();
	}

	return {
		getTryoutById,
		getTryoutWithSubtestsById,
		getTryoutWithQuestionsById,
		getTryoutPreviewById,
		getTryoutsForMember,
		getActiveAttemptsByUserId,
		getAttemptHistoryByUserId,
		getFinishedAttemptResultByIdAndUserId,
		getFinishedAttemptsByTryoutIdAndUserId,
		getAttemptForReviewByIdAndUserId,
		getAttemptWithUserByIdAndTryoutId,
		getSubtestNameById,
		getActiveSubtestQuestionsBySubtestIdAndAttemptId,
		getReviewSubtestQuestionsBySubtestIdAndAttemptId,
		getReviewQuestionsByAttemptAnswers,
		getRecentSubtestAccuraciesByUserIdAndLevel,
		getWrongQuestionSliceByUserIdAndLevel,
		lockAttemptByIdForUpdate,
		lockAttemptByTryoutIdAndUserIdForUpdate,
		getAttemptByTryoutIdAndUserId,
		getAttemptWithSubtestAttemptsByTryoutIdAndUserId,
		getAttemptForSubmissionByTryoutIdAndUserId,
		getAttemptForSubmissionById,
		getAttemptForSubtestStartByTryoutIdAndUserId,
		createAttemptWithFirstSubtest,
		applyTimelineWrites,
		writeAnswerInActiveSubtest,
		getExpiredOngoingAttemptIds,
		getRankingsByTryoutIdAndUserId,
		getSubtestsByTryoutId,
		getTryoutIdById,
		createTryout,
		getTryoutsForAdmin,
		countTryoutsForAdmin,
		updateTryout,
		hasAttemptsByTryoutId,
		hasActiveAttemptsByTryoutId,
		deleteTryout,
		getAttemptsWithUsersByTryoutId,
		getLiveAttemptsByTryoutId,
		getAttemptsWithTimelineByIds,
		getOngoingSubtestAnswerCountsByAttemptIds,
		getSubtestAttemptScoresByAttemptIds,
		getExportAttemptsByTryoutId,
		getSubtestById,
		getMaxSubtestOrderByTryoutId,
		createSubtest,
		createSubtests,
		updateSubtest,
		updateSubtestOrders,
		deleteSubtest,
		getRecentTryoutsWithCounts,
		getSubtestAttemptScoreInputsByAttemptId,
		getSubtestScoringInputsByTryoutIds,
		getSubtestQuestionsForScoringBySubtestIdsAndAttemptId,
		updateAttemptScores,
		getExportSubtestScoreDataByAttemptIds,
		getAffectedTryoutIdsByQuestionId,
		getAffectedTryoutIdsByChoiceId,
		getTryoutIdBySubtestId,
		getRecalculationScoringDataByTryoutIds,
		updateBatchAttemptScores,
		getAccessCodeByTryoutIdAndCodeHash,
		getAccessCodesByTryoutId,
		createAccessCode,
		updateAccessCodeStatus,
		getSubtestQuestionsBySubtestId,
		getSubtestQuestionBySubtestIdAndQuestionId,
		getSubtestQuestionIdsBySubtestId,
		getMaxSubtestQuestionOrderBySubtestId,
		createSubtestQuestions,
		updateSubtestQuestionOrders,
		getSubtestQuestionLinksByTryoutId,
		deleteSubtestQuestions,
	};
}

export type TryoutRepository = ReturnType<typeof createTryoutRepository>;

export type TryoutTransaction<Repository = TryoutRepository> = {
	tryoutRepository: Repository;
	creditRepository: Pick<CreditRepository, "deductCreditForTryoutAttempt">;
};

export const runInTransaction = <T>(fn: (transaction: TryoutTransaction) => Promise<T>): Promise<T> =>
	db.transaction((tx) =>
		fn({
			tryoutRepository: createTryoutRepository(tx),
			creditRepository: createCreditRepository(tx),
		}),
	);
