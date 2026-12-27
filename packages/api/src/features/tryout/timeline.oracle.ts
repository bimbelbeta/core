/**
 * This oracle owns the tryout timeline engine's scheduling, reconciliation,
 * break-skipping, and timeout-submission promises, checked on the returned
 * deadlines, phases, and applied attempt states. It owns
 * `src/features/tryout/domain.ts#computeOverallDeadline`,
 * `src/features/tryout/domain.ts#reconcileTimeline`,
 * `src/features/tryout/domain.ts#planStartSubtest`, and
 * `src/features/tryout/domain.ts#planSubmitSubtest`.
 *
 * ```ts
 * computeOverallDeadline(t0, [15m, 15m])       // → t0 + 31m (durations + n-1 breaks)
 * reconcileTimeline(state, t1)                 // → { mutations, phase }, idempotent after apply
 * reconcileTimeline(state, t2)                 // → same state as stepping t0 → t1 → t2
 * planSubmitSubtest(state, activeId, now)      // → enters 60s break or finishes; equals reconcile on timeout
 * planStartSubtest(state, nextId, nowInBreak)  // → skips remaining break and shrinks overallDeadline
 * ```
 *
 * Why does going offline for 45 minutes produce the exact same subtest windows
 * as polling every 5 minutes? A student who reconnects after three expired
 * subtests must land in the same subtest, with the same deadline and 60-second
 * inter-subtest breaks, as one whose client reconciled at every boundary.
 *
 * Three moving parts drive the timeline: the ordered subtest schedule (sorted
 * by `order` then `id`), the 60-second inter-subtest break window
 * (`breakEndsAt`), and the dynamic `overallDeadline` recalculated whenever a
 * student finishes early or skips a break.
 *
 * Laws:
 * - For every finite `from` and every list of remaining subtests `S` with
 *   positive durations, `computeOverallDeadline(from, S)` equals
 *   `from + sum(durationMinutes) * 60_000 + max(0, S.length - 1) * 60_000`
 *   (`timeline.test.ts:35-43`; Decision by sultandevin, 2026-12-08).
 * - For every valid ongoing or finished attempt state `s` and timestamp `now`,
 *   applying `reconcileTimeline(s, now).mutations` yields a state `s'` where
 *   `reconcileTimeline(s', now).mutations` is empty
 *   (`timeline.test.ts:163-172, 436-440`; Decision by sultandevin, 2026-12-08).
 * - For every valid attempt state `s` and monotonic timestamps `t1 <= t2`,
 *   reconciling `s` directly at `t2` yields the same persisted state as
 *   reconciling at `t1`, applying its mutations, and reconciling at `t2`
 *   (`timeline.test.ts:102-199, 231-300`; Decision by sultandevin, 2026-12-08).
 * - For every attempt with subtests in any input array order, subtests run
 *   strictly in `(order, id)` ascending order, each non-final completion opens
 *   a 60-second break, and each opened subtest has
 *   `deadline = startedAt + durationMinutes * 60_000`
 *   (`timeline.test.ts:102-199, 236, 491-530`; Decision by sultandevin, 2026-12-08).
 * - For every ongoing subtest with `now >= deadline`,
 *   `planSubmitSubtest(s, ongoing.subtestId, now)` yields the same resulting
 *   state as `reconcileTimeline(s, now)` with `autoCompletedByTimer: true`
 *   (`timeline.test.ts:567-606, 638-704, 820-862`; Decision by sultandevin, 2026-12-08).
 * - For every attempt in a break with `now < breakEndsAt`,
 *   `planStartSubtest(s, nextSubtestId, now)` starts `nextSubtestId` at `now`
 *   for its full duration, clears `breakEndsAt`, and sets `overallDeadline` to
 *   `computeOverallDeadline(now, remaining)`
 *   (`timeline.test.ts:891-936, 985-1037`; Decision by sultandevin, 2026-12-08).
 * - For every valid `AttemptTimelineInput` and finite `now`, none of the four
 *   owned functions throw (Decision by sultandevin, 2026-12-08).
 * - For every already-finished subtest, retrying `planSubmitSubtest` preserves
 *   `autoCompletedByTimer`, never re-finishes that subtest, returns `completed`
 *   when the attempt is finished or has elapsed past all remaining subtests,
 *   and returns `next` with `breakDeadline` only while `now < breakEndsAt`
 *   (`timeline.test.ts:491-565, 608-636, 706-818`; Decision by sultandevin, 2026-12-08).
 * - For every `planStartSubtest` call, unknown subtests return
 *   `subtest_not_found`, finished attempts always return `attempt_finished`
 *   (even for previously persisted subtests), out-of-order starts return
 *   `prerequisite_not_finished`, unexpired ongoing rows return `existing` with
 *   zero mutations, and expired ongoing rows are reconciled rather than
 *   returned as stale `"ongoing"` (`timeline.test.ts:866-889, 1039-1070`;
 *   Decision by sultandevin, 2026-12-08).
 * - For every `planSubmitSubtest` call targeting an unknown, unstarted, or
 *   non-ongoing subtest on a finished attempt, `planSubmitSubtest` returns
 *   `{ kind: "invalid" }` (Decision by sultandevin, 2026-12-08).
 *
 * The model computes expected deadlines and subtest windows directly from the
 * schedule arithmetic without importing production logic. The driver catches
 * any production exception as an `"error"` observation, applies returned
 * `TimelineMutation[]` to an in-memory attempt snapshot, and records normalized
 * states, phases, and plans at each checkpoint.
 *
 * Limits:
 * - `planStartSubtest` targeting an unpersisted subtest that already expired
 *   while offline is not constrained here.
 * - Legacy `reconcileSubtestExpiry` and `planMissingSubtestsForFinalization`
 *   are outside this oracle's owned functions.
 */

import type { TryoutAttemptStatus } from "@bimbelbeta/contract/common/enums";
import { differs, oracleProperty, pass, violation } from "@tanstack/oracles";
import type { Observation } from "@tanstack/oracles";
import fc from "fast-check";
import { computeOverallDeadline, planStartSubtest, planSubmitSubtest, reconcileTimeline } from "./domain";
import type { AttemptTimelineInput, PersistedSubtestAttempt, SubtestSchedule, TimelineMutation } from "./domain";

const BREAK_MS = 60_000;
const MINUTE_MS = 60_000;
const BASE_MS = Date.UTC(2026, 0, 1, 10, 0, 0);

type RawSubtest = {
	order: number;
	durationMinutes: number;
};

type ScheduleHistory = {
	baseOffsetMinutes: number;
	subtests: RawSubtest[];
};

type ReconcileHistory = {
	subtests: RawSubtest[];
	alreadyFinished: boolean;
	allSubtestsFinishedAttemptOngoing: boolean;
	startOffsetMinutes: number;
	t1Seconds: number;
	t2DeltaSeconds: number;
	submitEarlySeconds: number;
	skipBreakSeconds: number;
	skipFromExpiredOngoing: boolean;
};

type NormalizedSubtestAttempt = {
	subtestId: number;
	startedAtMs: number;
	deadlineMs: number;
	completedAtMs: number | null;
	status: TryoutAttemptStatus;
	autoSubmitted: boolean;
};

type NormalizedState = {
	attemptStatus: TryoutAttemptStatus;
	attemptDeadlineMs: number;
	breakEndsAtMs: number | null;
	subtestAttempts: NormalizedSubtestAttempt[];
};

function modelOverallDeadlineMs(fromMs: number, remainingDurations: readonly number[]) {
	const totalDuration = remainingDurations.reduce((sum, minutes) => sum + minutes * MINUTE_MS, 0);
	const breaks = Math.max(0, remainingDurations.length - 1) * BREAK_MS;
	return fromMs + totalDuration + breaks;
}

function sortSchedule(subtests: readonly SubtestSchedule[]) {
	return [...subtests].sort((left, right) => left.order - right.order || left.id - right.id);
}

function buildSubtests(raw: readonly RawSubtest[]): SubtestSchedule[] {
	return raw.map((item, index) => ({
		id: index + 1,
		order: item.order,
		durationMinutes: item.durationMinutes,
	}));
}

