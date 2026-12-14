import { describe, expect, test } from "bun:test";
import {
	type AttemptTimelineInput,
	availabilityOf,
	calcTotalScore,
	calcTryoutMaxScore,
	computeOverallDeadline,
	generateAccessCode,
	getScoreFromMap,
	hashAccessCode,
	INTER_SUBTEST_BREAK_MS,
	isTkaCategory,
	planMissingSubtestsForFinalization,
	planStartSubtest,
	planSubmitSubtest,
	reconcileTimeline,
	scoreComplexChoice,
	scoreEssay,
	scoreMultipleChoice,
	type SubtestSchedule,
} from "./domain";

describe("isTkaCategory", () => {
	test("returns true for sd, smp, sma and false for utbk", () => {
		expect(isTkaCategory("sd")).toBe(true);
		expect(isTkaCategory("smp")).toBe(true);
		expect(isTkaCategory("sma")).toBe(true);
		expect(isTkaCategory("utbk")).toBe(false);
	});
});

describe("getScoreFromMap", () => {
	test("returns mapped score when key exists", () => {
		const map = { "0": 100, "3": 450, "5": 700 };
		expect(getScoreFromMap(map, 3, 5)).toBe(450);
	});

	test("returns mapped score for 0 correct", () => {
		const map = { "0": 100 };
		expect(getScoreFromMap(map, 0, 10)).toBe(100);
	});

	test("falls back to linear scale when key missing from map", () => {
		const map = { "5": 700 };
		expect(getScoreFromMap(map, 3, 10)).toBe(300);
	});

	test("falls back to linear scale when map is null", () => {
		expect(getScoreFromMap(null, 2, 4)).toBe(500);
	});

	test("falls back to linear scale when map is undefined", () => {
		expect(getScoreFromMap(undefined, 1, 3)).toBe(333);
	});

	test("linear scale rounds correctly", () => {
		expect(getScoreFromMap(null, 1, 3)).toBe(333);
		expect(getScoreFromMap(null, 2, 3)).toBe(667);
	});

	test("returns 1000 for perfect score via linear fallback", () => {
		expect(getScoreFromMap(null, 10, 10)).toBe(1000);
	});

	test("returns 0 for zero correct via linear fallback", () => {
		expect(getScoreFromMap(null, 0, 10)).toBe(0);
	});

	test("returns 0 when totalCount is 0 (prevents NaN)", () => {
		expect(getScoreFromMap(null, 0, 0)).toBe(0);
	});

	test("for TKA ignores scoringMap and returns 0-100 rounded to 2 decimal places", () => {
		const map = { "0": 100, "2": 999, "3": 1000 };
		expect(getScoreFromMap(map, 2, 3, "sma")).toBe(66.67);
		expect(getScoreFromMap(map, 1, 3, "smp")).toBe(33.33);
		expect(getScoreFromMap(map, 3, 3, "sd")).toBe(100);
		expect(getScoreFromMap(map, 0, 3, "sd")).toBe(0);
		expect(getScoreFromMap(map, 0, 0, "sma")).toBe(0);
	});
});

describe("scoreMultipleChoice", () => {
	test("correct answer scores a point", () => {
		expect(scoreMultipleChoice(true)).toBe(true);
	});

	test("incorrect answer does not score", () => {
		expect(scoreMultipleChoice(false)).toBe(false);
	});

	test("no selected choice does not score", () => {
		expect(scoreMultipleChoice(null)).toBe(false);
		expect(scoreMultipleChoice(undefined)).toBe(false);
	});
});

