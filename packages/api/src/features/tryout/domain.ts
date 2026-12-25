import { createHash, randomBytes } from "node:crypto";
import type { QuestionType, TryoutCategory } from "@bimbelbeta/contract/common/enums";
import { readTiptapContent } from "@/lib/content-utils";
import type { ReviewQuestion, TryoutQuestion } from "@/types/question";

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

export function scoreComplexChoice(selectedIds: number[], choices: { id: number; isCorrect: boolean }[]): boolean {
	const correctChoiceIds = choices.flatMap((choice) => (choice.isCorrect ? [choice.id] : []));
	if (correctChoiceIds.length === 0) return false;
	const selectedIncorrectChoices = selectedIds.filter((id) => !correctChoiceIds.includes(id));
	const allCorrectSelected = correctChoiceIds.every((id) => selectedIds.includes(id));
	const noIncorrectSelected = selectedIncorrectChoices.length === 0;
	return allCorrectSelected && noIncorrectSelected;
}

export function scoreEssay(userAnswer: string | null | undefined, correctAnswer: string | null | undefined): boolean {
	const userEssay = userAnswer?.trim().toLowerCase() ?? "";
	const correctEssay = correctAnswer?.trim().toLowerCase() ?? "";
	return userEssay.length > 0 && userEssay === correctEssay;
}

export function calcTotalScore(scores: number[], category: TryoutCategory = "utbk"): number {
	if (scores.length === 0) return 0;
	const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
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
		activeSubtests.map((subtest) => getScoreFromMap(subtest.scoringMap, subtest.questionCount, subtest.questionCount)),
	);
}

export type SubtestSchedule = { id: number; order: number; durationMinutes: number };

export type PersistedSubtestAttempt = {
	id: number;
	subtestId: number;
	startedAt: Date;
	deadline: Date;
	completedAt: Date | null;
	status: "not_started" | "ongoing" | "finished";
	autoSubmitted: boolean;
};

export type AttemptTimelineInput = {
	attemptStatus: "not_started" | "ongoing" | "finished";
	attemptDeadline: Date;
	breakEndsAt: Date | null;
	subtests: SubtestSchedule[];
	subtestAttempts: PersistedSubtestAttempt[];
};

export type TimelineMutation =
	| { kind: "finish_subtest"; subtestAttemptId: number; subtestId: number; completedAt: Date; autoSubmitted: boolean }
	| {
			kind: "insert_subtest";
			subtestId: number;
			startedAt: Date;
			deadline: Date;
			status: "ongoing" | "finished";
			completedAt: Date | null;
			autoSubmitted: boolean;
	  }
	| { kind: "set_break"; breakEndsAt: Date | null; overallDeadline: Date }
	| { kind: "finish_attempt"; completedAt: Date };

export type TimelinePhase =
	| { phase: "ongoing_subtest"; subtestId: number; startedAt: Date; deadline: Date }
	| { phase: "break"; nextSubtestId: number; breakEndsAt: Date; autoSubmittedSubtestId: number | null }
	| { phase: "finished"; autoSubmittedSubtestId: number | null };

export type TimelineReconciliation = { mutations: TimelineMutation[]; phase: TimelinePhase };

export type SubmitSubtestPlan =
	| {
			kind: "next";
			nextSubtestId: number;
			breakDeadline: Date | null;
			autoCompletedByTimer: boolean;
			mutations: TimelineMutation[];
	  }
	| { kind: "completed"; autoCompletedByTimer: boolean; mutations: TimelineMutation[] }
	| { kind: "invalid" };

export type StartSubtestPlan =
	| { kind: "existing"; subtestAttempt: PersistedSubtestAttempt; mutations: TimelineMutation[] }
	| {
			kind: "start";
			subtestId: number;
			startedAt: Date;
			deadline: Date;
			status: "ongoing" | "finished";
			completedAt: Date | null;
			autoSubmitted: boolean;
			mutations: TimelineMutation[];
	  }
	| { kind: "invalid"; reason: "subtest_not_found" | "attempt_finished" | "prerequisite_not_finished" };

const MS_PER_MINUTE = 60_000;

export type InsertSubtestMutation = Extract<TimelineMutation, { kind: "insert_subtest" }>;

function prepareContext(input: AttemptTimelineInput) {
	const orderedSubtests = [...input.subtests].sort((left, right) => left.order - right.order || left.id - right.id);
	const attemptBySubtestId = new Map(input.subtestAttempts.map((sa) => [sa.subtestId, sa]));
	return { orderedSubtests, attemptBySubtestId };
}

