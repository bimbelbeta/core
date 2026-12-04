import type { DbClient } from "@bimbelbeta/db";
import { question, questionChoice } from "@bimbelbeta/db/schema/question";
import {
	tryout,
	tryoutAttempt,
	tryoutSubtest,
	tryoutSubtestAttempt,
	tryoutSubtestQuestion,
	tryoutUserAnswer,
} from "@bimbelbeta/db/schema/tryout";
import { and, eq, inArray, sql } from "drizzle-orm";
import { calcTotalScore, getScoreFromMap, scoreComplexChoice, scoreEssay, scoreMultipleChoice } from "./scoring";

const BATCH_UPDATE_CHUNK_SIZE = 500;

export function createTryoutScoringRepository(client: DbClient) {
	async function findAffectedTryoutIdsByQuestionId(questionId: number): Promise<number[]> {
		const rows = await client
			.selectDistinct({ tryoutId: tryoutSubtest.tryoutId })
			.from(tryoutSubtestQuestion)
			.innerJoin(tryoutSubtest, eq(tryoutSubtest.id, tryoutSubtestQuestion.subtestId))
			.where(eq(tryoutSubtestQuestion.questionId, questionId));
		return rows.map((row) => row.tryoutId);
	}

	async function findAffectedTryoutIdsByChoiceId(choiceId: number): Promise<number[]> {
		const rows = await client
			.selectDistinct({ tryoutId: tryoutSubtest.tryoutId })
			.from(questionChoice)
			.innerJoin(tryoutSubtestQuestion, eq(tryoutSubtestQuestion.questionId, questionChoice.questionId))
			.innerJoin(tryoutSubtest, eq(tryoutSubtest.id, tryoutSubtestQuestion.subtestId))
			.where(eq(questionChoice.id, choiceId));
		return rows.map((row) => row.tryoutId);
	}

	async function findTryoutIdBySubtestId(subtestId: number): Promise<number | undefined> {
		const [row] = await client
			.select({ tryoutId: tryoutSubtest.tryoutId })
			.from(tryoutSubtest)
			.where(eq(tryoutSubtest.id, subtestId))
			.limit(1);
		return row?.tryoutId;
	}

	async function recalculateForTryouts(tryoutIds: number[]): Promise<void> {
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
		findAffectedTryoutIdsByQuestionId,
		findAffectedTryoutIdsByChoiceId,
		findTryoutIdBySubtestId,
		recalculateForTryouts,
	};
}

export type TryoutScoringRepository = ReturnType<typeof createTryoutScoringRepository>;