describe("scoreComplexChoice", () => {
	const choices = [
		{ id: 1, isCorrect: true },
		{ id: 2, isCorrect: true },
		{ id: 3, isCorrect: false },
		{ id: 4, isCorrect: false },
	];

	test("selects all correct and no incorrect → correct", () => {
		expect(scoreComplexChoice([1, 2], choices)).toBe(true);
	});

	test("selects all correct plus an incorrect → wrong", () => {
		expect(scoreComplexChoice([1, 2, 3], choices)).toBe(false);
	});

	test("selects only one of two correct → wrong", () => {
		expect(scoreComplexChoice([1], choices)).toBe(false);
	});

	test("selects nothing → wrong", () => {
		expect(scoreComplexChoice([], choices)).toBe(false);
	});

	test("selects only incorrect choices → wrong", () => {
		expect(scoreComplexChoice([3, 4], choices)).toBe(false);
	});

	test("single correct choice: exact match → correct", () => {
		const single = [
			{ id: 1, isCorrect: true },
			{ id: 2, isCorrect: false },
		];
		expect(scoreComplexChoice([1], single)).toBe(true);
	});

	test("returns false when question has zero correct choices", () => {
		const noCorrect = [
			{ id: 1, isCorrect: false },
			{ id: 2, isCorrect: false },
		];
		expect(scoreComplexChoice([], noCorrect)).toBe(false);
		expect(scoreComplexChoice([1], noCorrect)).toBe(false);
	});

	test("rejects unknown choice IDs in selectedIds", () => {
		expect(scoreComplexChoice([1, 2, 999], choices)).toBe(false);
		expect(scoreComplexChoice([1, 2, 3, 999], choices)).toBe(false);
	});
});

describe("scoreEssay", () => {
	test("exact match → correct", () => {
		expect(scoreEssay("photosynthesis", "photosynthesis")).toBe(true);
	});

	test("case-insensitive match → correct", () => {
		expect(scoreEssay("Photosynthesis", "photosynthesis")).toBe(true);
		expect(scoreEssay("PHOTOSYNTHESIS", "PHOTOSYNTHESIS")).toBe(true);
	});

	test("leading/trailing whitespace trimmed → correct", () => {
		expect(scoreEssay("  photosynthesis  ", "photosynthesis")).toBe(true);
	});

	test("different answer → wrong", () => {
		expect(scoreEssay("respiration", "photosynthesis")).toBe(false);
	});

	test("empty user answer → wrong", () => {
		expect(scoreEssay("", "photosynthesis")).toBe(false);
		expect(scoreEssay(null, "photosynthesis")).toBe(false);
		expect(scoreEssay(undefined, "photosynthesis")).toBe(false);
	});

	test("empty correct answer → wrong (no essay to compare against)", () => {
		expect(scoreEssay("photosynthesis", "")).toBe(false);
		expect(scoreEssay("photosynthesis", null)).toBe(false);
	});
});

describe("calcTryoutMaxScore", () => {
	test("linear subtests max out at 1000", () => {
		expect(calcTryoutMaxScore([{ scoringMap: null, questionCount: 20 }])).toBe(1000);
	});

	test("uses the mapped score for a full-correct count", () => {
		expect(calcTryoutMaxScore([{ scoringMap: { "10": 850 }, questionCount: 10 }])).toBe(850);
	});

	test("averages the max of each subtest", () => {
		const subtests = [
			{ scoringMap: { "10": 800 }, questionCount: 10 },
			{ scoringMap: null, questionCount: 15 },
		];
		expect(calcTryoutMaxScore(subtests)).toBe(900);
	});

	test("ignores subtests without questions, like scoring does", () => {
		expect(calcTryoutMaxScore([{ scoringMap: { "0": 500 }, questionCount: 0 }])).toBe(0);
		expect(
			calcTryoutMaxScore([
				{ scoringMap: { "10": 600 }, questionCount: 10 },
				{ scoringMap: null, questionCount: 0 },
			]),
		).toBe(600);
	});

	test("no subtests → 0", () => {
		expect(calcTryoutMaxScore([])).toBe(0);
	});

	test("for TKA returns 100 when at least one subtest has questions, else 0", () => {
		expect(calcTryoutMaxScore([{ scoringMap: { "10": 850 }, questionCount: 10 }], "sma")).toBe(100);
		expect(
			calcTryoutMaxScore(
				[
					{ scoringMap: null, questionCount: 0 },
					{ scoringMap: { "5": 900 }, questionCount: 5 },
				],
				"sd",
			),
		).toBe(100);
		expect(calcTryoutMaxScore([{ scoringMap: { "0": 500 }, questionCount: 0 }], "smp")).toBe(0);
		expect(calcTryoutMaxScore([], "sma")).toBe(0);
	});
});

