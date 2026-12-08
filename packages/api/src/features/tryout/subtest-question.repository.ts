import type { QuestionType } from "@bimbelbeta/contract/common/enums";
import type { DbClient } from "@bimbelbeta/db";
import { question } from "@bimbelbeta/db/schema/question";
import { tryoutSubtestQuestion } from "@bimbelbeta/db/schema/tryout";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { SubtestQuestionInsert, TryoutSubtestQuestionRow } from "./repository";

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
	async function listSubtestQuestions(subtestId: number): Promise<AdminSubtestQuestion[]> {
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

	async function findSubtestQuestion(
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

	async function listSubtestQuestionIds(subtestId: number): Promise<Array<{ questionId: number }>> {
		return client
			.select({ questionId: tryoutSubtestQuestion.questionId })
			.from(tryoutSubtestQuestion)
			.where(eq(tryoutSubtestQuestion.subtestId, subtestId));
	}

	async function maxQuestionOrder(subtestId: number): Promise<number | null> {
		const [row] = await client
			.select({ maxOrder: sql<number | null>`max(${tryoutSubtestQuestion.order})` })
			.from(tryoutSubtestQuestion)
			.where(eq(tryoutSubtestQuestion.subtestId, subtestId));
		return row?.maxOrder ?? null;
	}

	async function insertSubtestQuestion(values: SubtestQuestionInsert): Promise<void> {
		await client.insert(tryoutSubtestQuestion).values(values);
	}

	async function insertSubtestQuestions(values: SubtestQuestionInsert[]): Promise<void> {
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

	async function deleteSubtestQuestion(subtestId: number, questionId: number): Promise<TryoutSubtestQuestionRow[]> {
		return client
			.delete(tryoutSubtestQuestion)
			.where(and(eq(tryoutSubtestQuestion.questionId, questionId), eq(tryoutSubtestQuestion.subtestId, subtestId)))
			.returning();
	}

	return {
		listSubtestQuestions,
		findSubtestQuestion,
		listSubtestQuestionIds,
		maxQuestionOrder,
		insertSubtestQuestion,
		insertSubtestQuestions,
		updateSubtestQuestionOrder,
		deleteSubtestQuestions,
		deleteSubtestQuestion,
	};
}

export type SubtestQuestionRepository = ReturnType<typeof createSubtestQuestionRepository>;
