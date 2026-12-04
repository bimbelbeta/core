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
import { and, asc, eq, inArray, sql } from "drizzle-orm";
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

export type ExportSubtestScoreRow = {
	tryoutAttemptId: number;
	subtestId: number;
	score: number | null;
	correctCount: number;
	questionCount: number;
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
		if (tryoutIds.length === 0) return [];
		const questionCount =
			sql<number>`(select count(*) from ${tryoutSubtestQuestion} where ${tryoutSubtestQuestion.subtestId} = ${tryoutSubtest.id})`.mapWith(
				Number,
			);
		return client
			.select({ tryoutId: tryoutSubtest.tryoutId, scoringMap: tryoutSubtest.scoringMap, questionCount })
			.from(tryoutSubtest)
			.where(inArray(tryoutSubtest.tryoutId, tryoutIds));
	}

	async function listAnswersWithSelectedChoice(attemptId: number): Promise<ScoringAnswerRow[]> {
		const rows = await client.query.tryoutUserAnswer.findMany({
			where: { attemptId: { eq: attemptId } },
			with: { selectedChoice: { columns: { isCorrect: true } } },
		});
		return rows.map((row) => ({
			questionId: row.questionId,
			selectedChoiceId: row.selectedChoiceId,
			selectedChoiceIds: row.selectedChoiceIds,
			essayAnswer: row.essayAnswer,
			selectedChoiceCorrect: row.selectedChoice ? row.selectedChoice.isCorrect : null,
		}));
	}

	async function listSubtestQuestionPairs(
		subtestIds: number[],
	): Promise<Array<{ subtestId: number; questionId: number }>> {
		return client
			.select({ subtestId: tryoutSubtestQuestion.subtestId, questionId: tryoutSubtestQuestion.questionId })
			.from(tryoutSubtestQuestion)
			.where(inArray(tryoutSubtestQuestion.subtestId, subtestIds));
	}

	async function listQuestionsForScoring(
		questionIds: number[],
	): Promise<Array<{ id: number; type: QuestionType; essayCorrectAnswer: string | null }>> {
		return client
			.select({ id: question.id, type: question.type, essayCorrectAnswer: question.essayCorrectAnswer })
			.from(question)
			.where(inArray(question.id, questionIds));
	}

	async function listChoiceCorrectness(
		questionIds: number[],
	): Promise<Array<{ questionId: number; id: number; isCorrect: boolean }>> {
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

	async function listExportSubtestScores(tryoutAttemptIds: number[]): Promise<ExportSubtestScoreRow[]> {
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

	return {
		listSubtestAttemptScoreInputs,
		listSubtestScoringInputs,
		listAnswersWithSelectedChoice,
		listSubtestQuestionPairs,
		listQuestionsForScoring,
		listChoiceCorrectness,
		saveScores,
		listExportSubtestScores,
	};
}

export type ScoringRepository = ReturnType<typeof createScoringRepository>;