describe("calcTotalScore", () => {
	test("average of subtest scores", () => {
		expect(calcTotalScore([500, 750, 250])).toBe(500);
	});

	test("single subtest → that score", () => {
		expect(calcTotalScore([800])).toBe(800);
	});

	test("no subtests → 0", () => {
		expect(calcTotalScore([])).toBe(0);
	});

	test("rounds to nearest integer", () => {
		expect(calcTotalScore([500, 501])).toBe(501);
	});

	test("for TKA rounds average to 2 decimal places", () => {
		expect(calcTotalScore([66.67, 0], "sma")).toBe(33.34);
		expect(calcTotalScore([100, 50, 0], "sd")).toBe(50);
		expect(calcTotalScore([100, 0, 0], "smp")).toBe(33.33);
		expect(calcTotalScore([], "sma")).toBe(0);
	});
});

const BASE = new Date("2026-01-01T10:00:00.000Z");
const atMinutes = (minutes: number) => new Date(BASE.getTime() + minutes * 60_000);
const atSeconds = (seconds: number) => new Date(BASE.getTime() + seconds * 1_000);
const atMs = (ms: number) => new Date(BASE.getTime() + ms);

const FOUR_SUBTESTS: SubtestSchedule[] = [1, 2, 3, 4].map((index) => ({
	id: index,
	order: index,
	durationMinutes: 15,
}));

const sa = (
	subtestId: number,
	startedAt: Date,
	deadline: Date,
	completedAt: Date | null = null,
	autoSubmitted = false,
	id = 9 + subtestId,
) => ({
	id,
	subtestId,
	startedAt,
	deadline,
	completedAt,
	status: completedAt ? ("finished" as const) : ("ongoing" as const),
	autoSubmitted,
});

const mkInput = (overrides: Partial<AttemptTimelineInput> = {}): AttemptTimelineInput => ({
	attemptStatus: "ongoing",
	attemptDeadline: atMinutes(63),
	breakEndsAt: null,
	subtests: FOUR_SUBTESTS,
	subtestAttempts: [sa(1, BASE, atMinutes(15))],
	...overrides,
});

const fin = (subtestId: number, completedAt: Date, autoSubmitted = true, subtestAttemptId = 9 + subtestId) => ({
	kind: "finish_subtest" as const,
	subtestAttemptId,
	subtestId,
	completedAt,
	autoSubmitted,
});

const ins = (
	subtestId: number,
	startedAt: Date,
	deadline: Date,
	completedAt: Date | null = null,
	autoSubmitted = Boolean(completedAt),
) => ({
	kind: "insert_subtest" as const,
	subtestId,
	startedAt,
	deadline,
	status: completedAt ? ("finished" as const) : ("ongoing" as const),
	completedAt,
	autoSubmitted,
});

const brk = (breakEndsAt: Date | null, overallDeadline = atMinutes(63)) => ({
	kind: "set_break" as const,
	breakEndsAt,
	overallDeadline,
});

const finAttempt = (completedAt: Date) => ({ kind: "finish_attempt" as const, completedAt });

describe("computeOverallDeadline", () => {
	test("uses 60-second inter-subtest break constant", () => {
		expect(INTER_SUBTEST_BREAK_MS).toBe(60_000);
	});

	test("sums durations and n-1 breaks for remaining subtests", () => {
		expect(computeOverallDeadline(BASE, FOUR_SUBTESTS)).toEqual(atMinutes(63));
		expect(computeOverallDeadline(BASE, [FOUR_SUBTESTS[0]!])).toEqual(atMinutes(15));
		expect(computeOverallDeadline(BASE, [])).toEqual(BASE);
	});
});