function applyMutations(input: AttemptTimelineInput, mutations: readonly TimelineMutation[]): AttemptTimelineInput {
	let attemptStatus = input.attemptStatus;
	let attemptDeadline = input.attemptDeadline;
	let breakEndsAt = input.breakEndsAt;
	let nextId = input.subtestAttempts.reduce((max, sa) => Math.max(max, sa.id), 10) + 1;
	const subtestAttempts: PersistedSubtestAttempt[] = input.subtestAttempts.map((sa) => ({ ...sa }));

	for (const mutation of mutations) {
		if (mutation.kind === "finish_subtest") {
			const target = subtestAttempts.find((sa) => sa.id === mutation.subtestAttemptId);
			if (target) {
				target.status = "finished";
				target.completedAt = mutation.completedAt;
				target.autoSubmitted = mutation.autoSubmitted;
			}
		} else if (mutation.kind === "insert_subtest") {
			subtestAttempts.push({
				id: nextId++,
				subtestId: mutation.subtestId,
				startedAt: mutation.startedAt,
				deadline: mutation.deadline,
				completedAt: mutation.completedAt,
				status: mutation.status,
				autoSubmitted: mutation.autoSubmitted,
			});
		} else if (mutation.kind === "set_break") {
			breakEndsAt = mutation.breakEndsAt;
			attemptDeadline = mutation.overallDeadline;
		} else if (mutation.kind === "finish_attempt") {
			attemptStatus = "finished";
		}
	}

	return {
		...input,
		attemptStatus,
		attemptDeadline,
		breakEndsAt,
		subtestAttempts,
	};
}

function normalizeState(input: AttemptTimelineInput): NormalizedState {
	return {
		attemptStatus: input.attemptStatus,
		attemptDeadlineMs: input.attemptDeadline.getTime(),
		breakEndsAtMs: input.breakEndsAt ? input.breakEndsAt.getTime() : null,
		subtestAttempts: [...input.subtestAttempts]
			.sort((left, right) => left.subtestId - right.subtestId)
			.map((sa) => ({
				subtestId: sa.subtestId,
				startedAtMs: sa.startedAt.getTime(),
				deadlineMs: sa.deadline.getTime(),
				completedAtMs: sa.completedAt ? sa.completedAt.getTime() : null,
				status: sa.status,
				autoSubmitted: sa.autoSubmitted,
			})),
	};
}

function makeInitialState(
	subtests: SubtestSchedule[],
	alreadyFinished: boolean,
	startMs: number,
	allSubtestsFinishedAttemptOngoing = false,
): AttemptTimelineInput {
	const ordered = sortSchedule(subtests);
	const overallDeadlineMs = modelOverallDeadlineMs(
		startMs,
		ordered.map((subtest) => subtest.durationMinutes),
	);
	if (ordered.length === 0) {
		return {
			attemptStatus: alreadyFinished ? "finished" : "ongoing",
			attemptDeadline: new Date(startMs),
			breakEndsAt: alreadyFinished ? null : new Date(startMs + BREAK_MS),
			subtests,
			subtestAttempts: [],
		};
	}
	if (allSubtestsFinishedAttemptOngoing && !alreadyFinished) {
		let cursor = startMs;
		const finishedAttempts: PersistedSubtestAttempt[] = ordered.map((subtest, index) => {
			const startedAt = new Date(cursor);
			const deadline = new Date(cursor + subtest.durationMinutes * MINUTE_MS);
			cursor = deadline.getTime() + BREAK_MS;
			return {
				id: index + 1,
				subtestId: subtest.id,
				startedAt,
				deadline,
				completedAt: deadline,
				status: "finished",
				autoSubmitted: true,
			};
		});
		return {
			attemptStatus: "ongoing",
			attemptDeadline: new Date(overallDeadlineMs + BREAK_MS),
			breakEndsAt: new Date(overallDeadlineMs + BREAK_MS),
			subtests,
			subtestAttempts: finishedAttempts,
		};
	}
	const first = requireAt(ordered, 0, "ordered subtests");
	const firstDeadlineMs = startMs + first.durationMinutes * MINUTE_MS;
	return {
		attemptStatus: alreadyFinished ? "finished" : "ongoing",
		attemptDeadline: new Date(overallDeadlineMs),
		breakEndsAt: null,
		subtests,
		subtestAttempts: [
			{
				id: 1,
				subtestId: first.id,
				startedAt: new Date(startMs),
				deadline: new Date(firstDeadlineMs),
				completedAt: alreadyFinished ? new Date(firstDeadlineMs) : null,
				status: alreadyFinished ? "finished" : "ongoing",
				autoSubmitted: alreadyFinished,
			},
		],
	};
}

function findObservation(observations: readonly Observation[], checkpoint: string) {
	return observations.find((observation) => observation.checkpoint === checkpoint)?.value;
}

