import type { QuestionType } from "@bimbelbeta/contract/common/enums";
import type { DbClient } from "@bimbelbeta/db";
import { question, questionChoice } from "@bimbelbeta/db/schema/question";
import {
	tryoutAttempt,
	tryoutSubtest,
	tryoutSubtestAttempt,
	tryoutSubtestQuestion,
	tryoutUserAnswer,
} from "@bimbelbeta/db/schema/tryout";
import { eq, inArray, sql } from "drizzle-orm";
import type { SubtestAttemptRow, SubtestRow } from "./repository";
import type { SubtestMaxScoreInput, TryoutScoreResult } from "./scoring";

export type ScoringAnswerRow = {
	questionId: number;
	selectedChoiceId: number | null;
	selectedChoiceIds: number[] | null;
	essayAnswer: string | null;
	selectedChoiceCorrect: boolean | null;
};

export type SubtestScoringInput = SubtestMaxScoreInput & { tryoutId: number };

export type SubtestQuestionForScoring = {
	subtestId: number;
	questionId: number;
	type: QuestionType;
	essayCorrectAnswer: string | null;
};

export function createScoringRepository(client: DbClient) {
	async function listSubtestAttemptScoreInputs(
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

	async function listSubtestScoringInputs(tryoutIds: number[]): Promise<SubtestScoringInput[]> {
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

	async function listAnswersWithSelectedChoice(attemptId: number): Promise<ScoringAnswerRow[]> {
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

	async function listSubtestQuestionsForScoring(subtestIds: number[]): Promise<SubtestQuestionForScoring[]> {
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

	async function listChoiceCorrectness(
		questionIds: number[],
	): Promise<Array<{ questionId: number; id: number; isCorrect: boolean }>> {
		if (questionIds.length === 0) return [];
		return client
			.select({ questionId: questionChoice.questionId, id: questionChoice.id, isCorrect: questionChoice.isCorrect })
			.from(questionChoice)
			.where(inArray(questionChoice.questionId, questionIds));
	}

	async function saveScores(attemptId: number, scores: TryoutScoreResult): Promise<void> {
		if (scores.subtests.length > 0) {
			const caseExpr = sql.join(
				scores.subtests.map(
					(s) => sql`WHEN ${tryoutSubtestAttempt.id} = ${s.subtestAttemptId} THEN ${s.score}::numeric`,
				),
				sql` `,
			);
			const ids = scores.subtests.map((s) => s.subtestAttemptId);
			await client
				.update(tryoutSubtestAttempt)
				.set({ score: sql`CASE ${caseExpr} END` })
				.where(inArray(tryoutSubtestAttempt.id, ids));
		}
		await client.update(tryoutAttempt).set({ score: scores.totalScore }).where(eq(tryoutAttempt.id, attemptId));
	}

	return {
		listSubtestAttemptScoreInputs,
		listSubtestScoringInputs,
		listAnswersWithSelectedChoice,
		listSubtestQuestionsForScoring,
		listChoiceCorrectness,
		saveScores,
	};
}

export type ScoringRepository = ReturnType<typeof createScoringRepository>;