describe("reconcileTimeline", () => {
	test("returns finished with null autoSubmittedSubtestId when attempt is already finished", () => {
		const input = mkInput({
			attemptStatus: "finished",
			subtestAttempts: [sa(4, atMinutes(48), atMinutes(63), atMinutes(63), true, 10)],
		});
		expect(reconcileTimeline(input, atMinutes(70))).toEqual({
			mutations: [],
			phase: { phase: "finished", autoSubmittedSubtestId: null },
		});
	});

	test("returns zero mutations 1ms before ongoing subtest deadline", () => {
		expect(reconcileTimeline(mkInput(), atMs(15 * 60_000 - 1))).toEqual({
			mutations: [],
			phase: { phase: "ongoing_subtest", subtestId: 1, startedAt: BASE, deadline: atMinutes(15) },
		});
	});

	test("expires ongoing subtest at exact 0-second boundary into 60s break and preserves autoSubmittedSubtestId during break", () => {
		expect(reconcileTimeline(mkInput(), atMinutes(15))).toEqual({
			mutations: [fin(1, atMinutes(15)), brk(atMinutes(16))],
			phase: { phase: "break", nextSubtestId: 2, breakEndsAt: atMinutes(16), autoSubmittedSubtestId: 1 },
		});

		const persistedBreak = mkInput({
			breakEndsAt: atMinutes(16),
			subtestAttempts: [sa(1, BASE, atMinutes(15), atMinutes(15), true)],
		});

		expect(reconcileTimeline(persistedBreak, atSeconds(15 * 60 + 30))).toEqual({
			mutations: [],
			phase: { phase: "break", nextSubtestId: 2, breakEndsAt: atMinutes(16), autoSubmittedSubtestId: 1 },
		});

		expect(reconcileTimeline(persistedBreak, atMinutes(16))).toEqual({
			mutations: [ins(2, atMinutes(16), atMinutes(31)), brk(null)],
			phase: { phase: "ongoing_subtest", subtestId: 2, startedAt: atMinutes(16), deadline: atMinutes(31) },
		});
	});

	test("keeps autoSubmittedSubtestId null during break after manual submit", () => {
		const input = mkInput({
			attemptDeadline: atMinutes(58),
			breakEndsAt: atMinutes(11),
			subtestAttempts: [sa(1, BASE, atMinutes(15), atMinutes(10), false)],
		});
		expect(reconcileTimeline(input, atSeconds(10 * 60 + 30))).toEqual({
			mutations: [],
			phase: { phase: "break", nextSubtestId: 2, breakEndsAt: atMinutes(11), autoSubmittedSubtestId: null },
		});
	});

	test("chain-advances across 45 minutes offline into ongoing subtest 4 with full duration", () => {
		const input = mkInput({
			subtests: [FOUR_SUBTESTS[3]!, FOUR_SUBTESTS[1]!, FOUR_SUBTESTS[0]!, FOUR_SUBTESTS[2]!],
		});
		expect(reconcileTimeline(input, atMinutes(60))).toEqual({
			mutations: [
				fin(1, atMinutes(15)),
				ins(2, atMinutes(16), atMinutes(31), atMinutes(31)),
				ins(3, atMinutes(32), atMinutes(47), atMinutes(47)),
				ins(4, atMinutes(48), atMinutes(63)),
				brk(null),
			],
			phase: { phase: "ongoing_subtest", subtestId: 4, startedAt: atMinutes(48), deadline: atMinutes(63) },
		});
	});

	test("chain-advances into mid-break before subtest 4 with autoSubmittedSubtestId 3", () => {
		expect(reconcileTimeline(mkInput(), atSeconds(47 * 60 + 30))).toEqual({
			mutations: [
				fin(1, atMinutes(15)),
				ins(2, atMinutes(16), atMinutes(31), atMinutes(31)),
				ins(3, atMinutes(32), atMinutes(47), atMinutes(47)),
				brk(atMinutes(48)),
			],
			phase: { phase: "break", nextSubtestId: 4, breakEndsAt: atMinutes(48), autoSubmittedSubtestId: 3 },
		});
	});

	test("chain-finishes entire attempt across 3 hours offline and clears autoSubmittedSubtestId on reopen", () => {
		const input = mkInput();
		expect(reconcileTimeline(input, atMinutes(180))).toEqual({
			mutations: [
				fin(1, atMinutes(15)),
				ins(2, atMinutes(16), atMinutes(31), atMinutes(31)),
				ins(3, atMinutes(32), atMinutes(47), atMinutes(47)),
				ins(4, atMinutes(48), atMinutes(63), atMinutes(63)),
				brk(null),
				finAttempt(atMinutes(63)),
			],
			phase: { phase: "finished", autoSubmittedSubtestId: 4 },
		});
		expect(reconcileTimeline({ ...input, attemptStatus: "finished" }, atMinutes(181))).toEqual({
			mutations: [],
			phase: { phase: "finished", autoSubmittedSubtestId: null },
		});
	});

	test("handles legacy null breakEndsAt between subtests by starting next subtest at now", () => {
		const input = mkInput({ subtestAttempts: [sa(1, BASE, atMinutes(15), atMinutes(10), false)] });
		expect(reconcileTimeline(input, atMinutes(12))).toEqual({
			mutations: [ins(2, atMinutes(12), atMinutes(27)), brk(null, atMinutes(59))],
			phase: { phase: "ongoing_subtest", subtestId: 2, startedAt: atMinutes(12), deadline: atMinutes(27) },
		});
	});
});