function requireAt<T>(list: readonly T[], index: number, label: string): T {
	const item = list[index];
	if (item === undefined) {
		throw new Error(`Expected ${label} at index ${index} (length ${list.length})`);
	}
	return item;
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

const rawSubtestArb: fc.Arbitrary<RawSubtest> = fc.record({
	order: fc.integer({ min: 1, max: 10 }),
	durationMinutes: fc.integer({ min: 1, max: 30 }),
});

const scheduleHistoryArb: fc.Arbitrary<ScheduleHistory> = fc.record({
	baseOffsetMinutes: fc.integer({ min: -120, max: 120 }),
	subtests: fc.array(rawSubtestArb, { minLength: 0, maxLength: 6 }),
});

const timelineHistoryArb: fc.Arbitrary<ReconcileHistory> = fc.record({
	subtests: fc.array(rawSubtestArb, { minLength: 0, maxLength: 5 }),
	alreadyFinished: fc.boolean(),
	allSubtestsFinishedAttemptOngoing: fc.boolean(),
	startOffsetMinutes: fc.integer({ min: 0, max: 60 }),
	t1Seconds: fc.integer({ min: 0, max: 12_000 }),
	t2DeltaSeconds: fc.integer({ min: 0, max: 12_000 }),
	submitEarlySeconds: fc.integer({ min: 0, max: 1800 }),
	skipBreakSeconds: fc.integer({ min: 0, max: 59 }),
	skipFromExpiredOngoing: fc.boolean(),
});

const nonEmptyHistoryArb: fc.Arbitrary<ReconcileHistory> = fc.record({
	subtests: fc.array(rawSubtestArb, { minLength: 1, maxLength: 5 }),
	alreadyFinished: fc.constant(false),
	allSubtestsFinishedAttemptOngoing: fc.constant(false),
	startOffsetMinutes: fc.integer({ min: 0, max: 60 }),
	t1Seconds: fc.integer({ min: 0, max: 12_000 }),
	t2DeltaSeconds: fc.integer({ min: 0, max: 12_000 }),
	submitEarlySeconds: fc.integer({ min: 0, max: 1800 }),
	skipBreakSeconds: fc.integer({ min: 0, max: 59 }),
	skipFromExpiredOngoing: fc.boolean(),
});

const multiSubtestHistoryArb: fc.Arbitrary<ReconcileHistory> = fc.record({
	subtests: fc.array(rawSubtestArb, { minLength: 2, maxLength: 5 }),
	alreadyFinished: fc.constant(false),
	allSubtestsFinishedAttemptOngoing: fc.constant(false),
	startOffsetMinutes: fc.integer({ min: 0, max: 60 }),
	t1Seconds: fc.integer({ min: 0, max: 12_000 }),
	t2DeltaSeconds: fc.integer({ min: 0, max: 12_000 }),
	submitEarlySeconds: fc.integer({ min: 0, max: 1800 }),
	skipBreakSeconds: fc.integer({ min: 0, max: 59 }),
	skipFromExpiredOngoing: fc.boolean(),
});

oracleProperty({
	id: "timeline/overall-deadline-arithmetic",
	owns: ["src/features/tryout/domain.ts#computeOverallDeadline"],
	law: {
		statement:
			"For every finite from date and every list of remaining subtests S with positive durations, computeOverallDeadline(from, S) equals from + sum(durationMinutes) * 60_000 + max(0, S.length - 1) * 60_000.",
		authority: "packages/api/src/features/tryout/timeline.test.ts:35-43; Decision by sultandevin, 2026-12-08",
		limits: "Covers finite timestamps and subtests with durationMinutes in [1, 30].",
	},
	histories: {
		arbitrary: scheduleHistoryArb,
		states: ["empty", "single", "multi"],
		runs: 100,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "empty-subtests",
				enters: ["empty"],
				build: (base): ScheduleHistory => ({ ...base, subtests: [] }),
			},
			{
				name: "single-subtest",
				enters: ["single"],
				build: (base): ScheduleHistory => ({
					...base,
					subtests: [base.subtests[0] ?? { order: 1, durationMinutes: 15 }],
				}),
			},
			{
				name: "multi-subtest",
				enters: ["multi"],
				build: (base): ScheduleHistory => ({
					...base,
					subtests:
						base.subtests.length >= 2
							? base.subtests
							: [
									{ order: 1, durationMinutes: 15 },
									{ order: 2, durationMinutes: 15 },
								],
				}),
			},
		],
	},
	resolve: (history) => {
		const fromMs = BASE_MS + history.baseOffsetMinutes * MINUTE_MS;
		const subtests = buildSubtests(history.subtests);
		return { fromMs, subtests };
	},
	model: (plan) =>
		modelOverallDeadlineMs(
			plan.fromMs,
			plan.subtests.map((subtest) => subtest.durationMinutes),
		),
	driver: (plan, observe) => {
		const state = plan.subtests.length === 0 ? "empty" : plan.subtests.length === 1 ? "single" : "multi";
		observe("reach", state);
		runSafely(observe, () => {
			const result = computeOverallDeadline(new Date(plan.fromMs), plan.subtests);
			observe("deadlineMs", result.getTime());
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "overall-deadline-arithmetic") ??
		differs("deadlineMs", "overall-deadline-arithmetic", findObservation(observations, "deadlineMs"), expected) ??
		pass,
	calibrations: [
		{
			name: "missing-break-minute",
			law: "overall-deadline-arithmetic",
			history: { constructed: "multi-subtest" },
			corrupt: (trace) =>
				trace.map((observation) =>
					observation.checkpoint === "deadlineMs"
						? { ...observation, value: Number(observation.value) - BREAK_MS }
						: observation,
				),
		},
	],
});

oracleProperty({
	id: "timeline/reconcile-idempotency",
	owns: ["src/features/tryout/domain.ts#reconcileTimeline"],
	law: {
		statement:
			"For every valid ongoing or finished attempt state s and timestamp now, applying reconcileTimeline(s, now).mutations produces a state s' where reconcileTimeline(s', now).mutations is empty.",
		authority:
			"packages/api/src/features/tryout/timeline.test.ts:163-172, 436-440; Decision by sultandevin, 2026-12-08",
		limits: "Covers ongoing and finished attempt states including empty schedules and all-finished subtests.",
	},
	histories: {
		arbitrary: timelineHistoryArb,
		states: [
			"empty-schedule",
			"all-subtests-finished",
			"already-finished",
			"before-expiry",
			"in-break",
			"exact-second-deadline",
			"chain-advanced",
			"chain-finished",
		],
		runs: 120,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "empty-schedule",
				enters: ["empty-schedule"],
				build: (base): ReconcileHistory => ({
					...base,
					subtests: [],
					alreadyFinished: false,
					allSubtestsFinishedAttemptOngoing: false,
				}),
			},
			{
				name: "all-subtests-finished",
				enters: ["all-subtests-finished"],
				build: (base): ReconcileHistory => ({
					...base,
					subtests: base.subtests.length >= 1 ? base.subtests : [{ order: 1, durationMinutes: 10 }],
					alreadyFinished: false,
					allSubtestsFinishedAttemptOngoing: true,
				}),
			},
			{
				name: "already-finished",
				enters: ["already-finished"],
				build: (base): ReconcileHistory => ({
					...base,
					subtests: base.subtests.length >= 1 ? base.subtests : [{ order: 1, durationMinutes: 10 }],
					alreadyFinished: true,
					allSubtestsFinishedAttemptOngoing: false,
				}),
			},
			{
				name: "before-expiry",
				enters: ["before-expiry"],
				build: (base): ReconcileHistory => ({
					...base,
					subtests: base.subtests.length >= 1 ? base.subtests : [{ order: 1, durationMinutes: 10 }],
					alreadyFinished: false,
					allSubtestsFinishedAttemptOngoing: false,
					t1Seconds: 30,
				}),
			},
			{
				name: "in-break",
				enters: ["in-break"],
				build: (base): ReconcileHistory => {
					const subtests =
						base.subtests.length >= 2
							? base.subtests
							: [
									{ order: 1, durationMinutes: 10 },
									{ order: 2, durationMinutes: 10 },
								];
					const first = requireAt(sortSchedule(buildSubtests(subtests)), 0, "ordered subtests");
					return {
						...base,
						subtests,
						alreadyFinished: false,
						allSubtestsFinishedAttemptOngoing: false,
						t1Seconds: first.durationMinutes * 60 + 20,
					};
				},
			},
			{
				name: "exact-second-deadline",
				enters: ["exact-second-deadline"],
				build: (base): ReconcileHistory => {
					const subtests =
						base.subtests.length >= 3
							? base.subtests
							: [
									{ order: 1, durationMinutes: 10 },
									{ order: 2, durationMinutes: 10 },
									{ order: 3, durationMinutes: 10 },
								];
					const ordered = sortSchedule(buildSubtests(subtests));
					const exactSec =
						(requireAt(ordered, 0, "ordered subtests").durationMinutes +
							1 +
							requireAt(ordered, 1, "ordered subtests").durationMinutes) *
						60;
					return {
						...base,
						subtests,
						alreadyFinished: false,
						allSubtestsFinishedAttemptOngoing: false,
						t1Seconds: exactSec,
					};
				},
			},
			{
				name: "chain-advanced",
				enters: ["chain-advanced"],
				build: (base): ReconcileHistory => {
					const subtests =
						base.subtests.length >= 2
							? base.subtests
							: [
									{ order: 1, durationMinutes: 10 },
									{ order: 2, durationMinutes: 10 },
								];
					const first = requireAt(sortSchedule(buildSubtests(subtests)), 0, "ordered subtests");
					return {
						...base,
						subtests,
						alreadyFinished: false,
						allSubtestsFinishedAttemptOngoing: false,
						t1Seconds: first.durationMinutes * 60 + 90,
					};
				},
			},
			{
				name: "chain-finished",
				enters: ["chain-finished"],
				build: (base): ReconcileHistory => ({
					...base,
					subtests: base.subtests.length >= 1 ? base.subtests : [{ order: 1, durationMinutes: 10 }],
					alreadyFinished: false,
					allSubtestsFinishedAttemptOngoing: false,
					t1Seconds: 12_000,
				}),
			},
		],
	},
	resolve: (history) => {
		const subtests = buildSubtests(history.subtests);
		const startMs = BASE_MS + history.startOffsetMinutes * MINUTE_MS;
		const initial = makeInitialState(
			subtests,
			history.alreadyFinished,
			startMs,
			history.allSubtestsFinishedAttemptOngoing,
		);
		const nowMs = startMs + history.t1Seconds * 1000;
		const ordered = sortSchedule(subtests);
		const secondDeadlineMs =
			ordered.length >= 2
				? startMs +
					(requireAt(ordered, 0, "ordered subtests").durationMinutes +
						1 +
						requireAt(ordered, 1, "ordered subtests").durationMinutes) *
						MINUTE_MS
				: null;
		return {
			initial,
			nowMs,
			isEmpty: subtests.length === 0,
			allSubtestsFinishedAttemptOngoing: history.allSubtestsFinishedAttemptOngoing && !history.alreadyFinished,
			secondDeadlineMs,
		};
	},
	model: (plan) => ({
		secondMutationCount: 0,
		clearsBreakWhenFinished: plan.isEmpty || plan.allSubtestsFinishedAttemptOngoing,
	}),
	driver: (plan, observe) => {
		const now = new Date(plan.nowMs);
		runSafely(observe, () => {
			const first = reconcileTimeline(plan.initial, now);
			if (plan.isEmpty && plan.initial.attemptStatus !== "finished") {
				observe("reach", "empty-schedule");
			} else if (plan.allSubtestsFinishedAttemptOngoing) {
				observe("reach", "all-subtests-finished");
			} else if (plan.initial.attemptStatus === "finished") {
				observe("reach", "already-finished");
			} else if (plan.secondDeadlineMs !== null && plan.nowMs === plan.secondDeadlineMs) {
				observe("reach", "exact-second-deadline");
			} else if (first.phase.phase === "break") {
				observe("reach", "in-break");
			} else if (first.phase.phase === "finished") {
				observe("reach", "chain-finished");
			} else if (first.mutations.length === 0) {
				observe("reach", "before-expiry");
			} else {
				observe("reach", "chain-advanced");
			}
			const afterFirst = applyMutations(plan.initial, first.mutations);
			const second = reconcileTimeline(afterFirst, now);
			observe("secondMutationCount", second.mutations.length);
			observe("firstPhase", first.phase.phase);
			observe(
				"firstAutoSubmittedId",
				first.phase.phase === "ongoing_subtest" ? null : first.phase.autoSubmittedSubtestId,
			);
			observe("afterFirstBreakMs", afterFirst.breakEndsAt ? afterFirst.breakEndsAt.getTime() : null);
			observe("afterFirstStatus", afterFirst.attemptStatus);
		});
	},
	check: (plan, observations, expected) => {
		const err = checkNoError(observations, "reconcile-idempotency");
		if (err) return err;
		const idemp = differs(
			"secondMutationCount",
			"reconcile-idempotency",
			findObservation(observations, "secondMutationCount"),
			expected.secondMutationCount,
		);
		if (idemp) return idemp;
		if (expected.clearsBreakWhenFinished) {
			return (
				differs("firstPhase", "reconcile-idempotency", findObservation(observations, "firstPhase"), "finished") ??
				differs(
					"afterFirstStatus",
					"reconcile-idempotency",
					findObservation(observations, "afterFirstStatus"),
					"finished",
				) ??
				differs(
					"afterFirstBreakMs",
					"reconcile-idempotency",
					findObservation(observations, "afterFirstBreakMs"),
					null,
				) ??
				(plan.isEmpty
					? differs(
							"firstAutoSubmittedId",
							"reconcile-idempotency",
							findObservation(observations, "firstAutoSubmittedId"),
							null,
						)
					: undefined) ??
				pass
			);
		}
		return pass;
	},
	calibrations: [
		{
			name: "extra-second-mutation",
			law: "reconcile-idempotency",
			history: { constructed: "in-break" },
			corrupt: (trace) =>
				trace.map((observation) =>
					observation.checkpoint === "secondMutationCount" ? { ...observation, value: 1 } : observation,
				),
		},
	],
});