function remainingUnfinished(
	orderedSubtests: SubtestSchedule[],
	attemptBySubtestId: Map<number, PersistedSubtestAttempt>,
	fromIndex: number,
) {
	return orderedSubtests
		.slice(fromIndex)
		.filter((subtest) => attemptBySubtestId.get(subtest.id)?.status !== "finished");
}

function finishSubtestMutation(
	sa: PersistedSubtestAttempt,
	completedAt: Date,
	autoSubmitted: boolean,
): TimelineMutation {
	return { kind: "finish_subtest", subtestAttemptId: sa.id, subtestId: sa.subtestId, completedAt, autoSubmitted };
}

function openSubtestMutation(subtestId: number, startedAt: Date, deadline: Date): InsertSubtestMutation {
	return {
		kind: "insert_subtest",
		subtestId,
		startedAt,
		deadline,
		status: "ongoing",
		completedAt: null,
		autoSubmitted: false,
	};
}

export function closedSubtestMutation(
	subtestId: number,
	startedAt: Date,
	deadline: Date,
	completedAt: Date,
): InsertSubtestMutation {
	return {
		kind: "insert_subtest",
		subtestId,
		startedAt,
		deadline,
		status: "finished",
		completedAt,
		autoSubmitted: true,
	};
}

export function setBreakMutation(breakEndsAt: Date | null, overallDeadline: Date): TimelineMutation {
	return { kind: "set_break", breakEndsAt, overallDeadline };
}

function finalizeAttemptMutations(completedAt: Date, clearBreak = false): TimelineMutation[] {
	return clearBreak
		? [setBreakMutation(null, completedAt), { kind: "finish_attempt", completedAt }]
		: [{ kind: "finish_attempt", completedAt }];
}

export function computeOverallDeadline(from: Date, remainingSubtests: SubtestSchedule[]): Date {
	const durationMs = remainingSubtests.reduce((sum, subtest) => sum + subtest.durationMinutes * MS_PER_MINUTE, 0);
	const breakMs = Math.max(0, remainingSubtests.length - 1) * MS_PER_MINUTE;
	return new Date(from.getTime() + durationMs + breakMs);
}

function openOrFinalizeWithoutBreak(
	mutations: TimelineMutation[],
	nextSubtest: SubtestSchedule | undefined,
	effectiveEnd: Date,
	attemptDeadline: Date,
	now: Date,
) {
	if (!nextSubtest) {
		mutations.push(...finalizeAttemptMutations(effectiveEnd));
		return null;
	}
	if (now.getTime() >= attemptDeadline.getTime()) {
		const completedAt = effectiveEnd.getTime() > attemptDeadline.getTime() ? effectiveEnd : attemptDeadline;
		mutations.push(...finalizeAttemptMutations(completedAt));
		return null;
	}
	const nextDeadline = new Date(
		Math.min(effectiveEnd.getTime() + nextSubtest.durationMinutes * MS_PER_MINUTE, attemptDeadline.getTime()),
	);
	mutations.push(openSubtestMutation(nextSubtest.id, effectiveEnd, nextDeadline));
	return nextSubtest.id;
}

export function reconcileSubtestExpiry(
	input: AttemptTimelineInput,
	now: Date,
): { mutations: TimelineMutation[]; autoSubmittedSubtestId: number | null } {
	if (input.attemptStatus === "finished") return { mutations: [], autoSubmittedSubtestId: null };

	const { orderedSubtests } = prepareContext(input);
	const ongoing = input.subtestAttempts.find((sa) => sa.status === "ongoing");
	if (!ongoing || now.getTime() < ongoing.deadline.getTime()) {
		return { mutations: [], autoSubmittedSubtestId: null };
	}

	const mutations = [finishSubtestMutation(ongoing, ongoing.deadline, true)];
	const currentIndex = orderedSubtests.findIndex((subtest) => subtest.id === ongoing.subtestId);
	const nextSubtest = currentIndex === -1 ? undefined : orderedSubtests[currentIndex + 1];
	openOrFinalizeWithoutBreak(mutations, nextSubtest, ongoing.deadline, input.attemptDeadline, now);
	return { mutations, autoSubmittedSubtestId: ongoing.subtestId };
}