describe("planSubmitSubtest", () => {
	test("manual submit opens 60s break, shrinks overallDeadline, and retries idempotently during break", () => {
		expect(planSubmitSubtest(mkInput(), 1, atMinutes(10))).toEqual({
			kind: "next",
			nextSubtestId: 2,
			breakDeadline: atMinutes(11),
			autoCompletedByTimer: false,
			mutations: [fin(1, atMinutes(10), false), brk(atMinutes(11), atMinutes(58))],
		});

		const retryInput = mkInput({
			attemptDeadline: atMinutes(58),
			breakEndsAt: atMinutes(11),
			subtestAttempts: [sa(1, BASE, atMinutes(15), atMinutes(10), false)],
		});
		expect(planSubmitSubtest(retryInput, 1, atSeconds(10 * 60 + 20))).toEqual({
			kind: "next",
			nextSubtestId: 2,
			breakDeadline: atMinutes(11),
			autoCompletedByTimer: false,
			mutations: [],
		});
		expect(planSubmitSubtest(retryInput, 1, atMinutes(11))).toEqual({
			kind: "next",
			nextSubtestId: 2,
			breakDeadline: null,
			autoCompletedByTimer: false,
			mutations: [],
		});
	});

	test("timeout submit within 60s enters break with autoCompletedByTimer true and retries idempotently", () => {
		expect(planSubmitSubtest(mkInput(), 1, atSeconds(15 * 60 + 20))).toEqual({
			kind: "next",
			nextSubtestId: 2,
			breakDeadline: atMinutes(16),
			autoCompletedByTimer: true,
			mutations: [fin(1, atMinutes(15)), brk(atMinutes(16))],
		});

		const retry = planSubmitSubtest(
			mkInput({ breakEndsAt: atMinutes(16), subtestAttempts: [sa(1, BASE, atMinutes(15), atMinutes(15), true)] }),
			1,
			atSeconds(15 * 60 + 40),
		);
		expect(retry).toEqual({
			kind: "next",
			nextSubtestId: 2,
			breakDeadline: atMinutes(16),
			autoCompletedByTimer: true,
			mutations: [],
		});
	});

	test("late submit after multiple expired breaks chain-advances to active subtest and retries idempotently", () => {
		expect(planSubmitSubtest(mkInput(), 1, atMinutes(55))).toEqual({
			kind: "next",
			nextSubtestId: 4,
			breakDeadline: null,
			autoCompletedByTimer: true,
			mutations: [
				fin(1, atMinutes(15)),
				ins(2, atMinutes(16), atMinutes(31), atMinutes(31)),
				ins(3, atMinutes(32), atMinutes(47), atMinutes(47)),
				ins(4, atMinutes(48), atMinutes(63)),
				brk(null),
			],
		});

		const retry = planSubmitSubtest(
			mkInput({
				subtestAttempts: [
					sa(1, BASE, atMinutes(15), atMinutes(15), true),
					sa(2, atMinutes(16), atMinutes(31), atMinutes(31), true),
					sa(3, atMinutes(32), atMinutes(47), atMinutes(47), true),
					sa(4, atMinutes(48), atMinutes(63)),
				],
			}),
			1,
			atMinutes(56),
		);
		expect(retry).toEqual({
			kind: "next",
			nextSubtestId: 4,
			breakDeadline: null,
			autoCompletedByTimer: true,
			mutations: [],
		});
	});

	test("late submit after entire tryout elapsed chain-finishes and retries idempotently", () => {
		const plan = planSubmitSubtest(mkInput(), 1, atMinutes(180));
		expect(plan.kind).toBe("completed");
		if (plan.kind === "completed") {
			expect(plan.autoCompletedByTimer).toBe(true);
			expect(plan.mutations.at(-1)).toEqual(finAttempt(atMinutes(63)));
		}

		const retry = planSubmitSubtest(
			mkInput({ attemptStatus: "finished", subtestAttempts: [sa(1, BASE, atMinutes(15), atMinutes(15), true)] }),
			1,
			atMinutes(181),
		);
		expect(retry).toEqual({ kind: "completed", autoCompletedByTimer: true, mutations: [] });
	});

	test("final subtest timeout submit succeeds even when now >= attemptDeadline", () => {
		const input = mkInput({ subtestAttempts: [sa(4, atMinutes(48), atMinutes(63))] });
		expect(planSubmitSubtest(input, 4, atMinutes(70))).toEqual({
			kind: "completed",
			autoCompletedByTimer: true,
			mutations: [fin(4, atMinutes(63)), brk(null), finAttempt(atMinutes(63))],
		});
	});
});