oracleProperty({
	id: "timeline/reconcile-path-independence",
	owns: ["src/features/tryout/domain.ts#reconcileTimeline"],
	law: {
		statement:
			"For every valid attempt state s and monotonic timestamps t1 <= t2, reconciling s directly at t2 produces the same persisted state as reconciling at t1, applying its mutations, and reconciling at t2.",
		authority:
			"packages/api/src/features/tryout/timeline.test.ts:102-199, 231-300; Decision by sultandevin, 2026-12-08",
		limits: "Compares normalized persisted attempt state across two monotonic timestamps t1 <= t2.",
	},
	histories: {
		arbitrary: nonEmptyHistoryArb,
		states: ["same-time", "cross-break", "finish-by-t2"],
		runs: 120,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "same-time",
				enters: ["same-time"],
				build: (base): ReconcileHistory => ({ ...base, t2DeltaSeconds: 0 }),
			},
			{
				name: "cross-break",
				enters: ["cross-break"],
				build: (base): ReconcileHistory => {
					const subtests =
						base.subtests.length >= 2
							? base.subtests
							: [
									{ order: 1, durationMinutes: 10 },
									{ order: 2, durationMinutes: 10 },
								];
					const first = requireAt(sortSchedule(buildSubtests(subtests)), 0, "ordered subtests");
					return {
						...base,
						subtests,
						t1Seconds: first.durationMinutes * 60 + 20,
						t2DeltaSeconds: 90,
					};
				},
			},
			{
				name: "finish-by-t2",
				enters: ["finish-by-t2"],
				build: (base): ReconcileHistory => ({
					...base,
					t1Seconds: 600,
					t2DeltaSeconds: 12_000,
				}),
			},
		],
	},
	resolve: (history) => {
		const subtests = buildSubtests(history.subtests);
		const startMs = BASE_MS + history.startOffsetMinutes * MINUTE_MS;
		const initial = makeInitialState(subtests, false, startMs);
		const t1Ms = startMs + history.t1Seconds * 1000;
		const t2Ms = t1Ms + history.t2DeltaSeconds * 1000;
		return { initial, t1Ms, t2Ms };
	},
	model: () => true,
	driver: (plan, observe) => {
		const t1 = new Date(plan.t1Ms);
		const t2 = new Date(plan.t2Ms);
		runSafely(observe, () => {
			const directRes = reconcileTimeline(plan.initial, t2);
			const directState = normalizeState(applyMutations(plan.initial, directRes.mutations));

			const step1Res = reconcileTimeline(plan.initial, t1);
			const step1State = applyMutations(plan.initial, step1Res.mutations);
			const step2Res = reconcileTimeline(step1State, t2);
			const steppedState = normalizeState(applyMutations(step1State, step2Res.mutations));

			if (plan.t1Ms === plan.t2Ms) observe("reach", "same-time");
			if (step1Res.phase.phase === "break" && step2Res.phase.phase !== "break") observe("reach", "cross-break");
			if (directState.attemptStatus === "finished") observe("reach", "finish-by-t2");

			observe("directState", directState);
			observe("steppedState", steppedState);
		});
	},
	check: (_plan, observations) =>
		checkNoError(observations, "reconcile-path-independence") ??
		differs(
			"steppedState",
			"reconcile-path-independence",
			findObservation(observations, "steppedState"),
			findObservation(observations, "directState"),
		) ??
		pass,
	calibrations: [
		{
			name: "drifted-stepped-deadline",
			law: "reconcile-path-independence",
			history: { constructed: "cross-break" },
			corrupt: (trace) =>
				trace.map((observation) => {
					const state = observation.value;
					if (
						observation.checkpoint !== "steppedState" ||
						typeof state !== "object" ||
						state === null ||
						!("attemptDeadlineMs" in state) ||
						typeof state.attemptDeadlineMs !== "number"
					) {
						return observation;
					}
					return { ...observation, value: { ...state, attemptDeadlineMs: state.attemptDeadlineMs + 1000 } };
				}),
		},
	],
});

oracleProperty({
	id: "timeline/order-and-break-schedule",
	owns: ["src/features/tryout/domain.ts#reconcileTimeline"],
	law: {
		statement:
			"For every attempt with subtests in any input array order, subtests run strictly in (order, id) ascending order, each non-final completion opens a 60-second break, and each opened subtest has deadline = startedAt + durationMinutes * 60_000.",
		authority:
			"packages/api/src/features/tryout/timeline.test.ts:102-199, 236, 491-530; Decision by sultandevin, 2026-12-08",
		limits: "Checks full timeline progression from initial subtest through full completion.",
	},
	histories: {
		arbitrary: multiSubtestHistoryArb,
		states: ["unsorted-input", "equal-order-tiebreak"],
		runs: 100,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "unsorted-input",
				enters: ["unsorted-input"],
				build: (base): ReconcileHistory => ({
					...base,
					subtests: [
						{ order: 3, durationMinutes: 10 },
						{ order: 1, durationMinutes: 15 },
						{ order: 2, durationMinutes: 20 },
					],
				}),
			},
			{
				name: "equal-order-tiebreak",
				enters: ["equal-order-tiebreak"],
				build: (base): ReconcileHistory => ({
					...base,
					subtests: [
						{ order: 2, durationMinutes: 10 },
						{ order: 2, durationMinutes: 12 },
					],
				}),
			},
		],
	},
	resolve: (history) => {
		const subtests = buildSubtests(history.subtests);
		const startMs = BASE_MS + history.startOffsetMinutes * MINUTE_MS;
		const initial = makeInitialState(subtests, false, startMs);
		const ordered = sortSchedule(subtests);
		const endMs = modelOverallDeadlineMs(
			startMs,
			ordered.map((subtest) => subtest.durationMinutes),
		);
		return { initial, ordered, startMs, endMs };
	},
	model: (plan) => {
		let cursorMs = plan.startMs;
		const windows: { subtestId: number; startedAtMs: number; deadlineMs: number }[] = [];
		for (const subtest of plan.ordered) {
			const deadlineMs = cursorMs + subtest.durationMinutes * MINUTE_MS;
			windows.push({ subtestId: subtest.id, startedAtMs: cursorMs, deadlineMs });
			cursorMs = deadlineMs + BREAK_MS;
		}
		return windows;
	},
	driver: (plan, observe) => {
		const rawOrders = plan.initial.subtests.map((subtest) => subtest.order);
		const hasUnsorted = rawOrders.some((order, i) => {
			const previous = rawOrders[i - 1];
			return previous !== undefined && order < previous;
		});
		const hasTie = new Set(rawOrders).size < rawOrders.length;
		if (hasUnsorted) observe("reach", "unsorted-input");
		if (hasTie) observe("reach", "equal-order-tiebreak");

		runSafely(observe, () => {
			const res = reconcileTimeline(plan.initial, new Date(plan.endMs + MINUTE_MS));
			const finalState = applyMutations(plan.initial, res.mutations);
			const actualWindows = [...finalState.subtestAttempts]
				.sort((left, right) => left.startedAt.getTime() - right.startedAt.getTime())
				.map((sa) => ({
					subtestId: sa.subtestId,
					startedAtMs: sa.startedAt.getTime(),
					deadlineMs: sa.deadline.getTime(),
				}));
			observe("windows", actualWindows);
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "order-and-break-schedule") ??
		differs("windows", "order-and-break-schedule", findObservation(observations, "windows"), expected) ??
		pass,
	calibrations: [
		{
			name: "wrong-subtest-order",
			law: "order-and-break-schedule",
			history: { constructed: "unsorted-input" },
			corrupt: (trace) =>
				trace.map((observation) => {
					const list = observation.value;
					if (observation.checkpoint !== "windows" || !Array.isArray(list)) return observation;
					return { ...observation, value: list.toReversed() };
				}),
		},
	],
});

