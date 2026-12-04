import type { TryoutCategory } from "@bimbelbeta/contract/common/enums";

export interface SubtestScoreResult {
	subtestAttemptId: number;
	subtestId: number;
	score: number;
	correct: number;
	total: number;
}

export interface TryoutScoreResult {
	subtests: SubtestScoreResult[];
	totalScore: number;
}

export function isTkaCategory(category: TryoutCategory): boolean {
	return category === "sd" || category === "smp" || category === "sma";
}

export function getScoreFromMap(
	scoringMap: Record<string, number> | null | undefined,
	correctCount: number,
	totalCount: number,
	category: TryoutCategory = "utbk",
): number {
	if (isTkaCategory(category)) {
		if (totalCount === 0) return 0;
		return Math.round((correctCount / totalCount) * 100 * 100) / 100;
	}
	const mappedScore = scoringMap?.[correctCount.toString()];
	if (mappedScore !== undefined) {
		return mappedScore;
	}
	if (totalCount === 0) return 0;
	return Math.round((correctCount / totalCount) * 1000);
}

export function scoreMultipleChoice(isCorrect: boolean | null | undefined): boolean {
	return !!isCorrect;
}

export function scoreComplexChoice(selectedIds: number[], choices: Array<{ id: number; isCorrect: boolean }>): boolean {
	const correctChoiceIds = choices.filter((c) => c.isCorrect).map((c) => c.id);
	if (correctChoiceIds.length === 0) return false;
	const validChoiceIds = new Set(choices.map((c) => c.id));
	const filteredSelectedIds = selectedIds.filter((id) => validChoiceIds.has(id));
	const selectedIncorrectChoices = filteredSelectedIds.filter((id) => !correctChoiceIds.includes(id));
	const allCorrectSelected = correctChoiceIds.every((id) => filteredSelectedIds.includes(id));
	const noIncorrectSelected = selectedIncorrectChoices.length === 0;
	return allCorrectSelected && noIncorrectSelected;
}

export function scoreEssay(userAnswer: string | null | undefined, correctAnswer: string | null | undefined): boolean {
	const userEssay = userAnswer?.trim().toLowerCase() ?? "";
	const correctEssay = correctAnswer?.trim().toLowerCase() ?? "";
	return !!(userEssay && correctEssay && userEssay === correctEssay);
}

export function calcTotalScore(scores: number[], category: TryoutCategory = "utbk"): number {
	if (scores.length === 0) return 0;
	const average = scores.reduce((sum, s) => sum + s, 0) / scores.length;
	if (isTkaCategory(category)) {
		return Math.round(average * 100) / 100;
	}
	return Math.round(average);
}

export interface SubtestMaxScoreInput {
	scoringMap: Record<string, number> | null | undefined;
	questionCount: number;
}

export function calcTryoutMaxScore(subtests: SubtestMaxScoreInput[], category: TryoutCategory = "utbk"): number {
	const activeSubtests = subtests.filter((subtest) => subtest.questionCount > 0);
	if (activeSubtests.length === 0) return 0;
	if (isTkaCategory(category)) return 100;
	return calcTotalScore(
		activeSubtests.map((subtest) =>
			getScoreFromMap(subtest.scoringMap, subtest.questionCount, subtest.questionCount, category),
		),
		category,
	);
}