describe("planStartSubtest", () => {
	test("returns existing attempt with zero mutations when already persisted", () => {
		const existingAttempt = sa(2, atMinutes(16), atMinutes(31));
		expect(planStartSubtest(mkInput({ subtestAttempts: [existingAttempt] }), 2, atMinutes(20))).toEqual({
			kind: "existing",
			subtestAttempt: existingAttempt,
			mutations: [],
		});
	});

	test("allows early skip-break during break and shrinks overallDeadline", () => {
		const input = mkInput({
			attemptDeadline: atMinutes(58),
			breakEndsAt: atMinutes(11),
			subtestAttempts: [sa(1, BASE, atMinutes(15), atMinutes(10), false)],
		});
		expect(planStartSubtest(input, 2, atSeconds(10 * 60 + 20))).toEqual({
			kind: "start",
			subtestId: 2,
			startedAt: atSeconds(10 * 60 + 20),
			deadline: atSeconds(25 * 60 + 20),
			status: "ongoing",
			completedAt: null,
			autoSubmitted: false,
			mutations: [ins(2, atSeconds(10 * 60 + 20), atSeconds(25 * 60 + 20)), brk(null, atSeconds(57 * 60 + 20))],
		});
	});

	test("starts target at breakEndsAt via reconciliation when now >= breakEndsAt", () => {
		const input = mkInput({
			breakEndsAt: atMinutes(16),
			subtestAttempts: [sa(1, BASE, atMinutes(15), atMinutes(15), true)],
		});
		expect(planStartSubtest(input, 2, atMinutes(17))).toEqual({
			kind: "start",
			subtestId: 2,
			startedAt: atMinutes(16),
			deadline: atMinutes(31),
			status: "ongoing",
			completedAt: null,
			autoSubmitted: false,
			mutations: [ins(2, atMinutes(16), atMinutes(31)), brk(null)],
		});
	});

	test("replaces intermediate set_break when skipping break right as previous subtest expires", () => {
		expect(planStartSubtest(mkInput(), 2, atSeconds(15 * 60 + 20))).toEqual({
			kind: "start",
			subtestId: 2,
			startedAt: atSeconds(15 * 60 + 20),
			deadline: atSeconds(30 * 60 + 20),
			status: "ongoing",
			completedAt: null,
			autoSubmitted: false,
			mutations: [
				fin(1, atMinutes(15)),
				ins(2, atSeconds(15 * 60 + 20), atSeconds(30 * 60 + 20)),
				brk(null, atSeconds(62 * 60 + 20)),
			],
		});
	});

	test("rejects out-of-order, unknown, and already-finished attempts", () => {
		const duringSubtest1 = mkInput();
		expect(planStartSubtest(duringSubtest1, 2, atMinutes(5))).toEqual({
			kind: "invalid",
			reason: "prerequisite_not_finished",
		});
		expect(planStartSubtest(duringSubtest1, 999, atMinutes(5))).toEqual({
			kind: "invalid",
			reason: "subtest_not_found",
		});
		expect(planStartSubtest({ ...duringSubtest1, attemptStatus: "finished" }, 2, atMinutes(70))).toEqual({
			kind: "invalid",
			reason: "attempt_finished",
		});
	});
});

