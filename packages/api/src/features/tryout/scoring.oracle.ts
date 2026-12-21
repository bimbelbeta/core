/**
 * This oracle owns tryout question and subtest scoring promises, checked on the
 * boolean correctness and integer scores returned by each scoring function. It
 * owns `src/features/tryout/domain.ts#getScoreFromMap`,
 * `src/features/tryout/domain.ts#scoreMultipleChoice`,
 * `src/features/tryout/domain.ts#scoreComplexChoice`,
 * `src/features/tryout/domain.ts#scoreEssay`,
 * `src/features/tryout/domain.ts#calcTotalScore`,
 * `src/features/tryout/domain.ts#calcTryoutMaxScore`,
 * `src/features/tryout/domain.ts#scoreAttempt`, and
 * `src/features/tryout/domain.ts#computeRecalculatedScores`.
 *
 * ```ts
 * getScoreFromMap(map, 3, 5)           // → map["3"] if present, else round((3/5)*1000)
 * scoreMultipleChoice(true)            // → true iff isCorrect === true
 * scoreComplexChoice([1, 2], choices)  // → true iff non-empty correct set matches selectedIds set
 * scoreEssay("  Abc ", "abc")          // → true iff trimmed non-empty strings match case-insensitively
 * calcTotalScore([500, 750, 250])      // → 500 (rounded mean, order-independent, 0 if empty)
 * calcTryoutMaxScore(subtests)         // → calcTotalScore of full-correct scores for questionCount > 0
 * scoreAttempt(input)                  // → subtest scores + totalScore matching computeRecalculatedScores
 * ```
 *
 * Why does `scoreComplexChoice([], [{ id: 1, isCorrect: false }])` return
 * `true` if a naive `.every()` check omits the non-empty guard? An empty answer
 * key makes `.every()` vacuously true, awarding full credit to a blank answer.
 *
 * Three moving parts govern scoring: exact set equality for complex choices
 * (requiring at least one correct choice), trimmed case-insensitive equality
 * for non-empty essays, and `scoringMap` lookup with a 0–1000 linear fallback
 * averaged across non-empty subtests.
 *
 * Laws:
 * - For every `scoringMap` and counts `0 <= correctCount <= totalCount`,
 *   `getScoreFromMap(scoringMap, correctCount, totalCount)` returns
 *   `scoringMap[String(correctCount)]` when defined, `0` when `totalCount === 0`
 *   and unmapped, and `Math.round((correctCount / totalCount) * 1000)`
 *   otherwise (`scoring.test.ts:11-51`; Decision by sultandevin, 2026-12-08).
 * - For every `isCorrect` in `boolean | null | undefined`,
 *   `scoreMultipleChoice(isCorrect)` is `true` iff `isCorrect === true`
 *   (`scoring.test.ts:53-66`; Decision by sultandevin, 2026-12-08).
 * - For every `selectedIds` and `choices`, `scoreComplexChoice(selectedIds, choices)`
 *   is `true` iff at least one choice has `isCorrect === true` and the unique
 *   set of `selectedIds` equals the set of correct choice IDs
 *   (`scoring.test.ts:68-103`; Decision by sultandevin, 2026-12-08).
 * - For every `userAnswer` and `correctAnswer`, `scoreEssay` is `true` iff both
 *   are non-empty after `.trim()` and equal after `.toLowerCase()`
 *   (`scoring.test.ts:105-133`; Decision by sultandevin, 2026-12-08).
 * - For every array of finite scores `S`, `calcTotalScore(S)` is `0` when empty,
 *   else `Math.round(sum(S) / S.length)`, invariant to permutation and within
 *   `[min(S), max(S)]` (`scoring.test.ts:167-183`; Decision by sultandevin, 2026-12-08).
 * - For every list of subtests, `calcTryoutMaxScore(subtests)` averages
 *   `getScoreFromMap(s.scoringMap, s.questionCount, s.questionCount)` over
 *   subtests with `questionCount > 0` (`scoring.test.ts:135-165`; Decision by
 *   sultandevin, 2026-12-08).
 * - For every attempt across UTBK and TKA categories, subtests (including empty
 *   and unattempted subtests), questions, choices, and answers, `scoreAttempt`
 *   scores each attempted subtest (`0` when empty, else mapped/linear/TKA score
 *   of its correct answers) and averages all non-empty subtests (counting
 *   unattempted non-empty subtests as `0`), and `computeRecalculatedScores`
 *   produces the exact same subtest and attempt scores (Issue #231).
 *
 * The model computes every expected boolean and integer independently from set
 * equality, string normalization, and arithmetic mean. Drivers wrap calls to
 * record any unexpected exception as an `"error"` observation.
 *
 * Limits:
 * - `getScoreFromMap` assumes callers pass `0 <= correctCount <= totalCount`.
 */

import type { QuestionType, TryoutCategory } from "@bimbelbeta/contract/common/enums";
import { differs, oracleProperty, pass, violation } from "@tanstack/oracles";
import type { Observation } from "@tanstack/oracles";
import fc from "fast-check";
import {
	calcTotalScore,
	calcTryoutMaxScore,
	computeRecalculatedScores,
	getScoreFromMap,
	isTkaCategory,
	scoreAttempt,
	scoreComplexChoice,
	scoreEssay,
	scoreMultipleChoice,
} from "./domain";
import type { RecalculationScoringData, ScoringAnswer, ScoringQuestion, SubtestMaxScoreInput } from "./domain";

function findObservation(observations: readonly Observation[], checkpoint: string) {
	return observations.find((observation) => observation.checkpoint === checkpoint)?.value;
}

function runSafely(observe: (checkpoint: string, value: unknown) => void, fn: () => void) {
	try {
		fn();
	} catch (error) {
		observe("error", error instanceof Error ? `${error.name}: ${error.message}` : String(error));
	}
}

function checkNoError(observations: readonly Observation[], law: string) {
	const err = findObservation(observations, "error");
	if (err !== undefined) {
		// eslint-disable-next-line typescript/no-base-to-string -- the observed error is reported as-is
		return violation("error", `production threw: ${String(err)}`, law, { actual: err, expected: undefined });
	}
	return undefined;
}

function modelScoreFromMap(
	scoringMap: Record<string, number> | null | undefined,
	correctCount: number,
	totalCount: number,
) {
	if (scoringMap && Object.hasOwn(scoringMap, String(correctCount))) {
		const mapped = scoringMap[String(correctCount)];
		if (mapped !== undefined) return mapped;
	}
	if (totalCount === 0) return 0;
	return Math.round((correctCount / totalCount) * 1000);
}

