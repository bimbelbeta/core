import { create } from "zustand";
import { persist } from "zustand/middleware";
import { answerKey, applyAnswer } from "../-utils/answers";
import type { SaveAnswerInput, TryoutQuestion, UserAnswer } from "../-utils/answers";
import { clearAttemptScratchpad } from "./use-scratchpad-storage";

interface Draft {
	input: SaveAnswerInput;
	/** Every answer this draft replaced, plus its own. Any other answer on the server came from another tab or device. */
	knownAnswers: string[];
}

interface TryoutStore {
	currentQuestionId: number | null;
	/** Answers the server has not confirmed yet, by question id. Confirmed answers live in the `tryout.find` query. */
	drafts: Record<number, Draft>;
	/** Why the server refused an answer, by question id, until the student answers that question again. */
	rejections: Record<number, string>;

	setCurrentQuestionId: (questionId: number) => void;
	setDraft: (input: SaveAnswerInput, replacedAnswer: UserAnswer) => void;
	/** Drops the draft unless the student has changed the answer since it was sent. */
	clearDraft: (input: SaveAnswerInput) => void;
	/** Drops a draft the server refused and keeps the reason, unless the student has changed the answer since it was sent. */
	rejectDraft: (input: SaveAnswerInput, reason: string) => void;
	/** Returns to the question the student was on, or the first one, and restores this attempt's drafts, except those the server has a different answer for. */
	openSubtest: (attemptId: number, questions: TryoutQuestion[]) => void;
	/** Deletes what is stored for a finished attempt, so a retake starts at its first question. */
	forgetAttempt: (attemptId: number) => void;
}

const draftStorageName = (attemptId: number) => `tryout-drafts-${attemptId}`;

export const useTryoutStore = create<TryoutStore>()(
	persist(
		(set, _get, store) => ({
			currentQuestionId: null,
			drafts: {},
			rejections: {},

			setCurrentQuestionId: (questionId) => set({ currentQuestionId: questionId }),

			setDraft: (input, replacedAnswer) =>
				set((state) => {
					const knownAnswers = state.drafts[input.questionId]?.knownAnswers ?? [answerKey(replacedAnswer)];
					const draft = { input, knownAnswers: [...knownAnswers, answerKey(applyAnswer(replacedAnswer, input))] };
					const { [input.questionId]: _, ...rejections } = state.rejections;
					return { drafts: { ...state.drafts, [input.questionId]: draft }, rejections };
				}),

			clearDraft: (input) =>
				set((state) => {
					if (state.drafts[input.questionId]?.input !== input) return {};
					const { [input.questionId]: _, ...drafts } = state.drafts;
					return { drafts };
				}),

			rejectDraft: (input, reason) =>
				set((state) => {
					if (state.drafts[input.questionId]?.input !== input) return {};
					const { [input.questionId]: _, ...drafts } = state.drafts;
					return { drafts, rejections: { ...state.rejections, [input.questionId]: reason } };
				}),

			openSubtest: (attemptId, questions) => {
				store.persist.setOptions({ name: draftStorageName(attemptId) });
				// localStorage is synchronous, so the drafts are in the state when this returns.
				void store.persist.rehydrate();
				set((state) => ({
					rejections: {},
					currentQuestionId: (questions.find(({ id }) => id === state.currentQuestionId) ?? questions[0])?.id ?? null,
					drafts: Object.fromEntries(
						questions.flatMap(({ id, userAnswer }) => {
							const draft = state.drafts[id];
							const isCurrent =
								draft?.input.attemptId === attemptId && draft.knownAnswers.includes(answerKey(userAnswer));
							return isCurrent ? [[id, draft]] : [];
						}),
					),
				}));
			},

			forgetAttempt: (attemptId) => {
				store.persist.setOptions({ name: draftStorageName(attemptId) });
				set({ currentQuestionId: null });
				store.persist.clearStorage();
				clearAttemptScratchpad(attemptId);
			},
		}),
		{
			name: "tryout-drafts",
			partialize: ({ currentQuestionId, drafts }) => ({ currentQuestionId, drafts }),
			skipHydration: true,
		},
	),
);