oracleProperty({
	id: "timeline/timeout-submit-equals-reconcile",
	owns: ["src/features/tryout/domain.ts#planSubmitSubtest"],
	law: {
		statement:
			"For every ongoing subtest with now >= deadline, planSubmitSubtest(s, ongoing.subtestId, now) yields the same resulting state as reconcileTimeline(s, now) with autoCompletedByTimer: true.",
		authority:
			"packages/api/src/features/tryout/timeline.test.ts:567-606, 638-704, 820-862; Decision by sultandevin, 2026-12-08",
		limits: "Covers active ongoing subtests submitted at or after their deadline.",
	},
	histories: {
		arbitrary: nonEmptyHistoryArb,
		states: [
			"single-subtest-timeout",
			"exact-deadline",
			"during-break-timeout",
			"chain-ongoing-timeout",
			"late-complete",
		],
		runs: 120,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "single-subtest-timeout",
				enters: ["single-subtest-timeout"],
				build: (base): ReconcileHistory => ({
					...base,
					subtests: [base.subtests[0] ?? { order: 1, durationMinutes: 10 }],
					t1Seconds: 0,
				}),
			},
			{
				name: "exact-deadline",
				enters: ["exact-deadline"],
				build: (base): ReconcileHistory => ({
					...base,
					subtests:
						base.subtests.length >= 2
							? base.subtests
							: [
									{ order: 1, durationMinutes: 10 },
									{ order: 2, durationMinutes: 10 },
								],
					t1Seconds: 0,
				}),
			},
			{
				name: "during-break-timeout",
				enters: ["during-break-timeout"],
				build: (base): ReconcileHistory => ({
					...base,
					subtests:
						base.subtests.length >= 2
							? base.subtests
							: [
									{ order: 1, durationMinutes: 10 },
									{ order: 2, durationMinutes: 10 },
								],
					t1Seconds: 20,
				}),
			},
			{
				name: "chain-ongoing-timeout",
				enters: ["chain-ongoing-timeout"],
				build: (base): ReconcileHistory => ({
					...base,
					subtests:
						base.subtests.length >= 2
							? base.subtests
							: [
									{ order: 1, durationMinutes: 10 },
									{ order: 2, durationMinutes: 10 },
								],
					t1Seconds: 90,
				}),
			},
			{
				name: "late-complete",
				enters: ["late-complete"],
				build: (base): ReconcileHistory => ({
					...base,
					subtests:
						base.subtests.length >= 2
							? base.subtests
							: [
									{ order: 1, durationMinutes: 10 },
									{ order: 2, durationMinutes: 10 },
								],
					t1Seconds: 12_000,
				}),
			},
		],
	},
	resolve: (history) => {
		const subtests = buildSubtests(history.subtests);
		const startMs = BASE_MS + history.startOffsetMinutes * MINUTE_MS;
		const baseInitial = makeInitialState(subtests, false, startMs);
		const initial: AttemptTimelineInput =
			subtests.length === 1
				? { ...baseInitial, breakEndsAt: new Date(baseInitial.attemptDeadline.getTime() + BREAK_MS) }
				: baseInitial;
		const first = requireAt(initial.subtestAttempts, 0, "initial subtestAttempts");
		const nowMs = first.deadline.getTime() + history.t1Seconds * 1000;
		return {
			initial,
			activeSubtestId: first.subtestId,
			exactDeadlineMs: first.deadline.getTime(),
			isSingleSubtest: subtests.length === 1,
			nowMs,
		};
	},
	model: () => ({ autoCompletedByTimer: true }),
	driver: (plan, observe) => {
		const now = new Date(plan.nowMs);
		runSafely(observe, () => {
			const rec = reconcileTimeline(plan.initial, now);
			const recState = normalizeState(applyMutations(plan.initial, rec.mutations));

			const sub = planSubmitSubtest(plan.initial, plan.activeSubtestId, now);
			if (plan.isSingleSubtest) observe("reach", "single-subtest-timeout");
			if (!plan.isSingleSubtest && plan.nowMs === plan.exactDeadlineMs) observe("reach", "exact-deadline");
			if (rec.phase.phase === "break") observe("reach", "during-break-timeout");
			if (rec.phase.phase === "ongoing_subtest") observe("reach", "chain-ongoing-timeout");
			if (!plan.isSingleSubtest && rec.phase.phase === "finished") observe("reach", "late-complete");

			const expectedOutcome =
				rec.phase.phase === "finished"
					? { kind: "completed", nextSubtestId: null, breakDeadlineMs: null }
					: rec.phase.phase === "break"
						? { kind: "next", nextSubtestId: rec.phase.nextSubtestId, breakDeadlineMs: rec.phase.breakEndsAt.getTime() }
						: { kind: "next", nextSubtestId: rec.phase.subtestId, breakDeadlineMs: null };

			observe("reconcileState", recState);
			observe("expectedOutcome", expectedOutcome);
			if (sub.kind === "invalid") {
				observe("submitOutcome", { kind: "invalid", nextSubtestId: null, breakDeadlineMs: null });
				return;
			}
			observe("submitOutcome", {
				kind: sub.kind,
				nextSubtestId: sub.kind === "next" ? sub.nextSubtestId : null,
				breakDeadlineMs: sub.kind === "next" && sub.breakDeadline ? sub.breakDeadline.getTime() : null,
			});
			observe("submitState", normalizeState(applyMutations(plan.initial, sub.mutations)));
			observe("autoCompletedByTimer", sub.autoCompletedByTimer);
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "timeout-submit-equals-reconcile") ??
		differs(
			"submitOutcome",
			"timeout-submit-equals-reconcile",
			findObservation(observations, "submitOutcome"),
			findObservation(observations, "expectedOutcome"),
		) ??
		differs(
			"autoCompletedByTimer",
			"timeout-submit-equals-reconcile",
			findObservation(observations, "autoCompletedByTimer"),
			expected.autoCompletedByTimer,
		) ??
		differs(
			"submitState",
			"timeout-submit-equals-reconcile",
			findObservation(observations, "submitState"),
			findObservation(observations, "reconcileState"),
		) ??
		pass,
	calibrations: [
		{
			name: "wrong-auto-flag",
			law: "timeout-submit-equals-reconcile",
			history: { constructed: "exact-deadline" },
			corrupt: (trace) =>
				trace.map((observation) =>
					observation.checkpoint === "autoCompletedByTimer" ? { ...observation, value: false } : observation,
				),
		},
	],
});

