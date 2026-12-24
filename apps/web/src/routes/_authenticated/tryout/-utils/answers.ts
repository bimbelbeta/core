import type { BodyInputs, BodyOutputs } from "@/lib/orpc";

type TryoutAttempt = BodyOutputs["tryout"]["find"];
export type TryoutQuestion = NonNullable<TryoutAttempt["currentSubtest"]>["questions"][number];
export type UserAnswer = TryoutQuestion["userAnswer"];
export type SaveAnswerInput = BodyInputs["tryout"]["saveAnswer"];

export function applyAnswer(userAnswer: UserAnswer, input: SaveAnswerInput): UserAnswer {
	return {
		...userAnswer,
		selectedChoiceId: input.answerType === "choice" ? input.selectedChoiceId : null,
		selectedChoiceIds: input.answerType === "complex" ? input.selectedChoiceIds : null,
		essayAnswer: input.answerType === "essay" ? input.essayAnswer : null,
	};
}

/** Identifies an answer's content, so two answers can be compared. */
export function answerKey({ selectedChoiceId, selectedChoiceIds, essayAnswer }: UserAnswer) {
	return JSON.stringify([selectedChoiceId, selectedChoiceIds, essayAnswer]);
}

export function isAnswered({ selectedChoiceId, selectedChoiceIds, essayAnswer }: UserAnswer) {
	return selectedChoiceId !== null || (selectedChoiceIds?.length ?? 0) > 0 || (essayAnswer?.trim().length ?? 0) > 0;
}

export function updateUserAnswer(
	attempt: TryoutAttempt | undefined,
	questionId: number,
	update: (userAnswer: UserAnswer) => UserAnswer,
): TryoutAttempt | undefined {
	if (!attempt?.currentSubtest) return attempt;
	return {
		...attempt,
		currentSubtest: {
			...attempt.currentSubtest,
			questions: attempt.currentSubtest.questions.map((question) =>
				question.id === questionId ? { ...question, userAnswer: update(question.userAnswer) } : question,
			),
		},
	};
}
