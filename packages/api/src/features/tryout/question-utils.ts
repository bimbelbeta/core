import type { QuestionType } from "@bimbelbeta/contract/common/enums";
import { readTiptapContent } from "@/lib/content-utils";
import type { ReviewQuestion, TryoutQuestion } from "@/types/question";

export type ActiveSubtestQuestionRow = {
	questionId: number;
	questionContent: string;
	questionContentJson: unknown;
	questionType: QuestionType;
	choiceId: number | null;
	choiceContent: string | null;
	choiceCode: string | null;
	userSelectedChoiceId: number | null;
	userSelectedChoiceIds: number[] | null;
	userEssayAnswer: string | null;
	userIsDoubtful: boolean | null;
};

export type SubtestQuestionRow = ActiveSubtestQuestionRow & {
	essayCorrectAnswer?: string | null;
	discussion: string;
	discussionJson: unknown;
	isCorrectChoice: boolean | null;
};

function buildBaseQuestion(row: ActiveSubtestQuestionRow) {
	return {
		id: row.questionId,
		content: readTiptapContent(row.questionContentJson, row.questionContent),
		type: row.questionType,
		userAnswer: {
			selectedChoiceId: row.userSelectedChoiceId,
			selectedChoiceIds: row.userSelectedChoiceIds,
			essayAnswer: row.userEssayAnswer,
			isDoubtful: row.userIsDoubtful ?? false,
		},
	};
}

function groupSubtestQuestions<
	TRow extends ActiveSubtestQuestionRow,
	TQuestion extends { choices: TChoice[] },
	TChoice,
>(rows: TRow[], createQuestion: (row: TRow) => TQuestion, createChoice: (row: TRow) => TChoice): TQuestion[] {
	const map = new Map<number, TQuestion>();
	for (const row of rows) {
		if (!map.has(row.questionId)) {
			map.set(row.questionId, createQuestion(row));
		}
		if (row.choiceId) {
			map.get(row.questionId)?.choices.push(createChoice(row));
		}
	}
	return Array.from(map.values());
}

export function flattenTryoutQuestions(rows: ActiveSubtestQuestionRow[]): TryoutQuestion[] {
	return groupSubtestQuestions(
		rows,
		(row) => ({ ...buildBaseQuestion(row), choices: [] }),
		(row) => ({
			id: row.choiceId!,
			content: row.choiceContent!,
			code: row.choiceCode!,
		}),
	);
}

export function flattenReviewQuestions(rows: SubtestQuestionRow[]): ReviewQuestion[] {
	return groupSubtestQuestions(
		rows,
		(row) => ({
			...buildBaseQuestion(row),
			discussion: readTiptapContent(row.discussionJson, row.discussion),
			essayCorrectAnswer: row.essayCorrectAnswer ?? null,
			choices: [],
		}),
		(row) => ({
			id: row.choiceId!,
			content: row.choiceContent!,
			code: row.choiceCode!,
			isCorrect: row.isCorrectChoice ?? false,
		}),
	);
}