oracleProperty({
	id: "timeline/skip-break-shrinks-deadline",
	owns: ["src/features/tryout/domain.ts#planStartSubtest"],
	law: {
		statement:
			"For every attempt in a break with now < breakEndsAt, planStartSubtest(s, nextSubtestId, now) starts nextSubtestId at now for its full duration, clears breakEndsAt, and sets overallDeadline to computeOverallDeadline(now, remaining).",
		authority:
			"packages/api/src/features/tryout/timeline.test.ts:891-936, 985-1037; Decision by sultandevin, 2026-12-08",
		limits: "Covers attempts in a persisted break or transitioning into a break right after previous subtest expiry.",
	},
	histories: {
		arbitrary: multiSubtestHistoryArb,
		states: ["early-skip", "near-break-end", "skip-right-after-expiry"],
		runs: 100,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "early-skip",
				enters: ["early-skip"],
				build: (base): ReconcileHistory => ({ ...base, skipBreakSeconds: 5, skipFromExpiredOngoing: false }),
			},
			{
				name: "near-break-end",
				enters: ["near-break-end"],
				build: (base): ReconcileHistory => ({ ...base, skipBreakSeconds: 59, skipFromExpiredOngoing: false }),
			},
			{
				name: "skip-right-after-expiry",
				enters: ["skip-right-after-expiry"],
				build: (base): ReconcileHistory => ({ ...base, skipBreakSeconds: 20, skipFromExpiredOngoing: true }),
			},
		],
	},
	resolve: (history) => {
		const subtests = buildSubtests(history.subtests);
		const ordered = sortSchedule(subtests);
		const startMs = BASE_MS + history.startOffsetMinutes * MINUTE_MS;
		const first = requireAt(ordered, 0, "ordered subtests");
		const second = requireAt(ordered, 1, "ordered subtests");
		const remaining = ordered.slice(1);
		if (history.skipFromExpiredOngoing) {
			const initial = makeInitialState(subtests, false, startMs);
			const firstDeadlineMs = startMs + first.durationMinutes * MINUTE_MS;
			const skipAtMs = firstDeadlineMs + history.skipBreakSeconds * 1000;
			return {
				state: initial,
				nextSubtest: second,
				remaining,
				skipAtMs,
				skipBreakSeconds: history.skipBreakSeconds,
				skipFromExpiredOngoing: true,
			};
		}
		const submitMs = startMs + Math.min(history.submitEarlySeconds, first.durationMinutes * 60 - 1) * 1000;
		const breakEndsAtMs = submitMs + BREAK_MS;
		const breakState: AttemptTimelineInput = {
			attemptStatus: "ongoing",
			attemptDeadline: new Date(
				modelOverallDeadlineMs(
					breakEndsAtMs,
					remaining.map((subtest) => subtest.durationMinutes),
				),
			),
			breakEndsAt: new Date(breakEndsAtMs),
			subtests,
			subtestAttempts: [
				{
					id: 1,
					subtestId: first.id,
					startedAt: new Date(startMs),
					deadline: new Date(startMs + first.durationMinutes * MINUTE_MS),
					completedAt: new Date(submitMs),
					status: "finished",
					autoSubmitted: false,
				},
			],
		};
		const skipAtMs = submitMs + history.skipBreakSeconds * 1000;
		return {
			state: breakState,
			nextSubtest: second,
			remaining,
			skipAtMs,
			skipBreakSeconds: history.skipBreakSeconds,
			skipFromExpiredOngoing: false,
		};
	},
	model: (plan) => ({
		kind: "start",
		subtestId: plan.nextSubtest.id,
		startedAtMs: plan.skipAtMs,
		deadlineMs: plan.skipAtMs + plan.nextSubtest.durationMinutes * MINUTE_MS,
		breakEndsAtMs: null,
		overallDeadlineMs: modelOverallDeadlineMs(
			plan.skipAtMs,
			plan.remaining.map((subtest) => subtest.durationMinutes),
		),
		firstSubtestStatus: "finished",
	}),
	driver: (plan, observe) => {
		if (plan.skipFromExpiredOngoing) {
			observe("reach", "skip-right-after-expiry");
		} else {
			if (plan.skipBreakSeconds <= 10) observe("reach", "early-skip");
			if (plan.skipBreakSeconds >= 50) observe("reach", "near-break-end");
		}

		runSafely(observe, () => {
			const res = planStartSubtest(plan.state, plan.nextSubtest.id, new Date(plan.skipAtMs));
			if (res.kind !== "start") {
				observe("result", { kind: res.kind });
				return;
			}
			const after = applyMutations(plan.state, res.mutations);
			const firstStatus = after.subtestAttempts.find((sa) => sa.id === 1)?.status;
			observe("result", {
				kind: res.kind,
				subtestId: res.subtestId,
				startedAtMs: res.startedAt.getTime(),
				deadlineMs: res.deadline.getTime(),
				breakEndsAtMs: after.breakEndsAt ? after.breakEndsAt.getTime() : null,
				overallDeadlineMs: after.attemptDeadline.getTime(),
				firstSubtestStatus: firstStatus,
			});
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "skip-break-shrinks-deadline") ??
		differs("result", "skip-break-shrinks-deadline", findObservation(observations, "result"), expected) ??
		pass,
	calibrations: [
		{
			name: "unshrunk-overall-deadline",
			law: "skip-break-shrinks-deadline",
			history: { constructed: "early-skip" },
			corrupt: (trace) =>
				trace.map((observation) => {
					const result = observation.value;
					if (
						observation.checkpoint !== "result" ||
						typeof result !== "object" ||
						result === null ||
						!("overallDeadlineMs" in result)
					) {
						return observation;
					}
					return {
						...observation,
						value: { ...result, overallDeadlineMs: Number(result.overallDeadlineMs) + BREAK_MS },
					};
				}),
		},
	],
});

oracleProperty({
	id: "timeline/no-throw-on-valid-input",
	owns: [
		"src/features/tryout/domain.ts#computeOverallDeadline",
		"src/features/tryout/domain.ts#reconcileTimeline",
		"src/features/tryout/domain.ts#planStartSubtest",
		"src/features/tryout/domain.ts#planSubmitSubtest",
	],
	law: {
		statement:
			"For every valid AttemptTimelineInput and finite now, computeOverallDeadline, reconcileTimeline, planStartSubtest, and planSubmitSubtest return without throwing.",
		authority: "Decision by sultandevin, 2026-12-08",
		limits: "Covers finite timestamps and schedules with 0 to 6 subtests.",
	},
	histories: {
		arbitrary: scheduleHistoryArb,
		states: ["empty-schedule", "populated-schedule"],
		runs: 100,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "empty-schedule",
				enters: ["empty-schedule"],
				build: (base): ScheduleHistory => ({ ...base, subtests: [] }),
			},
			{
				name: "populated-schedule",
				enters: ["populated-schedule"],
				build: (base): ScheduleHistory => ({
					...base,
					subtests: base.subtests.length > 0 ? base.subtests : [{ order: 1, durationMinutes: 15 }],
				}),
			},
		],
	},
	resolve: (history) => {
		const startMs = BASE_MS + history.baseOffsetMinutes * MINUTE_MS;
		const subtests = buildSubtests(history.subtests);
		const state = makeInitialState(subtests, false, startMs);
		return { state, subtests, nowMs: startMs + 300_000 };
	},
	model: () => "ok",
	driver: (plan, observe) => {
		observe("reach", plan.subtests.length === 0 ? "empty-schedule" : "populated-schedule");
		const now = new Date(plan.nowMs);
		runSafely(observe, () => {
			computeOverallDeadline(now, plan.subtests);
			reconcileTimeline(plan.state, now);
			planStartSubtest(plan.state, plan.subtests[0]?.id ?? 999, now);
			planSubmitSubtest(plan.state, plan.subtests[0]?.id ?? 999, now);
			observe("status", "ok");
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "no-throw-on-valid-input") ??
		differs("status", "no-throw-on-valid-input", findObservation(observations, "status"), expected) ??
		pass,
	calibrations: [
		{
			name: "thrown-error",
			law: "no-throw-on-valid-input",
			history: { constructed: "populated-schedule" },
			corrupt: (trace) =>
				trace.map((observation) =>
					observation.checkpoint === "status" ? { ...observation, value: "boom" } : observation,
				),
		},
	],
});

type SubmitRetryHistory = {
	subtests: RawSubtest[];
	startOffsetMinutes: number;
	autoSubmitted: boolean;
	retryMode: "finished-attempt" | "in-break" | "in-break-next-ongoing" | "after-break-active" | "after-attempt-elapsed";
	retryDeltaSeconds: number;
};

const submitRetryHistoryArb: fc.Arbitrary<SubmitRetryHistory> = fc.record({
	subtests: fc.array(rawSubtestArb, { minLength: 2, maxLength: 4 }),
	startOffsetMinutes: fc.integer({ min: 0, max: 60 }),
	autoSubmitted: fc.boolean(),
	retryMode: fc.constantFrom(
		"finished-attempt",
		"in-break",
		"in-break-next-ongoing",
		"after-break-active",
		"after-attempt-elapsed",
	),
	retryDeltaSeconds: fc.integer({ min: 0, max: 50 }),
});