export function planSubmitSubtest(input: AttemptTimelineInput, targetSubtestId: number, now: Date): SubmitSubtestPlan {
	const { orderedSubtests, attemptBySubtestId } = prepareContext(input);
	const existing = attemptBySubtestId.get(targetSubtestId);
	const currentIndex = orderedSubtests.findIndex((subtest) => subtest.id === targetSubtestId);
	if (!existing || currentIndex === -1) return { kind: "invalid" };

	const remaining = remainingUnfinished(orderedSubtests, attemptBySubtestId, currentIndex + 1);
	if (existing.status === "finished") {
		const [nextUnfinished] = remaining;
		if (input.attemptStatus === "finished" || !nextUnfinished) {
			return { kind: "completed", autoCompletedByTimer: existing.autoSubmitted, mutations: [] };
		}
		if (now.getTime() >= input.attemptDeadline.getTime()) {
			const reconciled = reconcileTimeline(input, now);
			if (reconciled.phase.phase === "finished") {
				return { kind: "completed", autoCompletedByTimer: existing.autoSubmitted, mutations: reconciled.mutations };
			}
		}
		const nextAttempt = attemptBySubtestId.get(nextUnfinished.id);
		const inBreak =
			nextAttempt?.status !== "ongoing" && input.breakEndsAt !== null && now.getTime() < input.breakEndsAt.getTime();
		return {
			kind: "next",
			nextSubtestId: nextUnfinished.id,
			breakDeadline: inBreak ? input.breakEndsAt : null,
			autoCompletedByTimer: existing.autoSubmitted,
			mutations: [],
		};
	}

	if (existing.status !== "ongoing" || input.attemptStatus === "finished") return { kind: "invalid" };

	const isTimeout = now.getTime() >= existing.deadline.getTime();
	const effectiveEnd = isTimeout ? existing.deadline : now;
	const mutations = [finishSubtestMutation(existing, effectiveEnd, isTimeout)];
	if (remaining.length === 0) {
		mutations.push(...finalizeAttemptMutations(effectiveEnd, true));
		return { kind: "completed", autoCompletedByTimer: isTimeout, mutations };
	}
	const breakStart = new Date(effectiveEnd.getTime() + INTER_SUBTEST_BREAK_MS);
	const autoId = isTimeout ? targetSubtestId : null;
	const advanced = advanceFromBreak(input, now, remaining, breakStart, autoId, mutations);
	if (advanced.phase.phase === "finished") {
		return { kind: "completed", autoCompletedByTimer: isTimeout, mutations: advanced.mutations };
	}
	return {
		kind: "next",
		nextSubtestId: advanced.phase.phase === "break" ? advanced.phase.nextSubtestId : advanced.phase.subtestId,
		breakDeadline: advanced.phase.phase === "break" ? advanced.phase.breakEndsAt : null,
		autoCompletedByTimer: isTimeout,
		mutations: advanced.mutations,
	};
}

export const INTER_SUBTEST_BREAK_MS = 60_000;

function startPlan(mutation: InsertSubtestMutation, mutations: TimelineMutation[]): StartSubtestPlan {
	return { ...mutation, kind: "start", mutations };
}

function advanceFromBreak(
	input: AttemptTimelineInput,
	now: Date,
	remainingSubtests: SubtestSchedule[],
	initialBreakEndsAt: Date,
	initialAutoSubmittedId: number | null,
	priorMutations: TimelineMutation[] = [],
): TimelineReconciliation {
	const mutations = [...priorMutations];
	let breakEndsAt = initialBreakEndsAt;
	let autoSubmittedId = initialAutoSubmittedId;

	for (const [index, subtest] of remainingSubtests.entries()) {
		const remaining = remainingSubtests.slice(index);
		if (now.getTime() < breakEndsAt.getTime()) {
			const overallDeadline = computeOverallDeadline(breakEndsAt, remaining);
			const shouldEmit =
				mutations.length > 0 ||
				input.breakEndsAt?.getTime() !== breakEndsAt.getTime() ||
				input.attemptDeadline.getTime() !== overallDeadline.getTime();
			if (shouldEmit) mutations.push(setBreakMutation(breakEndsAt, overallDeadline));
			return {
				mutations,
				phase: { phase: "break", nextSubtestId: subtest.id, breakEndsAt, autoSubmittedSubtestId: autoSubmittedId },
			};
		}

		const cursor = breakEndsAt;
		const subtestDeadline = new Date(cursor.getTime() + subtest.durationMinutes * MS_PER_MINUTE);
		if (now.getTime() < subtestDeadline.getTime()) {
			mutations.push(
				openSubtestMutation(subtest.id, cursor, subtestDeadline),
				setBreakMutation(null, computeOverallDeadline(cursor, remaining)),
			);
			return {
				mutations,
				phase: { phase: "ongoing_subtest", subtestId: subtest.id, startedAt: cursor, deadline: subtestDeadline },
			};
		}

		mutations.push(closedSubtestMutation(subtest.id, cursor, subtestDeadline, subtestDeadline));
		autoSubmittedId = subtest.id;
		if (index === remainingSubtests.length - 1) {
			mutations.push(...finalizeAttemptMutations(subtestDeadline, true));
			return { mutations, phase: { phase: "finished", autoSubmittedSubtestId: subtest.id } };
		}
		breakEndsAt = new Date(subtestDeadline.getTime() + INTER_SUBTEST_BREAK_MS);
	}

	return { mutations, phase: { phase: "finished", autoSubmittedSubtestId: autoSubmittedId } };
}