type ScoreMapHistory = {
	mapKind: "null" | "undefined" | "record";
	entries: { key: number; score: number }[];
	totalCount: number;
	correctOffset: number;
};

const scoreMapHistoryArb: fc.Arbitrary<ScoreMapHistory> = fc.record({
	mapKind: fc.constantFrom("null", "undefined", "record"),
	entries: fc.array(
		fc.record({
			key: fc.integer({ min: 0, max: 30 }),
			score: fc.integer({ min: 0, max: 1000 }),
		}),
		{ minLength: 0, maxLength: 8 },
	),
	totalCount: fc.integer({ min: 0, max: 30 }),
	correctOffset: fc.integer({ min: 0, max: 30 }),
});

oracleProperty({
	id: "scoring/map-precedence-and-linear-fallback",
	owns: ["src/features/tryout/domain.ts#getScoreFromMap"],
	law: {
		statement:
			"For every scoringMap and counts 0 <= correctCount <= totalCount, getScoreFromMap returns scoringMap[String(correctCount)] when defined, 0 when totalCount === 0 and unmapped, and Math.round((correctCount / totalCount) * 1000) otherwise.",
		authority: "packages/api/src/features/tryout/scoring.test.ts:11-51; Decision by sultandevin, 2026-12-08",
		limits: "Assumes 0 <= correctCount <= totalCount.",
	},
	histories: {
		arbitrary: scoreMapHistoryArb,
		states: ["mapped-hit", "mapped-zero-value", "unmapped-linear", "zero-total"],
		runs: 120,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "mapped-hit",
				enters: ["mapped-hit"],
				build: (base): ScoreMapHistory => ({
					...base,
					mapKind: "record",
					entries: [{ key: 3, score: 450 }],
					totalCount: 5,
					correctOffset: 3,
				}),
			},
			{
				name: "mapped-zero-value",
				enters: ["mapped-zero-value"],
				build: (base): ScoreMapHistory => ({
					...base,
					mapKind: "record",
					entries: [{ key: 2, score: 0 }],
					totalCount: 5,
					correctOffset: 2,
				}),
			},
			{
				name: "unmapped-linear",
				enters: ["unmapped-linear"],
				build: (base): ScoreMapHistory => ({
					...base,
					mapKind: "null",
					totalCount: 3,
					correctOffset: 2,
				}),
			},
			{
				name: "zero-total",
				enters: ["zero-total"],
				build: (base): ScoreMapHistory => ({
					...base,
					mapKind: "undefined",
					totalCount: 0,
					correctOffset: 0,
				}),
			},
		],
	},
	resolve: (history) => {
		const correctCount = history.totalCount === 0 ? 0 : history.correctOffset % (history.totalCount + 1);
		const scoringMap =
			history.mapKind === "null"
				? null
				: history.mapKind === "undefined"
					? undefined
					: Object.fromEntries(history.entries.map((entry) => [String(entry.key), entry.score]));
		return { scoringMap, correctCount, totalCount: history.totalCount };
	},
	model: (plan) => modelScoreFromMap(plan.scoringMap, plan.correctCount, plan.totalCount),
	driver: (plan, observe) => {
		const mappedValue =
			plan.scoringMap !== null &&
			plan.scoringMap !== undefined &&
			Object.hasOwn(plan.scoringMap, String(plan.correctCount))
				? plan.scoringMap[String(plan.correctCount)]
				: undefined;
		if (mappedValue !== undefined) {
			observe("reach", mappedValue === 0 ? "mapped-zero-value" : "mapped-hit");
		} else if (plan.totalCount === 0) {
			observe("reach", "zero-total");
		} else {
			observe("reach", "unmapped-linear");
		}
		runSafely(observe, () => {
			observe("score", getScoreFromMap(plan.scoringMap, plan.correctCount, plan.totalCount));
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "map-precedence-and-linear-fallback") ??
		differs("score", "map-precedence-and-linear-fallback", findObservation(observations, "score"), expected) ??
		pass,
	calibrations: [
		{
			name: "off-by-one-score",
			law: "map-precedence-and-linear-fallback",
			history: { constructed: "mapped-hit" },
			corrupt: (trace) =>
				trace.map((observation) =>
					observation.checkpoint === "score" ? { ...observation, value: Number(observation.value) + 1 } : observation,
				),
		},
	],
});

