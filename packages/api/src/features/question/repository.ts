import { db } from "@bimbelbeta/db";
import type { DbClient } from "@bimbelbeta/db";
import { question, QUESTION_TEXT_PATH, questionChoice } from "@bimbelbeta/db/schema/question";
import { and, asc, count, desc, eq, getColumns, gt, gte, ilike, inArray, lt, ne, sql } from "drizzle-orm";
import { createTryoutRepository } from "@/features/tryout/repository";
import type { TryoutRepository } from "@/features/tryout/repository";
import { escapeLikePattern } from "@/lib/utils";

const { contentWords: _contentWords, ...questionColumns } = getColumns(question);

export type QuestionRow = Omit<typeof question.$inferSelect, "contentWords">;
export type ChoiceRow = typeof questionChoice.$inferSelect;
export type QuestionInsertData = typeof question.$inferInsert;
export type ChoiceInsertData = typeof questionChoice.$inferInsert;
export type QuestionUpdateData = Partial<QuestionRow>;
export type ChoiceUpdateData = Partial<Pick<ChoiceRow, "content" | "isCorrect">>;

export type ListQuestionsQuery = {
	limit: number;
	backward: boolean;
	cursorId?: number;
	search?: string;
	type?: QuestionRow["type"];
	tag?: string;
	category?: string;
	excludeIds?: number[];
};

export type QuestionImageRow = {
	url: string;
	questionId: number;
	questionPreview: string;
	createdAt: Date | null;
};

export type ListImagesQuery = {
	limit: number;
	backward: boolean;
	cursorId?: string;
	search?: string;
};

export type SimilarQuestionRow = {
	id: number;
	preview: string;
	similarity: number;
};

export type SimilarQuestionsQuery = {
	text: string;
	excludeId?: number;
	minSimilarity: number;
	minWords: number;
	limit: number;
};

export type QuestionRepository = {
	getQuestionImages: (query: ListImagesQuery) => Promise<QuestionImageRow[]>;
	getQuestions: (query: ListQuestionsQuery) => Promise<QuestionRow[]>;
	getSimilarQuestions: (query: SimilarQuestionsQuery) => Promise<SimilarQuestionRow[]>;
	countQuestions: () => Promise<{ total: number; essay: number }>;
	getQuestionById: (id: number) => Promise<QuestionRow | undefined>;
	getChoiceById: (id: number) => Promise<ChoiceRow | undefined>;
	getChoicesByQuestionId: (questionId: number) => Promise<ChoiceRow[]>;
	getQuestionsWithChoicesByIds: (questionIds: number[]) => Promise<{ question: QuestionRow; choices: ChoiceRow[] }[]>;
	createQuestion: (data: QuestionInsertData) => Promise<QuestionRow | undefined>;
	createChoices: (rows: ChoiceInsertData[]) => Promise<void>;
	createChoice: (data: ChoiceInsertData) => Promise<ChoiceRow | undefined>;
	updateQuestion: (id: number, data: QuestionUpdateData) => Promise<QuestionRow | undefined>;
	updateChoice: (id: number, data: ChoiceUpdateData) => Promise<ChoiceRow | undefined>;
	updateChoices: (rows: Pick<ChoiceRow, "id" | "code" | "content" | "isCorrect">[]) => Promise<void>;
	deleteQuestion: (id: number) => Promise<QuestionRow | undefined>;
	deleteChoice: (id: number) => Promise<ChoiceRow | undefined>;
	deleteChoices: (ids: number[]) => Promise<void>;
	transaction: <T>(fn: (questionRepository: QuestionRepository) => Promise<T>) => Promise<T>;
};