export function reconcileTimeline(input: AttemptTimelineInput, now: Date): TimelineReconciliation {
	if (input.attemptStatus === "finished") {
		return { mutations: [], phase: { phase: "finished", autoSubmittedSubtestId: null } };
	}

	const { orderedSubtests, attemptBySubtestId } = prepareContext(input);
	if (orderedSubtests.length === 0) {
		return {
			mutations: finalizeAttemptMutations(now, true),
			phase: { phase: "finished", autoSubmittedSubtestId: null },
		};
	}

	const ongoing = input.subtestAttempts.find((sa) => sa.status === "ongoing");
	if (ongoing) {
		if (now.getTime() < ongoing.deadline.getTime()) {
			return {
				mutations: [],
				phase: {
					phase: "ongoing_subtest",
					subtestId: ongoing.subtestId,
					startedAt: ongoing.startedAt,
					deadline: ongoing.deadline,
				},
			};
		}
		const mutations = [finishSubtestMutation(ongoing, ongoing.deadline, true)];
		const ongoingIndex = orderedSubtests.findIndex((subtest) => subtest.id === ongoing.subtestId);
		const remaining =
			ongoingIndex === -1 ? [] : remainingUnfinished(orderedSubtests, attemptBySubtestId, ongoingIndex + 1);
		if (remaining.length === 0) {
			mutations.push(...finalizeAttemptMutations(ongoing.deadline, true));
			return { mutations, phase: { phase: "finished", autoSubmittedSubtestId: ongoing.subtestId } };
		}
		const breakStart = new Date(ongoing.deadline.getTime() + INTER_SUBTEST_BREAK_MS);
		return advanceFromBreak(input, now, remaining, breakStart, ongoing.subtestId, mutations);
	}

	const nextIndex = orderedSubtests.findIndex((subtest) => attemptBySubtestId.get(subtest.id)?.status !== "finished");
	if (nextIndex === -1) {
		const lastSubtest = orderedSubtests.at(-1);
		const lastAttempt = lastSubtest ? attemptBySubtestId.get(lastSubtest.id) : undefined;
		const completedAt = lastAttempt?.completedAt ?? lastAttempt?.deadline ?? now;
		return {
			mutations: finalizeAttemptMutations(completedAt, true),
			phase: { phase: "finished", autoSubmittedSubtestId: lastAttempt?.autoSubmitted ? lastAttempt.subtestId : null },
		};
	}

	let autoSubmittedId: number | null = null;
	for (let index = nextIndex - 1; index >= 0; index--) {
		const previousSubtest = orderedSubtests[index];
		if (!previousSubtest) continue;
		const previous = attemptBySubtestId.get(previousSubtest.id);
		if (previous?.status === "finished") {
			autoSubmittedId = previous.autoSubmitted ? previous.subtestId : null;
			break;
		}
	}

	const remaining = remainingUnfinished(orderedSubtests, attemptBySubtestId, nextIndex);
	return advanceFromBreak(input, now, remaining, input.breakEndsAt ?? now, autoSubmittedId);
}