oracleProperty({
	id: "timeline/submit-retry-idempotency-and-expiry",
	owns: ["src/features/tryout/domain.ts#planSubmitSubtest"],
	work: { ratio: 1.4 },
	law: {
		statement:
			"For every already-finished subtest, retrying planSubmitSubtest preserves autoCompletedByTimer, never re-finishes that subtest, returns completed when the attempt is finished or has elapsed past all remaining subtests, and returns next with breakDeadline only while now < breakEndsAt and next subtest is not ongoing.",
		authority:
			"packages/api/src/features/tryout/timeline.test.ts:491-565, 608-636, 706-818; Decision by sultandevin, 2026-12-08",
		limits: "Covers retries on subtest 1 after it is already persisted as finished.",
	},
	histories: {
		arbitrary: submitRetryHistoryArb,
		states: ["finished-attempt", "in-break", "in-break-next-ongoing", "after-break-active", "after-attempt-elapsed"],
		runs: 100,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "retry-finished-attempt",
				enters: ["finished-attempt"],
				build: (base): SubmitRetryHistory => ({ ...base, retryMode: "finished-attempt" }),
			},
			{
				name: "retry-in-break",
				enters: ["in-break"],
				build: (base): SubmitRetryHistory => ({ ...base, retryMode: "in-break", retryDeltaSeconds: 20 }),
			},
			{
				name: "retry-in-break-next-ongoing",
				enters: ["in-break-next-ongoing"],
				build: (base): SubmitRetryHistory => ({ ...base, retryMode: "in-break-next-ongoing", retryDeltaSeconds: 20 }),
			},
			{
				name: "retry-after-break-active",
				enters: ["after-break-active"],
				build: (base): SubmitRetryHistory => ({ ...base, retryMode: "after-break-active" }),
			},
			{
				name: "retry-after-attempt-elapsed",
				enters: ["after-attempt-elapsed"],
				build: (base): SubmitRetryHistory => ({ ...base, retryMode: "after-attempt-elapsed", retryDeltaSeconds: 0 }),
			},
		],
	},
	resolve: (history) => {
		const subtests = buildSubtests(history.subtests);
		const ordered = sortSchedule(subtests);
		const startMs = BASE_MS + history.startOffsetMinutes * MINUTE_MS;
		const first = requireAt(ordered, 0, "ordered subtests");
		const second = requireAt(ordered, 1, "ordered subtests");
		const completedAtMs = startMs + first.durationMinutes * MINUTE_MS;
		const breakEndsAtMs = completedAtMs + BREAK_MS;
		const remaining = ordered.slice(1);
		const overallDeadlineMs = modelOverallDeadlineMs(
			breakEndsAtMs,
			remaining.map((subtest) => subtest.durationMinutes),
		);

		const subtestAttempts: PersistedSubtestAttempt[] = [
			{
				id: 1,
				subtestId: first.id,
				startedAt: new Date(startMs),
				deadline: new Date(completedAtMs),
				completedAt: new Date(completedAtMs),
				status: "finished",
				autoSubmitted: history.autoSubmitted,
			},
		];
		if (history.retryMode === "in-break-next-ongoing") {
			subtestAttempts.push({
				id: 2,
				subtestId: second.id,
				startedAt: new Date(completedAtMs + 5000),
				deadline: new Date(completedAtMs + 5000 + second.durationMinutes * MINUTE_MS),
				completedAt: null,
				status: "ongoing",
				autoSubmitted: false,
			});
		}

		const state: AttemptTimelineInput = {
			attemptStatus: history.retryMode === "finished-attempt" ? "finished" : "ongoing",
			attemptDeadline: new Date(overallDeadlineMs),
			breakEndsAt: history.retryMode === "finished-attempt" ? null : new Date(breakEndsAtMs),
			subtests,
			subtestAttempts,
		};

		const nowMs =
			history.retryMode === "in-break" || history.retryMode === "in-break-next-ongoing"
				? completedAtMs + history.retryDeltaSeconds * 1000
				: history.retryMode === "after-break-active"
					? breakEndsAtMs
					: overallDeadlineMs + history.retryDeltaSeconds * 1000;

		return {
			state,
			firstSubtestId: first.id,
			secondSubtestId: second.id,
			breakEndsAtMs,
			autoSubmitted: history.autoSubmitted,
			retryMode: history.retryMode,
			nowMs,
		};
	},
	model: (plan) => {
		if (plan.retryMode === "finished-attempt" || plan.retryMode === "after-attempt-elapsed") {
			return {
				kind: "completed",
				nextSubtestId: null,
				breakDeadlineMs: null,
				autoCompletedByTimer: plan.autoSubmitted,
				reFinishedFirst: false,
			};
		}
		return {
			kind: "next",
			nextSubtestId: plan.secondSubtestId,
			breakDeadlineMs: plan.retryMode === "in-break" ? plan.breakEndsAtMs : null,
			autoCompletedByTimer: plan.autoSubmitted,
			reFinishedFirst: false,
		};
	},
	driver: (plan, observe) => {
		observe("reach", plan.retryMode);
		runSafely(observe, () => {
			const res = planSubmitSubtest(plan.state, plan.firstSubtestId, new Date(plan.nowMs));
			if (res.kind === "invalid") {
				observe("result", { kind: "invalid" });
				return;
			}
			const reFinishedFirst = res.mutations.some(
				(mutation) => mutation.kind === "finish_subtest" && mutation.subtestId === plan.firstSubtestId,
			);
			observe("result", {
				kind: res.kind,
				nextSubtestId: res.kind === "next" ? res.nextSubtestId : null,
				breakDeadlineMs: res.kind === "next" && res.breakDeadline ? res.breakDeadline.getTime() : null,
				autoCompletedByTimer: res.autoCompletedByTimer,
				reFinishedFirst,
			});
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "submit-retry-idempotency-and-expiry") ??
		differs("result", "submit-retry-idempotency-and-expiry", findObservation(observations, "result"), expected) ??
		pass,
	calibrations: [
		{
			name: "wrong-retry-kind",
			law: "submit-retry-idempotency-and-expiry",
			history: { constructed: "retry-finished-attempt" },
			corrupt: (trace) =>
				trace.map((observation) => {
					const result = observation.value;
					if (observation.checkpoint !== "result" || typeof result !== "object" || result === null) return observation;
					return { ...observation, value: { ...result, kind: "next" } };
				}),
		},
	],
});

type StartGuardHistory = {
	subtests: RawSubtest[];
	startOffsetMinutes: number;
	caseKind:
		| "unknown-subtest"
		| "finished-attempt-existing"
		| "finished-attempt-unstarted"
		| "prereq-not-finished"
		| "existing-unexpired"
		| "existing-expired"
		| "start-after-break-ends";
};

const startGuardHistoryArb: fc.Arbitrary<StartGuardHistory> = fc.record({
	subtests: fc.array(rawSubtestArb, { minLength: 2, maxLength: 4 }),
	startOffsetMinutes: fc.integer({ min: 0, max: 60 }),
	caseKind: fc.constantFrom(
		"unknown-subtest",
		"finished-attempt-existing",
		"finished-attempt-unstarted",
		"prereq-not-finished",
		"existing-unexpired",
		"existing-expired",
		"start-after-break-ends",
	),
});

