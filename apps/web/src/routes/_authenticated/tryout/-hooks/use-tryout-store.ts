import { create } from "zustand";
import type { SaveAnswerInput } from "../-utils/answers";

interface TryoutStore {
	view: "greeting" | "questions";
	currentQuestionIndex: number;
	/** Answers the server has not confirmed yet, by question id. Confirmed answers live in the `tryout.find` query. */
	drafts: Record<number, SaveAnswerInput>;

	setView: (view: "greeting" | "questions") => void;
	setCurrentQuestionIndex: (index: number) => void;
	setDraft: (draft: SaveAnswerInput) => void;
	/** Drops the draft unless the student has changed the answer since it was sent. */
	clearDraft: (draft: SaveAnswerInput) => void;
	reset: () => void;
}

export const useTryoutStore = create<TryoutStore>((set) => ({
	view: "greeting",
	currentQuestionIndex: 0,
	drafts: {},

	setView: (view) => set({ view }),

	setCurrentQuestionIndex: (index) => set({ currentQuestionIndex: index }),

	setDraft: (draft) => set((state) => ({ drafts: { ...state.drafts, [draft.questionId]: draft } })),

	clearDraft: (draft) =>
		set((state) => {
			if (state.drafts[draft.questionId] !== draft) return {};
			const { [draft.questionId]: _, ...drafts } = state.drafts;
			return { drafts };
		}),

	reset: () => set({ view: "greeting", currentQuestionIndex: 0, drafts: {} }),
}));
