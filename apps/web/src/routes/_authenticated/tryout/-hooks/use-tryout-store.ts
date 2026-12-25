import { create } from "zustand";
import { persist } from "zustand/middleware";
import { answerKey, applyAnswer } from "../-utils/answers";
import type { SaveAnswerInput, TryoutQuestion, UserAnswer } from "../-utils/answers";

interface Draft {
	input: SaveAnswerInput;
	/** Every answer this draft replaced, plus its own. Any other answer on the server came from another tab or device. */
	knownAnswers: string[];
}

interface TryoutStore {
	currentQuestionId: number | null;
	/** Answers the server has not confirmed yet, by question id. Confirmed answers live in the `tryout.find` query. */
	drafts: Record<number, Draft>;

	setCurrentQuestionId: (questionId: number) => void;
	setDraft: (input: SaveAnswerInput, replacedAnswer: UserAnswer) => void;
	/** Drops the draft unless the student has changed the answer since it was sent. */
	clearDraft: (input: SaveAnswerInput) => void;
	/** Starts at the first question and restores this attempt's drafts, except those the server has a different answer for. */
	openSubtest: (attemptId: number, questions: TryoutQuestion[]) => void;
	/** Deletes the stored drafts of a finished attempt. */
	forgetAttempt: (attemptId: number) => void;
}

const draftStorageName = (attemptId: number) => `tryout-drafts-${attemptId}`;

export const useTryoutStore = create<TryoutStore>()(
	persist(
		(set, _get, store) => ({
			currentQuestionId: null,
			drafts: {},

			setCurrentQuestionId: (questionId) => set({ currentQuestionId: questionId }),

			setDraft: (input, replacedAnswer) =>
				set((state) => {
					const knownAnswers = state.drafts[input.questionId]?.knownAnswers ?? [answerKey(replacedAnswer)];
					const draft = { input, knownAnswers: [...knownAnswers, answerKey(applyAnswer(replacedAnswer, input))] };
					return { drafts: { ...state.drafts, [input.questionId]: draft } };
				}),

			clearDraft: (input) =>
				set((state) => {
					if (state.drafts[input.questionId]?.input !== input) return {};
					const { [input.questionId]: _, ...drafts } = state.drafts;
					return { drafts };
				}),

			openSubtest: (attemptId, questions) => {
				store.persist.setOptions({ name: draftStorageName(attemptId) });
				// localStorage is synchronous, so the drafts are in the state when this returns.
				void store.persist.rehydrate();
				set((state) => ({
					currentQuestionId: questions[0]?.id ?? null,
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
				store.persist.clearStorage();
			},
		}),
		{
			name: "tryout-drafts",
			partialize: ({ drafts }) => ({ drafts }),
			skipHydration: true,
		},
	),
);