oracleProperty({
	id: "scoring/multiple-choice-truthiness",
	owns: ["src/features/tryout/domain.ts#scoreMultipleChoice"],
	law: {
		statement:
			"For every isCorrect in boolean | null | undefined, scoreMultipleChoice(isCorrect) is true iff isCorrect === true.",
		authority: "packages/api/src/features/tryout/scoring.test.ts:53-66; Decision by sultandevin, 2026-12-08",
		limits: "Covers all four domain values: true, false, null, undefined.",
	},
	histories: {
		enumerated: [true, false, null, undefined] as const,
		states: ["true", "false", "null", "undefined"],
	},
	model: (value) => value === true,
	driver: (value, observe) => {
		observe("reach", String(value));
		runSafely(observe, () => {
			observe("result", scoreMultipleChoice(value));
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "multiple-choice-truthiness") ??
		differs("result", "multiple-choice-truthiness", findObservation(observations, "result"), expected) ??
		pass,
	calibrations: [
		{
			name: "inverted-mc-result",
			law: "multiple-choice-truthiness",
			history: { enumerated: 0 },
			corrupt: (trace) =>
				trace.map((observation) =>
					observation.checkpoint === "result" ? { ...observation, value: !observation.value } : observation,
				),
		},
	],
});

type ComplexChoiceHistory = {
	choiceFlags: boolean[];
	selectedIds: number[];
};

const complexChoiceHistoryArb: fc.Arbitrary<ComplexChoiceHistory> = fc.record({
	choiceFlags: fc.array(fc.boolean(), { minLength: 0, maxLength: 6 }),
	selectedIds: fc.array(fc.integer({ min: 1, max: 7 }), { minLength: 0, maxLength: 8 }),
});

oracleProperty({
	id: "scoring/complex-choice-exact-set",
	owns: ["src/features/tryout/domain.ts#scoreComplexChoice"],
	law: {
		statement:
			"For every selectedIds and choices, scoreComplexChoice(selectedIds, choices) is true iff at least one choice has isCorrect === true and the unique set of selectedIds equals the set of correct choice IDs.",
		authority: "packages/api/src/features/tryout/scoring.test.ts:68-103; Decision by sultandevin, 2026-12-08",
		limits: "Covers choice lists of length 0..6 and arbitrary selected IDs including duplicates and unknown IDs.",
	},
	histories: {
		arbitrary: complexChoiceHistoryArb,
		states: ["exact-match", "missing-correct", "extra-incorrect", "zero-correct-empty-selection"],
		runs: 150,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "exact-match",
				enters: ["exact-match"],
				build: (): ComplexChoiceHistory => ({
					choiceFlags: [true, true, false, false],
					selectedIds: [2, 1],
				}),
			},
			{
				name: "missing-correct",
				enters: ["missing-correct"],
				build: (): ComplexChoiceHistory => ({
					choiceFlags: [true, true, false],
					selectedIds: [1],
				}),
			},
			{
				name: "extra-incorrect",
				enters: ["extra-incorrect"],
				build: (): ComplexChoiceHistory => ({
					choiceFlags: [true, false],
					selectedIds: [1, 2],
				}),
			},
			{
				name: "zero-correct-empty-selection",
				enters: ["zero-correct-empty-selection"],
				build: (): ComplexChoiceHistory => ({
					choiceFlags: [false, false],
					selectedIds: [],
				}),
			},
		],
	},
	resolve: (history) => {
		const choices = history.choiceFlags.map((isCorrect, index) => ({ id: index + 1, isCorrect }));
		return { choices, selectedIds: history.selectedIds };
	},
	model: (plan) => {
		const correctSet = new Set(plan.choices.filter((choice) => choice.isCorrect).map((choice) => choice.id));
		if (correctSet.size === 0) return false;
		const selectedSet = new Set(plan.selectedIds);
		if (selectedSet.size !== correctSet.size) return false;
		for (const id of correctSet) {
			if (!selectedSet.has(id)) return false;
		}
		return true;
	},
	driver: (plan, observe) => {
		const correctSet = new Set(plan.choices.filter((choice) => choice.isCorrect).map((choice) => choice.id));
		const selectedSet = new Set(plan.selectedIds);
		if (correctSet.size === 0 && selectedSet.size === 0) {
			observe("reach", "zero-correct-empty-selection");
		} else {
			const hasExtra = [...selectedSet].some((id) => !correctSet.has(id));
			const hasAll = [...correctSet].every((id) => selectedSet.has(id));
			if (hasAll && !hasExtra && correctSet.size > 0) observe("reach", "exact-match");
			else if (hasExtra) observe("reach", "extra-incorrect");
			else observe("reach", "missing-correct");
		}
		runSafely(observe, () => {
			observe("result", scoreComplexChoice(plan.selectedIds, plan.choices));
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "complex-choice-exact-set") ??
		differs("result", "complex-choice-exact-set", findObservation(observations, "result"), expected) ??
		pass,
	calibrations: [
		{
			name: "flipped-complex-result",
			law: "complex-choice-exact-set",
			history: { constructed: "exact-match" },
			corrupt: (trace) =>
				trace.map((observation) =>
					observation.checkpoint === "result" ? { ...observation, value: !observation.value } : observation,
				),
		},
	],
});

type EssayHistory = {
	userKind: "string" | "null" | "undefined";
	correctKind: "string" | "null" | "undefined";
	userText: string;
	correctText: string;
};

const essayHistoryArb: fc.Arbitrary<EssayHistory> = fc.record({
	userKind: fc.constantFrom("string", "null", "undefined"),
	correctKind: fc.constantFrom("string", "null", "undefined"),
	userText: fc.string({ minLength: 0, maxLength: 24 }),
	correctText: fc.string({ minLength: 0, maxLength: 24 }),
});

oracleProperty({
	id: "scoring/essay-trimmed-case-insensitive",
	owns: ["src/features/tryout/domain.ts#scoreEssay"],
	law: {
		statement:
			"For every userAnswer and correctAnswer, scoreEssay(userAnswer, correctAnswer) is true iff both are non-empty after trim() and equal after toLowerCase(), and is symmetric in both arguments.",
		authority: "packages/api/src/features/tryout/scoring.test.ts:105-133; Decision by sultandevin, 2026-12-08",
		limits: "Covers strings without lone surrogates, plus null and undefined.",
	},
	histories: {
		arbitrary: essayHistoryArb,
		states: ["match-trimmed-case", "mismatch", "empty-or-blank", "nullish"],
		runs: 120,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "match-trimmed-case",
				enters: ["match-trimmed-case"],
				build: (): EssayHistory => ({
					userKind: "string",
					correctKind: "string",
					userText: "  FotoSintesis  ",
					correctText: "fotosintesis",
				}),
			},
			{
				name: "mismatch",
				enters: ["mismatch"],
				build: (): EssayHistory => ({
					userKind: "string",
					correctKind: "string",
					userText: "respirasi",
					correctText: "fotosintesis",
				}),
			},
			{
				name: "empty-or-blank",
				enters: ["empty-or-blank"],
				build: (): EssayHistory => ({
					userKind: "string",
					correctKind: "string",
					userText: "   ",
					correctText: "   ",
				}),
			},
			{
				name: "nullish",
				enters: ["nullish"],
				build: (): EssayHistory => ({
					userKind: "null",
					correctKind: "undefined",
					userText: "",
					correctText: "",
				}),
			},
		],
	},
	resolve: (history) => {
		const userAnswer =
			history.userKind === "null" ? null : history.userKind === "undefined" ? undefined : history.userText;
		const correctAnswer =
			history.correctKind === "null" ? null : history.correctKind === "undefined" ? undefined : history.correctText;
		return { userAnswer, correctAnswer };
	},
	model: (plan) => {
		const userAnswer = (plan.userAnswer ?? "").trim().toLowerCase();
		const correctAnswer = (plan.correctAnswer ?? "").trim().toLowerCase();
		const match = userAnswer.length > 0 && correctAnswer.length > 0 && userAnswer === correctAnswer;
		return { forward: match, reversed: match };
	},
	driver: (plan, observe) => {
		if (
			plan.userAnswer === null ||
			plan.userAnswer === undefined ||
			plan.correctAnswer === null ||
			plan.correctAnswer === undefined
		) {
			observe("reach", "nullish");
		} else if (plan.userAnswer.trim() === "" || plan.correctAnswer.trim() === "") {
			observe("reach", "empty-or-blank");
		} else if (plan.userAnswer.trim().toLowerCase() === plan.correctAnswer.trim().toLowerCase()) {
			observe("reach", "match-trimmed-case");
		} else {
			observe("reach", "mismatch");
		}
		runSafely(observe, () => {
			observe("result", {
				forward: scoreEssay(plan.userAnswer, plan.correctAnswer),
				reversed: scoreEssay(plan.correctAnswer, plan.userAnswer),
			});
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "essay-trimmed-case-insensitive") ??
		differs("result", "essay-trimmed-case-insensitive", findObservation(observations, "result"), expected) ??
		pass,
	calibrations: [
		{
			name: "case-sensitive-essay",
			law: "essay-trimmed-case-insensitive",
			history: { constructed: "match-trimmed-case" },
			corrupt: (trace) =>
				trace.map((observation) =>
					observation.checkpoint === "result"
						? { ...observation, value: { forward: false, reversed: false } }
						: observation,
				),
		},
	],
});

type TotalScoreHistory = {
	scores: number[];
};

const totalScoreHistoryArb: fc.Arbitrary<TotalScoreHistory> = fc.record({
	scores: fc.array(fc.integer({ min: 0, max: 1000 }), { minLength: 0, maxLength: 10 }),
});

oracleProperty({
	id: "scoring/total-score-rounded-mean",
	owns: ["src/features/tryout/domain.ts#calcTotalScore"],
	law: {
		statement:
			"For every array of finite scores S, calcTotalScore(S) is 0 when empty, else Math.round(sum(S) / S.length), invariant to permutation and bounded by [min(S), max(S)].",
		authority: "packages/api/src/features/tryout/scoring.test.ts:167-183; Decision by sultandevin, 2026-12-08",
		limits: "Covers integer scores in [0, 1000].",
	},
	histories: {
		arbitrary: totalScoreHistoryArb,
		states: ["empty", "single", "multi-rounding"],
		runs: 120,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "empty",
				enters: ["empty"],
				build: (): TotalScoreHistory => ({ scores: [] }),
			},
			{
				name: "single",
				enters: ["single"],
				build: (): TotalScoreHistory => ({ scores: [800] }),
			},
			{
				name: "multi-rounding",
				enters: ["multi-rounding"],
				build: (): TotalScoreHistory => ({ scores: [500, 501] }),
			},
		],
	},
	model: (history) => {
		if (history.scores.length === 0) return { forward: 0, reversed: 0 };
		let sum = 0;
		for (const score of history.scores) sum += score;
		const mean = Math.round(sum / history.scores.length);
		return { forward: mean, reversed: mean };
	},
	driver: (history, observe) => {
		if (history.scores.length === 0) observe("reach", "empty");
		else if (history.scores.length === 1) observe("reach", "single");
		else observe("reach", "multi-rounding");
		runSafely(observe, () => {
			observe("result", {
				forward: calcTotalScore(history.scores),
				reversed: calcTotalScore([...history.scores].reverse()),
			});
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "total-score-rounded-mean") ??
		differs("result", "total-score-rounded-mean", findObservation(observations, "result"), expected) ??
		pass,
	calibrations: [
		{
			name: "floored-instead-of-rounded",
			law: "total-score-rounded-mean",
			history: { constructed: "multi-rounding" },
			corrupt: (trace) =>
				trace.map((observation) =>
					observation.checkpoint === "result"
						? { ...observation, value: { forward: 500, reversed: 500 } }
						: observation,
				),
		},
	],
});

type MaxScoreSubtest = {
	hasMap: boolean;
	fullScore: number;
	questionCount: number;
};

type MaxScoreHistory = {
	subtests: MaxScoreSubtest[];
};

const maxScoreHistoryArb: fc.Arbitrary<MaxScoreHistory> = fc.record({
	subtests: fc.array(
		fc.record({
			hasMap: fc.boolean(),
			fullScore: fc.integer({ min: 0, max: 1000 }),
			questionCount: fc.integer({ min: 0, max: 30 }),
		}),
		{ minLength: 0, maxLength: 6 },
	),
});

oracleProperty({
	id: "scoring/tryout-max-score",
	owns: ["src/features/tryout/domain.ts#calcTryoutMaxScore"],
	law: {
		statement:
			"For every list of subtests, calcTryoutMaxScore(subtests) averages getScoreFromMap(s.scoringMap, s.questionCount, s.questionCount) over subtests with questionCount > 0.",
		authority: "packages/api/src/features/tryout/scoring.test.ts:135-165; Decision by sultandevin, 2026-12-08",
		limits: "Covers subtests with questionCount in [0, 30].",
	},
	histories: {
		arbitrary: maxScoreHistoryArb,
		states: ["empty", "all-zero-questions", "mixed-mapped-and-linear"],
		runs: 120,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "empty",
				enters: ["empty"],
				build: (): MaxScoreHistory => ({ subtests: [] }),
			},
			{
				name: "all-zero-questions",
				enters: ["all-zero-questions"],
				build: (): MaxScoreHistory => ({
					subtests: [{ hasMap: true, fullScore: 500, questionCount: 0 }],
				}),
			},
			{
				name: "mixed-mapped-and-linear",
				enters: ["mixed-mapped-and-linear"],
				build: (): MaxScoreHistory => ({
					subtests: [
						{ hasMap: true, fullScore: 800, questionCount: 10 },
						{ hasMap: false, fullScore: 0, questionCount: 15 },
						{ hasMap: true, fullScore: 500, questionCount: 0 },
					],
				}),
			},
		],
	},
	resolve: (history) => {
		const subtests: SubtestMaxScoreInput[] = history.subtests.map((subtest) => ({
			scoringMap: subtest.hasMap ? { [String(subtest.questionCount)]: subtest.fullScore } : null,
			questionCount: subtest.questionCount,
		}));
		return { subtests };
	},
	model: (plan) => {
		const active = plan.subtests.filter((subtest) => subtest.questionCount > 0);
		if (active.length === 0) return 0;
		const scores = active.map((subtest) =>
			modelScoreFromMap(subtest.scoringMap, subtest.questionCount, subtest.questionCount),
		);
		let sum = 0;
		for (const score of scores) sum += score;
		return Math.round(sum / scores.length);
	},
	driver: (plan, observe) => {
		if (plan.subtests.length === 0) observe("reach", "empty");
		else if (plan.subtests.every((subtest) => subtest.questionCount === 0)) observe("reach", "all-zero-questions");
		else observe("reach", "mixed-mapped-and-linear");
		runSafely(observe, () => {
			observe("maxScore", calcTryoutMaxScore(plan.subtests));
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "tryout-max-score") ??
		differs("maxScore", "tryout-max-score", findObservation(observations, "maxScore"), expected) ??
		pass,
	calibrations: [
		{
			name: "included-zero-question-subtest",
			law: "tryout-max-score",
			history: { constructed: "all-zero-questions" },
			corrupt: (trace) =>
				trace.map((observation) =>
					observation.checkpoint === "maxScore" ? { ...observation, value: 500 } : observation,
				),
		},
	],
});

type TkaCategory = Exclude<TryoutCategory, "utbk">;

type TkaSubtestScoreHistory = {
	category: TkaCategory;
	hasMap: boolean;
	mappedScore: number;
	totalCount: number;
	correctOffset: number;
};

const tkaCategoryArb: fc.Arbitrary<TkaCategory> = fc.constantFrom("sd", "smp", "sma");

const tkaSubtestScoreHistoryArb: fc.Arbitrary<TkaSubtestScoreHistory> = fc.record({
	category: tkaCategoryArb,
	hasMap: fc.boolean(),
	mappedScore: fc.integer({ min: 0, max: 1000 }),
	totalCount: fc.integer({ min: 0, max: 40 }),
	correctOffset: fc.integer({ min: 0, max: 40 }),
});

oracleProperty({
	id: "scoring/tka-subtest-ratio-ignores-map",
	owns: ["src/features/tryout/domain.ts#getScoreFromMap", "src/features/tryout/domain.ts#isTkaCategory"],
	law: {
		statement:
			"For every TKA category (sd, smp, sma), scoringMap, and counts 0 <= correctCount <= totalCount, getScoreFromMap ignores scoringMap and returns 0 when totalCount === 0, else Math.round((correctCount / totalCount) * 10000) / 100.",
		authority: "Doc 3 BE-B3; Approved by user, 2026-12-13",
		limits: "Assumes 0 <= correctCount <= totalCount.",
	},
	histories: {
		arbitrary: tkaSubtestScoreHistoryArb,
		states: ["zero-total", "ignores-populated-map", "fractional-two-decimals"],
		runs: 120,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "zero-total",
				enters: ["zero-total"],
				build: (): TkaSubtestScoreHistory => ({
					category: "sd",
					hasMap: true,
					mappedScore: 500,
					totalCount: 0,
					correctOffset: 0,
				}),
			},
			{
				name: "ignores-populated-map",
				enters: ["ignores-populated-map"],
				build: (): TkaSubtestScoreHistory => ({
					category: "sma",
					hasMap: true,
					mappedScore: 850,
					totalCount: 4,
					correctOffset: 3,
				}),
			},
			{
				name: "fractional-two-decimals",
				enters: ["fractional-two-decimals"],
				build: (): TkaSubtestScoreHistory => ({
					category: "smp",
					hasMap: false,
					mappedScore: 0,
					totalCount: 3,
					correctOffset: 2,
				}),
			},
		],
	},
	resolve: (history) => {
		const correctCount = history.totalCount === 0 ? 0 : history.correctOffset % (history.totalCount + 1);
		const scoringMap = history.hasMap ? { [String(correctCount)]: history.mappedScore } : null;
		return { category: history.category, scoringMap, correctCount, totalCount: history.totalCount };
	},
	model: (plan) => ({
		isTka: true,
		score: plan.totalCount === 0 ? 0 : Math.round((plan.correctCount / plan.totalCount) * 10_000) / 100,
	}),
	driver: (plan, observe) => {
		if (plan.totalCount === 0) observe("reach", "zero-total");
		else if (plan.scoringMap !== null) observe("reach", "ignores-populated-map");
		else observe("reach", "fractional-two-decimals");
		runSafely(observe, () => {
			observe("result", {
				isTka: isTkaCategory(plan.category),
				score: getScoreFromMap(plan.scoringMap, plan.correctCount, plan.totalCount, plan.category),
			});
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "tka-subtest-ratio-ignores-map") ??
		differs("result", "tka-subtest-ratio-ignores-map", findObservation(observations, "result"), expected) ??
		pass,
	calibrations: [
		{
			name: "used-utbk-map-for-tka",
			law: "tka-subtest-ratio-ignores-map",
			history: { constructed: "ignores-populated-map" },
			corrupt: (trace) =>
				trace.map((observation) =>
					observation.checkpoint === "result" ? { ...observation, value: { isTka: true, score: 850 } } : observation,
				),
		},
	],
});

type TkaTotalAndMaxHistory = {
	category: TkaCategory;
	scoreHundredths: number[];
	subtests: MaxScoreSubtest[];
};

const tkaTotalAndMaxHistoryArb: fc.Arbitrary<TkaTotalAndMaxHistory> = fc.record({
	category: tkaCategoryArb,
	scoreHundredths: fc.array(fc.integer({ min: 0, max: 10_000 }), { minLength: 0, maxLength: 8 }),
	subtests: fc.array(
		fc.record({
			hasMap: fc.boolean(),
			fullScore: fc.integer({ min: 0, max: 1000 }),
			questionCount: fc.integer({ min: 0, max: 30 }),
		}),
		{ minLength: 0, maxLength: 6 },
	),
});

oracleProperty({
	id: "scoring/tka-total-and-max-score",
	owns: ["src/features/tryout/domain.ts#calcTotalScore", "src/features/tryout/domain.ts#calcTryoutMaxScore"],
	law: {
		statement:
			"For every TKA category (sd, smp, sma), calcTotalScore returns 0 when empty else the two-decimal rounded mean, and calcTryoutMaxScore returns 0 when no subtest has questions else 100.",
		authority: "Doc 3 BE-B3; Approved by user, 2026-12-13",
		limits: "Covers TKA scores in [0, 100] with two decimals and subtests with questionCount in [0, 30].",
	},
	histories: {
		arbitrary: tkaTotalAndMaxHistoryArb,
		states: ["empty", "active-tka-max-100"],
		runs: 120,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "empty",
				enters: ["empty"],
				build: (): TkaTotalAndMaxHistory => ({
					category: "sd",
					scoreHundredths: [],
					subtests: [{ hasMap: true, fullScore: 1000, questionCount: 0 }],
				}),
			},
			{
				name: "active-tka-max-100",
				enters: ["active-tka-max-100"],
				build: (): TkaTotalAndMaxHistory => ({
					category: "sma",
					scoreHundredths: [6667, 10_000, 5000],
					subtests: [{ hasMap: true, fullScore: 1000, questionCount: 10 }],
				}),
			},
		],
	},
	resolve: (history) => ({
		category: history.category,
		scores: history.scoreHundredths.map((hundredths) => hundredths / 100),
		subtests: history.subtests.map((subtest) => ({
			scoringMap: subtest.hasMap ? { [String(subtest.questionCount)]: subtest.fullScore } : null,
			questionCount: subtest.questionCount,
		})),
	}),
	model: (plan) => {
		const total =
			plan.scores.length === 0
				? 0
				: Math.round((plan.scores.reduce((sum, score) => sum + score, 0) / plan.scores.length) * 100) / 100;
		const maxScore = plan.subtests.some((subtest) => subtest.questionCount > 0) ? 100 : 0;
		return { total, maxScore };
	},
	driver: (plan, observe) => {
		if (plan.scores.length === 0 && plan.subtests.every((subtest) => subtest.questionCount === 0)) {
			observe("reach", "empty");
		} else if (plan.subtests.some((subtest) => subtest.questionCount > 0)) {
			observe("reach", "active-tka-max-100");
		}
		runSafely(observe, () => {
			observe("result", {
				total: calcTotalScore(plan.scores, plan.category),
				maxScore: calcTryoutMaxScore(plan.subtests, plan.category),
			});
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "tka-total-and-max-score") ??
		differs("result", "tka-total-and-max-score", findObservation(observations, "result"), expected) ??
		pass,
	calibrations: [
		{
			name: "tka-max-score-1000-instead-of-100",
			law: "tka-total-and-max-score",
			history: { constructed: "active-tka-max-100" },
			corrupt: (trace) =>
				trace.map((observation) =>
					observation.checkpoint === "result"
						? { ...observation, value: { total: 72.22, maxScore: 1000 } }
						: observation,
				),
		},
	],
});

type GeneratedQuestionSpec = {
	type: QuestionType;
	essayCorrect: string;
	choiceFlags: boolean[];
	presentInQuestionMap: boolean;
	hasChoicesInMap: boolean;
};

type GeneratedSubtestSpec = {
	questionIndices: number[];
	attempted: boolean;
	hasMap: boolean;
	mappedOneScore: number;
};

type GeneratedAnswerSpec = {
	questionIndex: number;
	mcCorrect: boolean;
	selectedChoiceIds: number[] | null;
	essayText: string;
};

type AttemptScoringHistory = {
	category: TryoutCategory;
	includeTryoutRow: boolean;
	questions: GeneratedQuestionSpec[];
	subtests: GeneratedSubtestSpec[];
	attemptAnswers: (GeneratedAnswerSpec[] | null)[];
};

const attemptScoringHistoryArb: fc.Arbitrary<AttemptScoringHistory> = fc.record({
	category: fc.constantFrom("utbk", "sd", "smp", "sma"),
	includeTryoutRow: fc.boolean(),
	questions: fc.array(
		fc.record({
			type: fc.constantFrom("multiple_choice", "multiple_choice_complex", "essay"),
			essayCorrect: fc.constantFrom("abc", "  Foo ", ""),
			choiceFlags: fc.array(fc.boolean(), { minLength: 0, maxLength: 4 }),
			presentInQuestionMap: fc.boolean(),
			hasChoicesInMap: fc.boolean(),
		}),
		{ minLength: 0, maxLength: 6 },
	),
	subtests: fc.array(
		fc.record({
			questionIndices: fc.array(fc.integer({ min: 0, max: 5 }), { minLength: 0, maxLength: 4 }),
			attempted: fc.boolean(),
			hasMap: fc.boolean(),
			mappedOneScore: fc.integer({ min: 0, max: 1000 }),
		}),
		{ minLength: 0, maxLength: 4 },
	),
	attemptAnswers: fc.array(
		fc.option(
			fc.array(
				fc.record({
					questionIndex: fc.integer({ min: 0, max: 5 }),
					mcCorrect: fc.boolean(),
					selectedChoiceIds: fc.option(fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 0, maxLength: 4 }), {
						nil: null,
					}),
					essayText: fc.constantFrom("ABC", " foo  ", "wrong", ""),
				}),
				{ minLength: 0, maxLength: 6 },
			),
			{ nil: null },
		),
		{ minLength: 1, maxLength: 3 },
	),
});

