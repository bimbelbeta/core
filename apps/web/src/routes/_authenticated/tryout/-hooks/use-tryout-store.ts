import { create } from "zustand";
import type { BodyOutputs } from "@/lib/orpc";

type TryoutQuestion = NonNullable<NonNullable<BodyOutputs["tryout"]["find"]>["currentSubtest"]>["questions"][number];

interface TryoutStore {
	view: "greeting" | "questions";
	questions: TryoutQuestion[];
	currentQuestion: TryoutQuestion | null;
	currentQuestionIndex: number;
	answers: Record<number, number>;
	complexAnswers: Record<number, number[]>;
	essayAnswers: Record<number, string>;
	raguRaguIds: Set<number>;

	setView: (view: "greeting" | "questions") => void;
	setQuestions: (questions: TryoutQuestion[]) => void;
	setCurrentQuestion: (question: TryoutQuestion | null) => void;
	setCurrentQuestionIndex: (index: number) => void;
	setAnswer: (questionId: number, choiceId: number) => void;
	setComplexAnswer: (questionId: number, choiceIds: number[]) => void;
	setEssayAnswer: (questionId: number, answer: string) => void;
	hydrateAnswers: (questions: TryoutQuestion[]) => void;
	removeAnswer: (questionId: number) => void;
	removeComplexAnswer: (questionId: number) => void;
	toggleRaguRagu: (questionId: number) => void;
	nextQuestion: () => void;
	prevQuestion: () => void;
	reset: () => void;
}

export const useTryoutStore = create<TryoutStore>((set, _get) => ({
	view: "greeting",
	questions: [],
	currentQuestion: null,
	currentQuestionIndex: 0,
	answers: {},
	complexAnswers: {},
	essayAnswers: {},
	raguRaguIds: new Set(),

	setView: (view) => set({ view }),

	setQuestions: (questions) => set({ questions }),

	setCurrentQuestion: (question) =>
		set((state) => {
			if (state.currentQuestion?.id === question?.id) return {};
			return { currentQuestion: question };
		}),

	setCurrentQuestionIndex: (index) => set({ currentQuestionIndex: index }),

	setAnswer: (questionId, choiceId) =>
		set((state) => ({
			answers: { ...state.answers, [questionId]: choiceId },
		})),

	setComplexAnswer: (questionId, choiceIds) =>
		set((state) => ({
			complexAnswers: { ...state.complexAnswers, [questionId]: choiceIds },
		})),

	setEssayAnswer: (questionId, answer) =>
		set((state) => ({
			essayAnswers: { ...state.essayAnswers, [questionId]: answer },
		})),

	hydrateAnswers: (questions) =>
		set((state) => {
			const answers = { ...state.answers };
			const complexAnswers = { ...state.complexAnswers };
			const essayAnswers = { ...state.essayAnswers };
			const raguRaguIds = new Set<number>();

			for (const question of questions) {
				if (question.userAnswer?.essayAnswer) {
					essayAnswers[question.id] = question.userAnswer.essayAnswer;
				}
				if (question.userAnswer?.selectedChoiceId) {
					answers[question.id] = question.userAnswer.selectedChoiceId;
				}
				if ((question.userAnswer?.selectedChoiceIds?.length ?? 0) > 0) {
					complexAnswers[question.id] = question.userAnswer.selectedChoiceIds ?? [];
				}
				if (question.userAnswer?.isDoubtful) {
					raguRaguIds.add(question.id);
				}
			}

			return { answers, complexAnswers, essayAnswers, raguRaguIds };
		}),

	removeAnswer: (questionId) =>
		set((state) => {
			const { [questionId]: _, ...rest } = state.answers;
			return { answers: rest };
		}),

	removeComplexAnswer: (questionId) =>
		set((state) => {
			const { [questionId]: _, ...rest } = state.complexAnswers;
			return { complexAnswers: rest };
		}),

	toggleRaguRagu: (questionId) =>
		set((state) => {
			const newRaguRaguIds = new Set(state.raguRaguIds);
			if (newRaguRaguIds.has(questionId)) {
				newRaguRaguIds.delete(questionId);
			} else {
				newRaguRaguIds.add(questionId);
			}
			return { raguRaguIds: newRaguRaguIds };
		}),

	nextQuestion: () =>
		set((state) => ({
			currentQuestionIndex: Math.min(state.questions.length - 1, state.currentQuestionIndex + 1),
		})),

	prevQuestion: () =>
		set((state) => ({
			currentQuestionIndex: Math.max(0, state.currentQuestionIndex - 1),
		})),

	reset: () =>
		set({
			view: "greeting",
			questions: [],
			currentQuestion: null,
			currentQuestionIndex: 0,
			answers: {},
			complexAnswers: {},
			essayAnswers: {},
			raguRaguIds: new Set(),
		}),
}));

export interface UpdateTryoutAnswerPayload {
	questionId: number;
	selectedChoiceId?: number | null;
	selectedChoiceIds?: number[] | null;
	essayAnswer?: string | null;
	isDoubtful?: boolean;
	answerType?: string;
}

export function updateTryoutAnswerCache<
	T extends
		| {
				currentSubtest?: {
					questions: {
						id: number;
						userAnswer?: {
							selectedChoiceId?: number | null;
							selectedChoiceIds?: number[] | null;
							essayAnswer?: string | null;
							isDoubtful?: boolean;
						} | null;
					}[];
				} | null;
		  }
		| undefined,
>(oldData: T, payload: UpdateTryoutAnswerPayload): T {
	if (!oldData?.currentSubtest) return oldData;

	return {
		...oldData,
		currentSubtest: {
			...oldData.currentSubtest,
			questions: oldData.currentSubtest.questions.map((question) => {
				if (question.id !== payload.questionId) return question;

				const prevUserAnswer = question.userAnswer ?? {
					selectedChoiceId: null,
					selectedChoiceIds: null,
					essayAnswer: null,
					isDoubtful: false,
				};

				return {
					...question,
					userAnswer: {
						...prevUserAnswer,
						...(payload.selectedChoiceId !== undefined ? { selectedChoiceId: payload.selectedChoiceId } : null),
						...(payload.selectedChoiceIds !== undefined ? { selectedChoiceIds: payload.selectedChoiceIds } : null),
						...(payload.essayAnswer !== undefined ? { essayAnswer: payload.essayAnswer } : null),
						...(payload.isDoubtful !== undefined ? { isDoubtful: payload.isDoubtful } : null),
					},
				};
			}),
		},
	};
}

let pendingChoiceFlusher: (() => Promise<void>) | null = null;

export function registerPendingChoiceFlusher(flusher: () => Promise<void>) {
	pendingChoiceFlusher = flusher;
	return () => {
		if (pendingChoiceFlusher === flusher) {
			pendingChoiceFlusher = null;
		}
	};
}

export function flushPendingChoice(): Promise<void> {
	return pendingChoiceFlusher ? pendingChoiceFlusher() : Promise.resolve();
}