describe("planMissingSubtestsForFinalization", () => {
	test("creates finished autoSubmitted entries only for missing subtests", () => {
		const input = mkInput({ subtestAttempts: [sa(1, BASE, atMinutes(15), atMinutes(15), true)] });
		expect(planMissingSubtestsForFinalization(input, atMinutes(70))).toEqual([
			ins(2, atMinutes(16), atMinutes(31), atMinutes(31)),
			ins(3, atMinutes(32), atMinutes(47), atMinutes(47)),
			ins(4, atMinutes(48), atMinutes(63), atMinutes(63)),
		]);
	});

	test("returns empty array when all subtests already have rows and handles empty subtestAttempts", () => {
		expect(planMissingSubtestsForFinalization(mkInput({ subtests: [FOUR_SUBTESTS[0]!] }), atMinutes(20))).toEqual([]);

		expect(
			planMissingSubtestsForFinalization(
				mkInput({ subtests: [FOUR_SUBTESTS[0]!, FOUR_SUBTESTS[1]!], subtestAttempts: [] }),
				atMinutes(20),
			),
		).toEqual([
			ins(1, atMinutes(20), atMinutes(20), atMinutes(20)),
			ins(2, atMinutes(20), atMinutes(20), atMinutes(20)),
		]);
	});
});

describe("hashAccessCode", () => {
	test("hashes consistently for the same input", () => {
		const code = "my-secret-code";
		expect(hashAccessCode(code)).toBe(hashAccessCode(code));
	});

	test("different inputs produce different hashes", () => {
		expect(hashAccessCode("code-a")).not.toBe(hashAccessCode("code-b"));
	});

	test("works with empty string", () => {
		const result = hashAccessCode("");
		expect(typeof result).toBe("string");
		expect(result.length).toBe(64);
	});

	test("produces a 64-character hex string", () => {
		const result = hashAccessCode("test");
		expect(result).toMatch(/^[0-9a-f]{64}$/);
	});
});

describe("generateAccessCode", () => {
	test("produces an uppercase code within the base64url alphabet", () => {
		expect(generateAccessCode()).toMatch(/^[A-Z0-9_-]{8}$/);
	});
});

const now = new Date("2026-06-01T10:00:00.000Z");
const before = new Date("2026-05-01T10:00:00.000Z");
const after = new Date("2026-07-01T10:00:00.000Z");

describe("availabilityOf", () => {
	test("is open with neither start nor end", () => {
		expect(availabilityOf({ startsAt: null, endsAt: null }, now)).toBe("open");
	});

	test("an unspecified start places no restriction", () => {
		expect(availabilityOf({ startsAt: null, endsAt: after }, now)).toBe("open");
		expect(availabilityOf({ startsAt: null, endsAt: before }, now)).toBe("expired");
	});

	test("an unspecified end places no restriction", () => {
		expect(availabilityOf({ startsAt: before, endsAt: null }, now)).toBe("open");
		expect(availabilityOf({ startsAt: after, endsAt: null }, now)).toBe("upcoming");
	});

	test("follows the window when both are set", () => {
		expect(availabilityOf({ startsAt: after, endsAt: new Date("2026-08-01T10:00:00.000Z") }, now)).toBe("upcoming");
		expect(availabilityOf({ startsAt: before, endsAt: after }, now)).toBe("open");
		expect(availabilityOf({ startsAt: new Date("2026-04-01T10:00:00.000Z"), endsAt: before }, now)).toBe("expired");
	});

	test("the window bounds are inclusive", () => {
		expect(availabilityOf({ startsAt: now, endsAt: now }, now)).toBe("open");
	});
});