function modelIsTka(category: TryoutCategory) {
	return category === "sd" || category === "smp" || category === "sma";
}

function modelSubtestScore(
	scoringMap: Record<string, number> | null | undefined,
	correctCount: number,
	totalCount: number,
	category: TryoutCategory,
) {
	if (modelIsTka(category)) {
		if (totalCount === 0) return 0;
		return Math.round((correctCount / totalCount) * 10_000) / 100;
	}
	return modelScoreFromMap(scoringMap, correctCount, totalCount);
}

function modelTotalScore(scores: number[], category: TryoutCategory) {
	if (scores.length === 0) return 0;
	const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
	return modelIsTka(category) ? Math.round(average * 100) / 100 : Math.round(average);
}

function modelIsAnswerCorrect(
	questionData: ScoringQuestion,
	answer: ScoringAnswer,
	choices: { id: number; isCorrect: boolean }[],
) {
	if (questionData.type === "multiple_choice") return answer.selectedChoiceCorrect === true;
	if (questionData.type === "multiple_choice_complex") {
		const correctIds = new Set(choices.flatMap((choice) => (choice.isCorrect ? [choice.id] : [])));
		if (correctIds.size === 0) return false;
		const selectedIds = new Set(answer.selectedChoiceIds ?? []);
		if (selectedIds.size !== correctIds.size) return false;
		for (const id of correctIds) {
			if (!selectedIds.has(id)) return false;
		}
		return true;
	}
	const userEssay = (answer.essayAnswer ?? "").trim().toLowerCase();
	const correctEssay = (questionData.essayCorrectAnswer ?? "").trim().toLowerCase();
	return userEssay.length > 0 && correctEssay.length > 0 && userEssay === correctEssay;
}

