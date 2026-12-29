import type { BodyOutputs } from "@/lib/orpc";
import { isAnswered } from "./answers";

type ReviewQuestion = BodyOutputs["tryout"]["review"]["questions"][number];

export type ReviewQuestionData = Pick<
	ReviewQuestion,
	"type" | "content" | "discussion" | "essayCorrectAnswer" | "choices"
> & {
	userAnswer: Pick<ReviewQuestion["userAnswer"], "selectedChoiceId" | "selectedChoiceIds" | "essayAnswer"> & {
		isDoubtful?: boolean;
	};
};

export type ReviewStatus = "correct" | "wrong" | "unanswered";
export type ReviewFilter = "all" | "wrong" | "unanswered" | "doubtful" | "correct";

export type ReviewCounts = {
	all: number;
	wrong: number;
	unanswered: number;
	doubtful: number;
	correct: number;
};

function normalizeEssay(answer: string | null) {
	return answer?.trim().toLowerCase() ?? "";
}

export function isAnsweredCorrectly(question: ReviewQuestionData) {
	const correctChoiceIds = question.choices.filter((choice) => choice.isCorrect).map((choice) => choice.id);

	if (question.type === "essay") {
		const answer = normalizeEssay(question.userAnswer.essayAnswer);
		return answer.length > 0 && answer === normalizeEssay(question.essayCorrectAnswer);
	}

	if (question.type === "multiple_choice_complex") {
		const selectedChoiceIds = new Set(question.userAnswer.selectedChoiceIds ?? []);
		return (
			correctChoiceIds.length > 0 &&
			selectedChoiceIds.size === correctChoiceIds.length &&
			correctChoiceIds.every((id) => selectedChoiceIds.has(id))
		);
	}

	return (
		question.userAnswer.selectedChoiceId !== null && correctChoiceIds.includes(question.userAnswer.selectedChoiceId)
	);
}

export function classifyReviewStatus(question: ReviewQuestionData): ReviewStatus {
	if (!isAnswered({ ...question.userAnswer, isDoubtful: question.userAnswer.isDoubtful ?? false })) {
		return "unanswered";
	}
	return isAnsweredCorrectly(question) ? "correct" : "wrong";
}

export function matchesReviewFilter(question: ReviewQuestionData, status: ReviewStatus, filter: ReviewFilter) {
	if (filter === "all") return true;
	if (filter === "doubtful") return Boolean(question.userAnswer.isDoubtful);
	return status === filter;
}

export function getReviewCounts(
	entries: readonly { question: ReviewQuestionData; status: ReviewStatus }[],
): ReviewCounts {
	const counts: ReviewCounts = {
		all: entries.length,
		wrong: 0,
		unanswered: 0,
		doubtful: 0,
		correct: 0,
	};

	for (const entry of entries) {
		counts[entry.status] += 1;
		if (entry.question.userAnswer.isDoubtful) counts.doubtful += 1;
	}

	return counts;
}