export function createQuestionRepository(client: DbClient): QuestionRepository {
	return {
		async countQuestions(): Promise<{ total: number; essay: number }> {
			const [row] = await client
				.select({
					total: count(),
					essay: sql<number>`count(*) filter (where ${question.type} = 'essay')`.mapWith(Number),
				})
				.from(question);
			return { total: row?.total ?? 0, essay: row?.essay ?? 0 };
		},

		async getQuestions(query: ListQuestionsQuery): Promise<QuestionRow[]> {
			return await client
				.select(questionColumns)
				.from(question)
				.where(
					and(
						query.cursorId !== undefined
							? query.backward
								? gt(question.id, query.cursorId)
								: lt(question.id, query.cursorId)
							: undefined,
						query.search ? ilike(question.content, `%${escapeLikePattern(query.search)}%`) : undefined,
						query.type ? eq(question.type, query.type) : undefined,
						query.tag
							? sql`EXISTS (
                                SELECT 1
                                FROM unnest(${question.tags}) AS tag
                                WHERE tag ILIKE ${`%${escapeLikePattern(query.tag)}%`}
                            )`
							: undefined,
						query.category ? sql`${query.category} = ANY(${question.tags})` : undefined,
						query.excludeIds && query.excludeIds.length > 0
							? sql`${question.id} NOT IN (${sql.join(
									query.excludeIds.map((id) => sql`${id}`),
									sql`, `,
								)})`
							: undefined,
					),
				)
				.orderBy(query.backward ? asc(question.id) : desc(question.id))
				.limit(query.limit + 1);
		},

		async getSimilarQuestions(query: SimilarQuestionsQuery): Promise<SimilarQuestionRow[]> {
			// Two questions with very different word counts cannot reach the minimum, so those rows skip the word comparison.
			// Both CTEs are materialized: inlined, Postgres would rebuild the draft's words for every row.
			const scored = sql`(
                WITH draft AS MATERIALIZED (
                    SELECT tsvector_to_array(to_tsvector('simple', ${query.text})) AS words
                ), overlap AS MATERIALIZED (
                    SELECT q.id,
                        length(q.content_words) + cardinality(draft.words) AS total,
                        length(q.content_words) - length(ts_delete(q.content_words, draft.words)) AS shared
                    FROM ${question} AS q
                    CROSS JOIN draft
                    WHERE cardinality(draft.words) >= ${query.minWords}
                        AND length(q.content_words) BETWEEN cardinality(draft.words) * ${query.minSimilarity}::float8
                            AND cardinality(draft.words) / ${query.minSimilarity}::float8
                )
                SELECT id, shared::float8 / (total - shared) AS similarity
                FROM overlap
            ) AS scored`;
			const similarity = sql<number>`scored.similarity`;

			return await client
				.select({
					id: question.id,
					preview: sql<string>`(
                        SELECT CASE WHEN length(content) > 160 THEN rtrim(left(content, 160)) || '…' ELSE content END
                        FROM (
                            SELECT COALESCE(string_agg(part #>> '{}', ' ' ORDER BY position), ${question.content}) AS content
                            FROM jsonb_path_query(${question.contentJson}, ${QUESTION_TEXT_PATH}::jsonpath)
                                WITH ORDINALITY AS t(part, position)
                        ) AS full_text
                    )`,
					similarity,
				})
				.from(question)
				.innerJoin(scored, sql`scored.id = ${question.id}`)
				.where(
					and(
						gte(similarity, query.minSimilarity),
						query.excludeId === undefined ? undefined : ne(question.id, query.excludeId),
					),
				)
				.orderBy(desc(similarity), desc(question.id))
				.limit(query.limit);
		},

		async getQuestionImages(query: ListImagesQuery): Promise<QuestionImageRow[]> {
			const search = query.search?.replaceAll(/[!%_]/g, "!$&");
			const searchCondition = search
				? sql`(gallery.url ILIKE ${`%${search}%`} ESCAPE '!' OR gallery.preview ILIKE ${`%${search}%`} ESCAPE '!')`
				: undefined;
			const cursorFilter =
				query.cursorId === undefined
					? sql``
					: query.backward
						? sql`AND (src #>> '{}') COLLATE "C" > ${query.cursorId}`
						: sql`AND (src #>> '{}') COLLATE "C" < ${query.cursorId}`;
			const urlDirection = query.backward ? sql`ASC` : sql`DESC`;
			const pageLimit = search ? sql`` : sql`LIMIT ${query.limit + 1}`;

			// Extract image URLs via jsonb_path_query instead of recursively walking every TipTap node,
			// push the cursor (and page limit when not searching) before preview extraction, and only
			// build previews for the winning question rows.
			const gallery = sql`(
                WITH image_refs AS (
                    SELECT ${question.id} AS question_id,
                        src #>> '{}' AS url
                    FROM ${question}
                    CROSS JOIN LATERAL (VALUES
                        (${question.contentJson}), (${question.discussionJson})
                    ) AS root(doc)
                    CROSS JOIN LATERAL jsonb_path_query(
                        root.doc,
                        'strict $.** ? (@.type == "image" && exists(@.attrs.src)).attrs.src'
                    ) AS src
                    WHERE jsonb_typeof(root.doc) = 'object'
                        AND jsonb_typeof(src) = 'string'
                        AND btrim(src #>> '{}') <> ''
                        ${cursorFilter}
                ), unique_images AS (
                    SELECT DISTINCT ON (url COLLATE "C") url, question_id
                    FROM image_refs
                    ORDER BY url COLLATE "C" ${urlDirection}, question_id DESC
                    ${pageLimit}
                )
                SELECT i.url, q.id AS question_id, q.created_at,
                    COALESCE(p.preview, CASE WHEN q.content_json IS NULL
                        OR q.content_json = 'null'::jsonb THEN q.content ELSE '' END, '') AS preview
                FROM unique_images AS i
                JOIN ${question} AS q ON q.id = i.question_id
                LEFT JOIN LATERAL (
                    SELECT string_agg(t.val #>> '{}', ' ' ORDER BY t.ord) AS preview
                    FROM jsonb_path_query(
                        q.content_json,
                        'strict $.** ? (@.type == "text" && exists(@.text)).text'
                    ) WITH ORDINALITY AS t(val, ord)
                    WHERE jsonb_typeof(q.content_json) = 'object'
                        AND jsonb_typeof(t.val) = 'string'
                ) AS p ON true
            ) AS gallery`;

			return await client
				.select({
					url: sql<string>`gallery.url`,
					questionId: sql<number>`gallery.question_id`.mapWith(Number),
					questionPreview: sql<string>`left(gallery.preview, 160)`,
					createdAt: sql<Date | null>`(extract(epoch FROM gallery.created_at) * 1000)::double precision`.mapWith({
						mapFromDriverValue: (value: unknown): Date | null =>
							value === null || value === undefined ? null : new Date(Number(value)),
					}),
				})
				.from(gallery)
				.where(searchCondition)
				.orderBy(sql`gallery.url COLLATE "C" ${urlDirection}`)
				.limit(query.limit + 1);
		},

		async getQuestionById(id: number): Promise<QuestionRow | undefined> {
			const [row] = await client.select(questionColumns).from(question).where(eq(question.id, id)).limit(1);
			return row;
		},

		async getChoiceById(id: number): Promise<ChoiceRow | undefined> {
			const [row] = await client.select().from(questionChoice).where(eq(questionChoice.id, id)).limit(1);
			return row;
		},

		async getChoicesByQuestionId(questionId: number): Promise<ChoiceRow[]> {
			return await client
				.select()
				.from(questionChoice)
				.where(eq(questionChoice.questionId, questionId))
				.orderBy(questionChoice.code);
		},

		async getQuestionsWithChoicesByIds(
			questionIds: number[],
		): Promise<{ question: QuestionRow; choices: ChoiceRow[] }[]> {
			if (questionIds.length === 0) return [];

			const rows = await client
				.select({ question: questionColumns, choice: questionChoice })
				.from(question)
				.leftJoin(questionChoice, eq(questionChoice.questionId, question.id))
				.where(inArray(question.id, questionIds))
				.orderBy(question.id, questionChoice.code);

			const byId = new Map<number, { question: QuestionRow; choices: ChoiceRow[] }>();
			for (const row of rows) {
				const entry = byId.get(row.question.id) ?? { question: row.question, choices: [] };
				if (row.choice) entry.choices.push(row.choice);
				byId.set(row.question.id, entry);
			}

			return [...byId.values()];
		},

		async createQuestion(data: QuestionInsertData): Promise<QuestionRow | undefined> {
			const [row] = await client.insert(question).values(data).returning();
			return row;
		},

		async createChoices(rows: ChoiceInsertData[]): Promise<void> {
			await client.insert(questionChoice).values(rows);
		},

		async createChoice(data: ChoiceInsertData): Promise<ChoiceRow | undefined> {
			const [row] = await client.insert(questionChoice).values(data).returning();
			return row;
		},

		async updateQuestion(id: number, data: QuestionUpdateData): Promise<QuestionRow | undefined> {
			const [row] = await client.update(question).set(data).where(eq(question.id, id)).returning();
			return row;
		},

		async updateChoice(id: number, data: ChoiceUpdateData): Promise<ChoiceRow | undefined> {
			const [row] = await client.update(questionChoice).set(data).where(eq(questionChoice.id, id)).returning();
			return row;
		},

		async updateChoices(rows: { id: number; code: string; content: string; isCorrect: boolean }[]): Promise<void> {
			if (rows.length === 0) return;
			const isUpdated = inArray(
				questionChoice.id,
				rows.map((row) => row.id),
			);
			// Codes are unique per question and checked row by row, so shifting D to C needs C to be free first.
			await client
				.update(questionChoice)
				.set({ code: sql`lower(${questionChoice.code})` })
				.where(isUpdated);
			const codeCase = sql.join(
				rows.map((row) => sql`WHEN ${questionChoice.id} = ${row.id} THEN ${row.code}`),
				sql` `,
			);
			const contentCase = sql.join(
				rows.map((row) => sql`WHEN ${questionChoice.id} = ${row.id} THEN ${row.content}`),
				sql` `,
			);
			const isCorrectCase = sql.join(
				rows.map((row) => sql`WHEN ${questionChoice.id} = ${row.id} THEN ${row.isCorrect}::boolean`),
				sql` `,
			);
			await client
				.update(questionChoice)
				.set({
					code: sql`CASE ${codeCase} END`,
					content: sql`CASE ${contentCase} END`,
					isCorrect: sql`CASE ${isCorrectCase} END`,
				})
				.where(isUpdated);
		},

		async deleteQuestion(id: number): Promise<QuestionRow | undefined> {
			const [row] = await client.delete(question).where(eq(question.id, id)).returning();
			return row;
		},

		async deleteChoice(id: number): Promise<ChoiceRow | undefined> {
			const [row] = await client.delete(questionChoice).where(eq(questionChoice.id, id)).returning();
			return row;
		},

		async deleteChoices(ids: number[]): Promise<void> {
			await client.delete(questionChoice).where(inArray(questionChoice.id, ids));
		},

		async transaction<T>(fn: (questionRepository: QuestionRepository) => Promise<T>): Promise<T> {
			return await client.transaction((tx) => fn(createQuestionRepository(tx)));
		},
	};
}

export type QuestionTryoutRepository = Pick<
	TryoutRepository,
	| "getAffectedTryoutIdsByQuestionId"
	| "getAffectedTryoutIdsByChoiceId"
	| "getRecalculationScoringDataByTryoutIds"
	| "updateBatchAttemptScores"
>;

export type QuestionTransaction = {
	questionRepository: QuestionRepository;
	tryoutRepository: QuestionTryoutRepository;
};

export const runQuestionTransaction = <T>(fn: (transaction: QuestionTransaction) => Promise<T>): Promise<T> =>
	db.transaction((tx) =>
		fn({
			questionRepository: createQuestionRepository(tx),
			tryoutRepository: createTryoutRepository(tx),
		}),
	);