oracleProperty({
	id: "scoring/attempt-and-recalculation-parity",
	owns: ["src/features/tryout/domain.ts#scoreAttempt", "src/features/tryout/domain.ts#computeRecalculatedScores"],
	law: {
		statement:
			"For every tryout category, subtests (including empty and unattempted subtests), questions, choices, and answers, scoreAttempt scores each attempted subtest (0 when empty, else category-appropriate score of its correct answers) and averages all non-empty subtests (counting unattempted non-empty subtests as 0), and computeRecalculatedScores produces identical subtest and total scores.",
		authority: "Issue #231; Decision by user, 2026-12-15",
		limits: "Covers up to 6 questions, 4 subtests, and 3 finished attempts per history.",
	},
	histories: {
		arbitrary: attemptScoringHistoryArb,
		states: [
			"all-question-types",
			"empty-and-unattempted-subtests",
			"no-answers-and-missing-question",
			"missing-tryout-fallback",
		],
		runs: 120,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "all-question-types",
				enters: ["all-question-types"],
				build: (): AttemptScoringHistory => ({
					category: "utbk",
					includeTryoutRow: true,
					questions: [
						{
							type: "multiple_choice",
							essayCorrect: "",
							choiceFlags: [],
							presentInQuestionMap: true,
							hasChoicesInMap: true,
						},
						{
							type: "multiple_choice_complex",
							essayCorrect: "",
							choiceFlags: [true, true, false],
							presentInQuestionMap: true,
							hasChoicesInMap: true,
						},
						{
							type: "essay",
							essayCorrect: "  Foo ",
							choiceFlags: [],
							presentInQuestionMap: true,
							hasChoicesInMap: true,
						},
					],
					subtests: [
						{ questionIndices: [0, 1, 2], attempted: true, hasMap: true, mappedOneScore: 650 },
						{ questionIndices: [1], attempted: true, hasMap: false, mappedOneScore: 0 },
					],
					attemptAnswers: [
						[
							{ questionIndex: 0, mcCorrect: true, selectedChoiceIds: null, essayText: "" },
							{ questionIndex: 1, mcCorrect: false, selectedChoiceIds: [1, 2], essayText: "" },
							{ questionIndex: 2, mcCorrect: false, selectedChoiceIds: null, essayText: " foo  " },
						],
						[{ questionIndex: 1, mcCorrect: false, selectedChoiceIds: null, essayText: "" }],
					],
				}),
			},
			{
				name: "empty-and-unattempted-subtests",
				enters: ["empty-and-unattempted-subtests"],
				build: (): AttemptScoringHistory => ({
					category: "sma",
					includeTryoutRow: true,
					questions: [
						{
							type: "multiple_choice",
							essayCorrect: "",
							choiceFlags: [],
							presentInQuestionMap: true,
							hasChoicesInMap: true,
						},
					],
					subtests: [
						{ questionIndices: [], attempted: true, hasMap: true, mappedOneScore: 500 },
						{ questionIndices: [], attempted: false, hasMap: false, mappedOneScore: 0 },
						{ questionIndices: [0], attempted: false, hasMap: false, mappedOneScore: 0 },
						{ questionIndices: [0], attempted: true, hasMap: false, mappedOneScore: 0 },
					],
					attemptAnswers: [[{ questionIndex: 0, mcCorrect: true, selectedChoiceIds: null, essayText: "" }]],
				}),
			},
			{
				name: "no-answers-and-missing-question",
				enters: ["no-answers-and-missing-question"],
				build: (): AttemptScoringHistory => ({
					category: "utbk",
					includeTryoutRow: true,
					questions: [
						{
							type: "multiple_choice",
							essayCorrect: "",
							choiceFlags: [],
							presentInQuestionMap: false,
							hasChoicesInMap: false,
						},
						{
							type: "multiple_choice_complex",
							essayCorrect: "",
							choiceFlags: [true],
							presentInQuestionMap: true,
							hasChoicesInMap: false,
						},
					],
					subtests: [{ questionIndices: [0, 1], attempted: true, hasMap: false, mappedOneScore: 0 }],
					attemptAnswers: [null, [{ questionIndex: 1, mcCorrect: false, selectedChoiceIds: [1], essayText: "" }]],
				}),
			},
			{
				name: "missing-tryout-fallback",
				enters: ["missing-tryout-fallback"],
				build: (): AttemptScoringHistory => ({
					category: "sd",
					includeTryoutRow: false,
					questions: [
						{
							type: "essay",
							essayCorrect: "abc",
							choiceFlags: [],
							presentInQuestionMap: true,
							hasChoicesInMap: true,
						},
					],
					subtests: [{ questionIndices: [0], attempted: true, hasMap: true, mappedOneScore: 777 }],
					attemptAnswers: [[{ questionIndex: 0, mcCorrect: false, selectedChoiceIds: null, essayText: "ABC" }]],
				}),
			},
		],
	},
	resolve: (history) => {
		const tryoutId = 10;
		const effectiveCategory: TryoutCategory = history.includeTryoutRow ? history.category : "utbk";
		const questions: RecalculationScoringData["questions"] = [];
		const complexChoices: RecalculationScoringData["complexChoices"] = [];
		const questionById = new Map<number, ScoringQuestion>();
		const choicesByQuestion = new Map<number, { id: number; isCorrect: boolean }[]>();

		history.questions.forEach((spec, index) => {
			const questionId = index + 1;
			if (spec.presentInQuestionMap) {
				const row = { id: questionId, type: spec.type, essayCorrectAnswer: spec.essayCorrect };
				questions.push(row);
				questionById.set(questionId, row);
			}
			if (spec.type === "multiple_choice_complex" && spec.hasChoicesInMap) {
				const list = spec.choiceFlags.map((isCorrect, choiceIndex) => ({ id: choiceIndex + 1, isCorrect }));
				choicesByQuestion.set(questionId, list);
				for (const choice of list) {
					complexChoices.push({ questionId, id: choice.id, isCorrect: choice.isCorrect });
				}
			}
		});

		const subtests: RecalculationScoringData["subtests"] = [];
		const subtestQuestions: RecalculationScoringData["subtestQuestions"] = [];
		const questionsBySubtest = new Map<number, number[]>();

		history.subtests.forEach((spec, index) => {
			const subtestId = 100 + index;
			subtests.push({
				id: subtestId,
				tryoutId,
				scoringMap: spec.hasMap ? { "1": spec.mappedOneScore } : null,
			});
			const uniqueQuestionIds = Array.from(
				new Set(spec.questionIndices.filter((qIndex) => qIndex < history.questions.length).map((qIndex) => qIndex + 1)),
			);
			questionsBySubtest.set(subtestId, uniqueQuestionIds);
			for (const questionId of uniqueQuestionIds) {
				subtestQuestions.push({ subtestId, questionId });
			}
		});

		const finishedAttempts: RecalculationScoringData["finishedAttempts"] = [];
		const subtestAttempts: RecalculationScoringData["subtestAttempts"] = [];
		const userAnswers: RecalculationScoringData["userAnswers"] = [];
		const perAttemptInputs: {
			attemptId: number;
			subtests: {
				subtestId: number;
				subtestAttemptId?: number;
				scoringMap: Record<string, number> | null;
			}[];
			answerByQuestion: Map<number, ScoringAnswer> | undefined;
		}[] = [];

		let nextSubtestAttemptId = 1000;
		history.attemptAnswers.forEach((answersSpec, attemptIndex) => {
			const attemptId = 500 + attemptIndex;
			finishedAttempts.push({ id: attemptId, tryoutId });

			const attemptSubtests = history.subtests.map((spec, subtestIndex) => {
				const subtestId = 100 + subtestIndex;
				const subtestAttemptId = spec.attempted ? nextSubtestAttemptId++ : undefined;
				if (subtestAttemptId !== undefined) {
					subtestAttempts.push({ id: subtestAttemptId, tryoutAttemptId: attemptId, subtestId });
				}
				return {
					subtestId,
					subtestAttemptId,
					scoringMap: spec.hasMap ? { "1": spec.mappedOneScore } : null,
				};
			});

			let answerByQuestion: Map<number, ScoringAnswer> | undefined;
			if (answersSpec !== null) {
				answerByQuestion = new Map();
				for (const spec of answersSpec) {
					if (spec.questionIndex >= history.questions.length) continue;
					const questionId = spec.questionIndex + 1;
					const answer = {
						attemptId,
						questionId,
						selectedChoiceIds: spec.selectedChoiceIds,
						essayAnswer: spec.essayText,
						selectedChoiceCorrect: spec.mcCorrect,
					};
					answerByQuestion.set(questionId, answer);
					userAnswers.push(answer);
				}
			}

			perAttemptInputs.push({ attemptId, subtests: attemptSubtests, answerByQuestion });
		});

		const recalculationData: RecalculationScoringData = {
			tryouts: history.includeTryoutRow ? [{ id: tryoutId, category: history.category }] : [],
			finishedAttempts,
			subtests,
			subtestAttempts,
			subtestQuestions,
			questions,
			userAnswers,
			complexChoices,
		};

		return {
			effectiveCategory,
			includeTryoutRow: history.includeTryoutRow,
			questionsBySubtest,
			questionById,
			choicesByQuestion,
			perAttemptInputs,
			recalculationData,
		};
	},
	model: (plan) => {
		const submitResults = plan.perAttemptInputs.map((attempt) => {
			const subtests: {
				subtestAttemptId: number;
				subtestId: number;
				score: number;
				correct: number;
				total: number;
			}[] = [];
			const scoresForTotal: number[] = [];

			for (const subtest of attempt.subtests) {
				const questionIds = plan.questionsBySubtest.get(subtest.subtestId) ?? [];
				if (questionIds.length === 0) {
					if (subtest.subtestAttemptId !== undefined) {
						subtests.push({
							subtestAttemptId: subtest.subtestAttemptId,
							subtestId: subtest.subtestId,
							score: 0,
							correct: 0,
							total: 0,
						});
					}
					continue;
				}
				if (subtest.subtestAttemptId === undefined) {
					scoresForTotal.push(0);
					continue;
				}
				let correct = 0;
				for (const questionId of questionIds) {
					const answer = attempt.answerByQuestion?.get(questionId);
					const questionData = plan.questionById.get(questionId);
					if (!answer || !questionData) continue;
					if (modelIsAnswerCorrect(questionData, answer, plan.choicesByQuestion.get(questionId) ?? [])) {
						correct++;
					}
				}
				const score = modelSubtestScore(subtest.scoringMap, correct, questionIds.length, plan.effectiveCategory);
				subtests.push({
					subtestAttemptId: subtest.subtestAttemptId,
					subtestId: subtest.subtestId,
					score,
					correct,
					total: questionIds.length,
				});
				scoresForTotal.push(score);
			}

			return {
				attemptId: attempt.attemptId,
				subtests,
				totalScore: modelTotalScore(scoresForTotal, plan.effectiveCategory),
			};
		});

		const recalculation = {
			subtestUpdates: submitResults.flatMap((result) =>
				result.subtests.map((subtest) => ({ id: subtest.subtestAttemptId, score: subtest.score })),
			),
			attemptUpdates: submitResults.map((result) => ({ id: result.attemptId, score: result.totalScore })),
		};

		return { submitResults, recalculation };
	},
	driver: (plan, observe) => {
		const questionTypes = new Set(Array.from(plan.questionById.values()).map((question) => question.type));
		if (
			questionTypes.has("multiple_choice") &&
			questionTypes.has("multiple_choice_complex") &&
			questionTypes.has("essay")
		) {
			observe("reach", "all-question-types");
		}
		const hasEmpty = plan.perAttemptInputs[0]?.subtests.some(
			(subtest) => (plan.questionsBySubtest.get(subtest.subtestId) ?? []).length === 0,
		);
		const hasUnattempted = plan.perAttemptInputs[0]?.subtests.some(
			(subtest) =>
				(plan.questionsBySubtest.get(subtest.subtestId) ?? []).length > 0 && subtest.subtestAttemptId === undefined,
		);
		if (hasEmpty && hasUnattempted) {
			observe("reach", "empty-and-unattempted-subtests");
		}
		const hasNoAnswers = plan.perAttemptInputs.some((attempt) => attempt.answerByQuestion === undefined);
		const hasMissingQuestion = Array.from(plan.questionsBySubtest.values()).some((ids) =>
			ids.some((id) => !plan.questionById.has(id)),
		);
		if (hasNoAnswers && hasMissingQuestion) {
			observe("reach", "no-answers-and-missing-question");
		}
		if (!plan.includeTryoutRow) {
			observe("reach", "missing-tryout-fallback");
		}

		runSafely(observe, () => {
			const submitResults = plan.perAttemptInputs.map((attempt) => ({
				attemptId: attempt.attemptId,
				...scoreAttempt({
					category: plan.effectiveCategory,
					subtests: attempt.subtests,
					questionsBySubtest: plan.questionsBySubtest,
					questionById: plan.questionById,
					choicesByQuestion: plan.choicesByQuestion,
					answerByQuestion: attempt.answerByQuestion,
				}),
			}));
			const recalculation = computeRecalculatedScores(plan.recalculationData);
			observe("result", { submitResults, recalculation });
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "attempt-and-recalculation-parity") ??
		differs("result", "attempt-and-recalculation-parity", findObservation(observations, "result"), expected) ??
		pass,
	calibrations: [
		{
			name: "recalculation-diverged-from-submit",
			law: "attempt-and-recalculation-parity",
			history: { constructed: "all-question-types" },
			corrupt: (trace) =>
				trace.map((observation) => {
					if (observation.checkpoint !== "result") return observation;
					if (typeof observation.value !== "object" || observation.value === null) return observation;
					return {
						...observation,
						value: {
							...observation.value,
							recalculation: { subtestUpdates: [], attemptUpdates: [] },
						},
					};
				}),
		},
	],
});
