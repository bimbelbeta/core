export const MAX_SCORE = 1000;

export function isValidScore(value: string) {
	const score = Number(value);
	return score >= 0 && score <= MAX_SCORE;
}
