import { describe, expect, test } from "bun:test";
import {
	type AttemptTimelineInput,
	computeOverallDeadline,
	INTER_SUBTEST_BREAK_MS,
	planMissingSubtestsForFinalization,
	planStartSubtest,
	planSubmitSubtest,
	reconcileTimeline,
	type SubtestSchedule,
} from "./timeline";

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
