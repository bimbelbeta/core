import type { TryoutLevel } from "@bimbelbeta/contract/common/enums";
import type { BodyOutputs } from "@/lib/orpc";

export type { TryoutLevel };

export const SCORE_SCALE = { utbk: 1000, tka: 100 } as const;

const DECIMAL_FACTOR = { utbk: 1, tka: 100 } as const;

function roundScore(score: number, level: TryoutLevel) {
	return Math.round(score * DECIMAL_FACTOR[level]) / DECIMAL_FACTOR[level];
}

/** TL;DR: only first attempts count, oldest first, rescaled because a tryout's own maximum can differ from the level's. */
export function getOfficialScores(history: BodyOutputs["tryout"]["history"], level: TryoutLevel) {
	return history
		.flatMap((attempt) => {
			const isInLevel = (attempt.tryout.category === "utbk") === (level === "utbk");
			if (!isInLevel || attempt.attemptNumber !== 1 || attempt.score === null || attempt.maxScore <= 0) return [];
			return [
				{
					attemptId: attempt.id,
					title: attempt.tryout.title,
					date: new Date(attempt.completedAt ?? attempt.startedAt),
					score: roundScore((attempt.score / attempt.maxScore) * SCORE_SCALE[level], level),
				},
			];
		})
		.sort((left, right) => left.date.getTime() - right.date.getTime());
}

export function getAverageScore(scores: { score: number }[], level: TryoutLevel) {
	if (scores.length === 0) return null;
	return roundScore(scores.reduce((sum, { score }) => sum + score, 0) / scores.length, level);
}