export function planStartSubtest(input: AttemptTimelineInput, targetSubtestId: number, now: Date): StartSubtestPlan {
	const { orderedSubtests, attemptBySubtestId } = prepareContext(input);
	const targetIndex = orderedSubtests.findIndex((subtest) => subtest.id === targetSubtestId);
	const target = orderedSubtests[targetIndex];
	if (!target) return { kind: "invalid", reason: "subtest_not_found" };
	if (input.attemptStatus === "finished") return { kind: "invalid", reason: "attempt_finished" };

	const existing = attemptBySubtestId.get(targetSubtestId);
	if (existing && !(existing.status === "ongoing" && now.getTime() >= existing.deadline.getTime())) {
		return { kind: "existing", subtestAttempt: existing, mutations: [] };
	}

	const reconciled = reconcileTimeline(input, now);
	for (const mutation of reconciled.mutations) {
		if (mutation.kind === "insert_subtest" && mutation.subtestId === targetSubtestId) {
			return startPlan(mutation, reconciled.mutations);
		}
	}

	if (reconciled.phase.phase === "break" && reconciled.phase.nextSubtestId === targetSubtestId) {
		const subtestDeadline = new Date(now.getTime() + target.durationMinutes * MS_PER_MINUTE);
		const openMutation = openSubtestMutation(target.id, now, subtestDeadline);
		const remaining = remainingUnfinished(orderedSubtests, attemptBySubtestId, targetIndex);
		const mutations = [
			...reconciled.mutations.filter((mutation) => mutation.kind !== "set_break"),
			openMutation,
			setBreakMutation(null, computeOverallDeadline(now, remaining)),
		];
		return startPlan(openMutation, mutations);
	}

	return {
		kind: "invalid",
		reason: reconciled.phase.phase === "finished" ? "attempt_finished" : "prerequisite_not_finished",
	};
}

export function planMissingSubtestsForFinalization(input: AttemptTimelineInput, now: Date) {
	const { orderedSubtests, attemptBySubtestId } = prepareContext(input);
	const mutations: InsertSubtestMutation[] = [];
	let cursorMs: number | null = null;
	const nowMs = now.getTime();

	for (const subtest of orderedSubtests) {
		const existing = attemptBySubtestId.get(subtest.id);
		if (existing) {
			cursorMs = (existing.completedAt ?? existing.deadline).getTime() + INTER_SUBTEST_BREAK_MS;
			continue;
		}
		const startedAtMs = cursorMs !== null ? Math.min(cursorMs, nowMs) : nowMs;
		const completedAtMs = Math.min(startedAtMs + subtest.durationMinutes * MS_PER_MINUTE, nowMs);
		const completedAt = new Date(completedAtMs);
		mutations.push(closedSubtestMutation(subtest.id, new Date(startedAtMs), completedAt, completedAt));
		cursorMs = completedAtMs + INTER_SUBTEST_BREAK_MS;
	}

	return mutations;
}

export const hashAccessCode = (code: string) => {
	return createHash("sha256").update(code).digest("hex");
};

export const generateAccessCode = () => {
	return randomBytes(6).toString("base64url").toUpperCase();
};

export function availabilityOf(window: { startsAt: Date | null; endsAt: Date | null }, now: Date) {
	if (window.startsAt && window.startsAt > now) return "upcoming";
	if (window.endsAt && window.endsAt < now) return "expired";
	return "open";
}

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
>(
	rows: TRow[],
	createQuestion: (row: TRow) => TQuestion,
	createChoice: (row: TRow, choice: { id: number; content: string; code: string }) => TChoice,
): TQuestion[] {
	const map = new Map<number, TQuestion>();
	for (const row of rows) {
		if (!map.has(row.questionId)) {
			map.set(row.questionId, createQuestion(row));
		}
		if (row.choiceId && row.choiceContent !== null && row.choiceCode !== null) {
			map
				.get(row.questionId)
				?.choices.push(createChoice(row, { id: row.choiceId, content: row.choiceContent, code: row.choiceCode }));
		}
	}
	return Array.from(map.values());
}

export function flattenTryoutQuestions(rows: ActiveSubtestQuestionRow[]): TryoutQuestion[] {
	return groupSubtestQuestions(
		rows,
		(row) => ({ ...buildBaseQuestion(row), choices: [] }),
		(_row, choice) => choice,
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
		(row, choice) => ({
			...choice,
			isCorrect: row.isCorrectChoice ?? false,
		}),
	);
}

export function areScoringMapsEqual(
	left: Record<string, number> | null | undefined,
	right: Record<string, number> | null | undefined,
) {
	if (!left && !right) return true;
	if (!left || !right) return false;
	const aKeys = Object.keys(left);
	const bKeys = Object.keys(right);
	if (aKeys.length !== bKeys.length) return false;
	return aKeys.every((key) => left[key] === right[key]);
}