oracleProperty({
	id: "timeline/start-subtest-idempotency-and-expiry",
	owns: ["src/features/tryout/domain.ts#planStartSubtest"],
	law: {
		statement:
			"For every planStartSubtest call, unknown subtests return subtest_not_found, finished attempts return attempt_finished even for previously persisted subtests, out-of-order starts return prerequisite_not_finished, unexpired ongoing rows return existing with zero mutations, expired ongoing rows are rejected rather than returned as stale ongoing, and starting the next subtest after breakEndsAt starts it at breakEndsAt.",
		authority:
			"packages/api/src/features/tryout/timeline.test.ts:866-889, 938-983, 1039-1070; Decision by sultandevin, 2026-12-08",
		limits: "Covers start guards, post-break reconciliation start, and existing-row expiry handling.",
	},
	histories: {
		arbitrary: startGuardHistoryArb,
		states: [
			"unknown-subtest",
			"finished-attempt-existing",
			"finished-attempt-unstarted",
			"prereq-not-finished",
			"existing-unexpired",
			"existing-expired",
			"start-after-break-ends",
		],
		runs: 100,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "unknown-subtest",
				enters: ["unknown-subtest"],
				build: (base): StartGuardHistory => ({ ...base, caseKind: "unknown-subtest" }),
			},
			{
				name: "finished-attempt-existing",
				enters: ["finished-attempt-existing"],
				build: (base): StartGuardHistory => ({ ...base, caseKind: "finished-attempt-existing" }),
			},
			{
				name: "finished-attempt-unstarted",
				enters: ["finished-attempt-unstarted"],
				build: (base): StartGuardHistory => ({ ...base, caseKind: "finished-attempt-unstarted" }),
			},
			{
				name: "prereq-not-finished",
				enters: ["prereq-not-finished"],
				build: (base): StartGuardHistory => ({ ...base, caseKind: "prereq-not-finished" }),
			},
			{
				name: "existing-unexpired",
				enters: ["existing-unexpired"],
				build: (base): StartGuardHistory => ({ ...base, caseKind: "existing-unexpired" }),
			},
			{
				name: "existing-expired",
				enters: ["existing-expired"],
				build: (base): StartGuardHistory => ({ ...base, caseKind: "existing-expired" }),
			},
			{
				name: "start-after-break-ends",
				enters: ["start-after-break-ends"],
				build: (base): StartGuardHistory => ({ ...base, caseKind: "start-after-break-ends" }),
			},
		],
	},
	resolve: (history) => {
		const subtests = buildSubtests(history.subtests);
		const ordered = sortSchedule(subtests);
		const startMs = BASE_MS + history.startOffsetMinutes * MINUTE_MS;
		const first = requireAt(ordered, 0, "ordered subtests");
		const second = requireAt(ordered, 1, "ordered subtests");
		const isFinished =
			history.caseKind === "finished-attempt-existing" || history.caseKind === "finished-attempt-unstarted";
		const firstDeadlineMs = startMs + first.durationMinutes * MINUTE_MS;
		const breakEndsAtMs = firstDeadlineMs + BREAK_MS;
		const state = makeInitialState(subtests, isFinished, startMs);
		const targetSubtestId =
			history.caseKind === "unknown-subtest"
				? 999
				: history.caseKind === "finished-attempt-unstarted" ||
					  history.caseKind === "prereq-not-finished" ||
					  history.caseKind === "start-after-break-ends"
					? second.id
					: first.id;
		const nowMs =
			history.caseKind === "existing-expired"
				? firstDeadlineMs
				: history.caseKind === "start-after-break-ends"
					? breakEndsAtMs + 30_000
					: startMs + 30_000;
		return {
			state,
			targetSubtestId,
			nowMs,
			breakEndsAtMs,
			secondDuration: second.durationMinutes,
			caseKind: history.caseKind,
		};
	},
	model: (plan) => {
		if (plan.caseKind === "unknown-subtest") return { kind: "invalid", reason: "subtest_not_found" };
		if (plan.caseKind === "finished-attempt-existing" || plan.caseKind === "finished-attempt-unstarted") {
			return { kind: "invalid", reason: "attempt_finished" };
		}
		if (plan.caseKind === "prereq-not-finished" || plan.caseKind === "existing-expired") {
			return { kind: "invalid", reason: "prerequisite_not_finished" };
		}
		if (plan.caseKind === "existing-unexpired") return { kind: "existing", status: "ongoing", mutationCount: 0 };
		return {
			kind: "start",
			status: "ongoing",
			startedAtMs: plan.breakEndsAtMs,
			deadlineMs: plan.breakEndsAtMs + plan.secondDuration * MINUTE_MS,
		};
	},
	driver: (plan, observe) => {
		observe("reach", plan.caseKind);
		runSafely(observe, () => {
			const res = planStartSubtest(plan.state, plan.targetSubtestId, new Date(plan.nowMs));
			if (res.kind === "invalid") {
				observe("outcome", { kind: "invalid", reason: res.reason });
				return;
			}
			if (res.kind === "existing") {
				observe("outcome", {
					kind: "existing",
					status: res.subtestAttempt.status,
					mutationCount: res.mutations.length,
				});
				return;
			}
			observe("outcome", {
				kind: "start",
				status: res.status,
				startedAtMs: res.startedAt.getTime(),
				deadlineMs: res.deadline.getTime(),
			});
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "start-subtest-idempotency-and-expiry") ??
		differs("outcome", "start-subtest-idempotency-and-expiry", findObservation(observations, "outcome"), expected) ??
		pass,
	calibrations: [
		{
			name: "wrong-invalid-reason",
			law: "start-subtest-idempotency-and-expiry",
			history: { constructed: "unknown-subtest" },
			corrupt: (trace) =>
				trace.map((observation) =>
					observation.checkpoint === "outcome"
						? { ...observation, value: { kind: "invalid", reason: "attempt_finished" } }
						: observation,
				),
		},
	],
});

type InvalidSubmitHistory = {
	subtests: RawSubtest[];
	startOffsetMinutes: number;
	invalidKind: "unknown-subtest" | "not-started-row" | "finished-attempt-ongoing-row";
};

const invalidSubmitHistoryArb: fc.Arbitrary<InvalidSubmitHistory> = fc.record({
	subtests: fc.array(rawSubtestArb, { minLength: 1, maxLength: 4 }),
	startOffsetMinutes: fc.integer({ min: 0, max: 60 }),
	invalidKind: fc.constantFrom("unknown-subtest", "not-started-row", "finished-attempt-ongoing-row"),
});

oracleProperty({
	id: "timeline/submit-invalid-rejection",
	owns: ["src/features/tryout/domain.ts#planSubmitSubtest"],
	law: {
		statement:
			"For every planSubmitSubtest call targeting an unknown subtest, a not_started row, or an ongoing row on an already-finished attempt, planSubmitSubtest returns { kind: 'invalid' }.",
		authority: "Decision by sultandevin, 2026-12-08",
		limits: "Covers invalid submit target states.",
	},
	histories: {
		arbitrary: invalidSubmitHistoryArb,
		states: ["unknown-subtest", "not-started-row", "finished-attempt-ongoing-row"],
		runs: 80,
		fixedSeeds: [1, 42],
		constructed: [
			{
				name: "unknown-subtest",
				enters: ["unknown-subtest"],
				build: (base): InvalidSubmitHistory => ({ ...base, invalidKind: "unknown-subtest" }),
			},
			{
				name: "not-started-row",
				enters: ["not-started-row"],
				build: (base): InvalidSubmitHistory => ({ ...base, invalidKind: "not-started-row" }),
			},
			{
				name: "finished-attempt-ongoing-row",
				enters: ["finished-attempt-ongoing-row"],
				build: (base): InvalidSubmitHistory => ({ ...base, invalidKind: "finished-attempt-ongoing-row" }),
			},
		],
	},
	resolve: (history) => {
		const subtests = buildSubtests(history.subtests);
		const ordered = sortSchedule(subtests);
		const startMs = BASE_MS + history.startOffsetMinutes * MINUTE_MS;
		const first = requireAt(ordered, 0, "ordered subtests");
		const base = makeInitialState(subtests, false, startMs);
		const state: AttemptTimelineInput =
			history.invalidKind === "not-started-row"
				? {
						...base,
						subtestAttempts: [{ ...requireAt(base.subtestAttempts, 0, "base subtestAttempts"), status: "not_started" }],
					}
				: history.invalidKind === "finished-attempt-ongoing-row"
					? { ...base, attemptStatus: "finished" }
					: base;
		const targetSubtestId = history.invalidKind === "unknown-subtest" ? 999 : first.id;
		return { state, targetSubtestId, nowMs: startMs + 30_000, invalidKind: history.invalidKind };
	},
	model: () => ({ kind: "invalid" }),
	driver: (plan, observe) => {
		observe("reach", plan.invalidKind);
		runSafely(observe, () => {
			const res = planSubmitSubtest(plan.state, plan.targetSubtestId, new Date(plan.nowMs));
			observe("result", { kind: res.kind });
		});
	},
	check: (_plan, observations, expected) =>
		checkNoError(observations, "submit-invalid-rejection") ??
		differs("result", "submit-invalid-rejection", findObservation(observations, "result"), expected) ??
		pass,
	calibrations: [
		{
			name: "accepted-invalid-submit",
			law: "submit-invalid-rejection",
			history: { constructed: "unknown-subtest" },
			corrupt: (trace) =>
				trace.map((observation) =>
					observation.checkpoint === "result" ? { ...observation, value: { kind: "completed" } } : observation,
				),
		},
	],
});