export function toTimelineInput(
	attempt: {
		status: "not_started" | "ongoing" | "finished";
		deadline: Date;
		breakEndsAt: Date | null;
		subtestAttempts: PersistedSubtestAttempt[];
	},
	subtests: { id: number; order: number; duration: number }[],
) {
	return {
		attemptStatus: attempt.status,
		attemptDeadline: attempt.deadline,
		breakEndsAt: attempt.breakEndsAt ?? null,
		subtests: subtests.map((subtest) => ({ id: subtest.id, order: subtest.order, durationMinutes: subtest.duration })),
		subtestAttempts: attempt.subtestAttempts,
	};
}

export function pushToGroup<K, V>(map: Map<K, V[]>, key: K, value: V) {
	const list = map.get(key);
	if (list) list.push(value);
	else map.set(key, [value]);
}

export type ScoringQuestion = {
	type: QuestionType;
	essayCorrectAnswer: string | null;
};

export type ScoringAnswer = {
	selectedChoiceCorrect: boolean | null;
	selectedChoiceIds: number[] | null;
	essayAnswer: string | null;
};

export type AttemptScoringSubtest = {
	subtestId: number;
	subtestAttemptId?: number;
	scoringMap: Record<string, number> | null | undefined;
};

export type ScoreAttemptInput = {
	category: TryoutCategory;
	subtests: AttemptScoringSubtest[];
	questionsBySubtest: Map<number, number[]>;
	questionById: Map<number, ScoringQuestion>;
	choicesByQuestion: Map<number, { id: number; isCorrect: boolean }[]>;
	answerByQuestion: Map<number, ScoringAnswer> | undefined;
};

export type RecalculationScoringData = {
	tryouts: { id: number; category: TryoutCategory }[];
	finishedAttempts: { id: number; tryoutId: number }[];
	subtests: { id: number; tryoutId: number; scoringMap: Record<string, number> | null }[];
	subtestAttempts: { id: number; tryoutAttemptId: number; subtestId: number }[];
	subtestQuestions: { subtestId: number; questionId: number }[];
	questions: { id: number; type: QuestionType; essayCorrectAnswer: string | null }[];
	userAnswers: {
		attemptId: number;
		questionId: number;
		selectedChoiceIds: number[] | null;
		essayAnswer: string | null;
		selectedChoiceCorrect: boolean | null;
	}[];
	complexChoices: { questionId: number; id: number; isCorrect: boolean }[];
};

function isAnswerCorrect(
	question: ScoringQuestion,
	answer: ScoringAnswer,
	choices: { id: number; isCorrect: boolean }[],
): boolean {
	if (question.type === "multiple_choice") return scoreMultipleChoice(answer.selectedChoiceCorrect);
	if (question.type === "multiple_choice_complex") {
		return scoreComplexChoice(answer.selectedChoiceIds ?? [], choices);
	}
	return scoreEssay(answer.essayAnswer, question.essayCorrectAnswer);
}

export function countCorrectAnswers(
	questionIds: number[],
	answersByQuestionId: Map<number, ScoringAnswer> | undefined,
	questionsById: Map<number, ScoringQuestion>,
	choicesByQuestionId: Map<number, { id: number; isCorrect: boolean }[]>,
): number {
	let correctCount = 0;
	for (const questionId of questionIds) {
		const userAnswer = answersByQuestionId?.get(questionId);
		const questionData = questionsById.get(questionId);
		if (!userAnswer || !questionData) continue;
		if (isAnswerCorrect(questionData, userAnswer, choicesByQuestionId.get(questionId) ?? [])) correctCount++;
	}
	return correctCount;
}

export function scoreAttempt({
	category,
	subtests,
	questionsBySubtest,
	questionById,
	choicesByQuestion,
	answerByQuestion,
}: ScoreAttemptInput): TryoutScoreResult {
	const subtestScores: SubtestScoreResult[] = [];
	const scoresForTotal: number[] = [];

	for (const subtest of subtests) {
		const questionIds = questionsBySubtest.get(subtest.subtestId) ?? [];
		if (questionIds.length === 0) {
			if (subtest.subtestAttemptId !== undefined) {
				subtestScores.push({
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

		const correctCount = countCorrectAnswers(questionIds, answerByQuestion, questionById, choicesByQuestion);
		const score = getScoreFromMap(subtest.scoringMap, correctCount, questionIds.length, category);
		subtestScores.push({
			subtestAttemptId: subtest.subtestAttemptId,
			subtestId: subtest.subtestId,
			score,
			correct: correctCount,
			total: questionIds.length,
		});
		scoresForTotal.push(score);
	}

	return {
		subtests: subtestScores,
		totalScore: calcTotalScore(scoresForTotal, category),
	};
}

export type ExportSubtestScoreData = {
	subtestAttempts: { tryoutAttemptId: number; subtestId: number; score: number | null }[];
	subtestQuestions: {
		subtestId: number;
		questionId: number;
		type: QuestionType;
		essayCorrectAnswer: string | null;
	}[];
	userAnswers: {
		attemptId: number;
		questionId: number;
		selectedChoiceIds: number[] | null;
		essayAnswer: string | null;
		selectedChoiceCorrect: boolean | null;
	}[];
	complexChoices: { questionId: number; id: number; isCorrect: boolean }[];
};

function indexChoicesAndAnswers(
	complexChoices: { questionId: number; id: number; isCorrect: boolean }[],
	userAnswers: (ScoringAnswer & { attemptId: number; questionId: number })[],
) {
	const choicesByQuestion = new Map<number, { id: number; isCorrect: boolean }[]>();
	for (const choice of complexChoices) {
		pushToGroup(choicesByQuestion, choice.questionId, { id: choice.id, isCorrect: choice.isCorrect });
	}
	const answersByAttempt = new Map<number, Map<number, ScoringAnswer>>();
	for (const answer of userAnswers) {
		let byQuestion = answersByAttempt.get(answer.attemptId);
		if (!byQuestion) {
			byQuestion = new Map();
			answersByAttempt.set(answer.attemptId, byQuestion);
		}
		byQuestion.set(answer.questionId, answer);
	}
	return { choicesByQuestion, answersByAttempt };
}

function indexSubtestQuestions(subtestQuestions: ExportSubtestScoreData["subtestQuestions"]) {
	const questionsBySubtest = new Map<number, number[]>();
	const questionById = new Map<number, ScoringQuestion>();
	for (const row of subtestQuestions) {
		pushToGroup(questionsBySubtest, row.subtestId, row.questionId);
		if (!questionById.has(row.questionId)) {
			questionById.set(row.questionId, { type: row.type, essayCorrectAnswer: row.essayCorrectAnswer });
		}
	}
	return { questionsBySubtest, questionById };
}

export function computeExportSubtestScores(data: ExportSubtestScoreData) {
	const { questionsBySubtest, questionById } = indexSubtestQuestions(data.subtestQuestions);
	const { choicesByQuestion, answersByAttempt } = indexChoicesAndAnswers(data.complexChoices, data.userAnswers);

	return data.subtestAttempts.map((subtestAttempt) => {
		const questionIds = questionsBySubtest.get(subtestAttempt.subtestId) ?? [];
		const correctCount = countCorrectAnswers(
			questionIds,
			answersByAttempt.get(subtestAttempt.tryoutAttemptId),
			questionById,
			choicesByQuestion,
		);
		return {
			tryoutAttemptId: subtestAttempt.tryoutAttemptId,
			subtestId: subtestAttempt.subtestId,
			score: subtestAttempt.score,
			correctCount,
			questionCount: questionIds.length,
		};
	});
}

export function computeRecalculatedScores(data: RecalculationScoringData): {
	subtestUpdates: { id: number; score: number }[];
	attemptUpdates: { id: number; score: number }[];
} {
	const tryoutCategoryById = new Map(data.tryouts.map((row) => [row.id, row.category]));
	const questionsBySubtest = new Map<number, number[]>();
	for (const row of data.subtestQuestions) {
		pushToGroup(questionsBySubtest, row.subtestId, row.questionId);
	}
	const questionById = new Map(data.questions.map((row) => [row.id, row]));
	const { choicesByQuestion, answersByAttempt } = indexChoicesAndAnswers(data.complexChoices, data.userAnswers);
	const subtestsByTryout = new Map<number, typeof data.subtests>();
	for (const subtest of data.subtests) {
		pushToGroup(subtestsByTryout, subtest.tryoutId, subtest);
	}
	const subtestAttemptsByAttempt = new Map<number, Map<number, number>>();
	for (const subtestAttempt of data.subtestAttempts) {
		let bySubtest = subtestAttemptsByAttempt.get(subtestAttempt.tryoutAttemptId);
		if (!bySubtest) {
			bySubtest = new Map();
			subtestAttemptsByAttempt.set(subtestAttempt.tryoutAttemptId, bySubtest);
		}
		bySubtest.set(subtestAttempt.subtestId, subtestAttempt.id);
	}

	const subtestUpdates: { id: number; score: number }[] = [];
	const attemptUpdates: { id: number; score: number }[] = [];

	for (const attempt of data.finishedAttempts) {
		const category = tryoutCategoryById.get(attempt.tryoutId) ?? "utbk";
		const tryoutSubtests = subtestsByTryout.get(attempt.tryoutId) ?? [];
		const attemptSubtestMap = subtestAttemptsByAttempt.get(attempt.id);
		const result = scoreAttempt({
			category,
			subtests: tryoutSubtests.map((subtest) => ({
				subtestId: subtest.id,
				subtestAttemptId: attemptSubtestMap?.get(subtest.id),
				scoringMap: subtest.scoringMap,
			})),
			questionsBySubtest,
			questionById,
			choicesByQuestion,
			answerByQuestion: answersByAttempt.get(attempt.id),
		});

		for (const subtestScore of result.subtests) {
			subtestUpdates.push({ id: subtestScore.subtestAttemptId, score: subtestScore.score });
		}
		attemptUpdates.push({ id: attempt.id, score: result.totalScore });
	}

	return { subtestUpdates, attemptUpdates };
}

export type TryoutLevel = "utbk" | "tka";

export function isCategoryInLevel(category: TryoutCategory, level: TryoutLevel) {
	return isTkaCategory(category) === (level === "tka");
}

export function subtestNameKey(name: string) {
	return name.trim().toLowerCase().replaceAll(/\s+/g, " ");
}

export type SubtestAccuracy = {
	name: string;
	category: TryoutCategory;
	correctCount: number;
	questionCount: number;
};

/** TL;DR: adds up results of same-named subtests across tryouts, drops perfect ones, returns the lowest accuracy first. */
export function rankWeakestSubtests(results: SubtestAccuracy[], limit: number): SubtestAccuracy[] {
	const totals = new Map<string, SubtestAccuracy>();
	for (const result of results) {
		const key = `${result.category}:${subtestNameKey(result.name)}`;
		const total = totals.get(key);
		totals.set(key, {
			name: total?.name ?? result.name,
			category: result.category,
			correctCount: (total?.correctCount ?? 0) + result.correctCount,
			questionCount: (total?.questionCount ?? 0) + result.questionCount,
		});
	}
	return [...totals.values()]
		.filter((total) => total.correctCount < total.questionCount)
		.sort((left, right) => left.correctCount / left.questionCount - right.correctCount / right.questionCount)
		.slice(0, limit);
}

export type LatestAnswer = { questionId: number; attemptId: number; subtestId: number; isCorrect: boolean };

/** TL;DR: one entry per question, judged by its newest attempt, so a correct retake replaces an earlier mistake. */
export function selectLatestAnswers(attemptIdsNewestFirst: number[], data: ExportSubtestScoreData): LatestAnswer[] {
	const { questionsBySubtest, questionById } = indexSubtestQuestions(data.subtestQuestions);
	const { choicesByQuestion, answersByAttempt } = indexChoicesAndAnswers(data.complexChoices, data.userAnswers);
	const subtestsByAttempt = new Map<number, number[]>();
	for (const row of data.subtestAttempts) pushToGroup(subtestsByAttempt, row.tryoutAttemptId, row.subtestId);

	const latestByQuestion = new Map<number, LatestAnswer>();
	for (const attemptId of attemptIdsNewestFirst) {
		for (const subtestId of subtestsByAttempt.get(attemptId) ?? []) {
			for (const questionId of questionsBySubtest.get(subtestId) ?? []) {
				const question = questionById.get(questionId);
				if (!question || latestByQuestion.has(questionId)) continue;
				const answer = answersByAttempt.get(attemptId)?.get(questionId);
				latestByQuestion.set(questionId, {
					questionId,
					attemptId,
					subtestId,
					isCorrect: answer ? isAnswerCorrect(question, answer, choicesByQuestion.get(questionId) ?? []) : false,
				});
			}
		}
	}
	return [...latestByQuestion.values()];
}
