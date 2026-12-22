import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Item } from "@/components/ui/item";
import { Radio, RadioGroup } from "@/components/ui/radio-group";
import { toast } from "@/components/ui/toast";
import { useDebouncedMutation } from "@/hooks/use-debounced-mutation";
import type { BodyOutputs } from "@/lib/orpc";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { cn } from "@/lib/utils";
import { registerPendingChoiceFlusher, updateTryoutAnswerCache, useTryoutStore } from "../-hooks/use-tryout-store";
import { EssayForm } from "./essay-form";

type TryoutQuestion = NonNullable<NonNullable<BodyOutputs["tryout"]["find"]>["currentSubtest"]>["questions"][number];
type Choice = TryoutQuestion["choices"][number];

interface QuestionMutationState {
	requestSeq: number;
	confirmedSeq: number;
	inFlightCount: number;
	pendingCleanup: boolean;
	confirmedChoiceId: number | null;
	confirmedComplexIds: number[] | null;
}

const mutationStateMap = new Map<string, QuestionMutationState>();

function usePendingChoiceSave({
	tryoutId,
	questionId,
	saveAnswerAsync,
	saveAnswer,
	setAnswer,
}: {
	tryoutId: number;
	questionId: number | undefined;
	saveAnswerAsync: (variables: {
		tryoutId: number;
		questionId: number;
		answerType: "choice";
		selectedChoiceId: number;
	}) => Promise<void>;
	saveAnswer: (variables: {
		tryoutId: number;
		questionId: number;
		answerType: "choice";
		selectedChoiceId: number;
	}) => void;
	setAnswer: (questionId: number, choiceId: number) => void;
}) {
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const pendingRef = useRef<{ tryoutId: number; questionId: number; selectedChoiceId: number } | null>(null);
	const flushRef = useRef<() => Promise<void>>(() => Promise.resolve());

	useEffect(() => {
		const flusher = () => flushRef.current();
		const unregister = registerPendingChoiceFlusher(flusher);
		return () => {
			void flusher();
			unregister();
		};
	}, [questionId]);

	useEffect(() => {
		flushRef.current = () => {
			if (timerRef.current !== null) {
				clearTimeout(timerRef.current);
				timerRef.current = null;
			}
			const pending = pendingRef.current;
			if (!pending) return Promise.resolve();
			pendingRef.current = null;
			return saveAnswerAsync({ ...pending, answerType: "choice" }).then(
				() => undefined,
				() => undefined,
			);
		};
	}, [saveAnswerAsync]);

	return (choiceId: number, debounce = false) => {
		if (!questionId) return;
		if (debounce) {
			setAnswer(questionId, choiceId);
			pendingRef.current = { tryoutId, questionId, selectedChoiceId: choiceId };
			if (timerRef.current !== null) clearTimeout(timerRef.current);
			timerRef.current = setTimeout(() => void flushRef.current(), 250);
			return;
		}
		if (timerRef.current !== null) {
			clearTimeout(timerRef.current);
			timerRef.current = null;
		}
		pendingRef.current = null;
		saveAnswer({ tryoutId, questionId, answerType: "choice", selectedChoiceId: choiceId });
	};
}

export function AnswerPanel() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);

	const queryClient = useQueryClient();
	const currentQuestion = useTryoutStore((state) => state.currentQuestion);
	const questionId = currentQuestion?.id;
	const storedAnswerId = useTryoutStore((state) => (questionId ? state.answers[questionId] : undefined));
	const storedComplexIds = useTryoutStore((state) => (questionId ? state.complexAnswers[questionId] : undefined));
	const setAnswer = useTryoutStore((state) => state.setAnswer);
	const removeAnswer = useTryoutStore((state) => state.removeAnswer);
	const setComplexAnswer = useTryoutStore((state) => state.setComplexAnswer);
	const removeComplexAnswer = useTryoutStore((state) => state.removeComplexAnswer);
	const setEssayAnswer = useTryoutStore((state) => state.setEssayAnswer);

	useEffect(() => {
		const prefix = `${tryoutId}:`;
		return () => {
			for (const [key, state] of mutationStateMap.entries()) {
				if (!key.startsWith(prefix)) continue;
				if (state.inFlightCount > 0) {
					mutationStateMap.set(key, { ...state, pendingCleanup: true });
				} else {
					mutationStateMap.delete(key);
				}
			}
		};
	}, [tryoutId]);

	const saveAnswerMutation = useMutation(
		orpc.tryout.saveAnswer.mutationOptions({
			retry: 2,
			retryDelay: 1000,
			networkMode: "always",
			onMutate: async (variables) => {
				const qId = variables.questionId;
				const key = `${tryoutId}:${qId}`;
				const current = mutationStateMap.get(key) ?? {
					requestSeq: 0,
					confirmedSeq: 0,
					inFlightCount: 0,
					pendingCleanup: false,
					confirmedChoiceId: currentQuestion?.userAnswer?.selectedChoiceId ?? null,
					confirmedComplexIds: currentQuestion?.userAnswer?.selectedChoiceIds ?? null,
				};
				const seq = current.requestSeq + 1;
				mutationStateMap.set(key, {
					...current,
					requestSeq: seq,
					inFlightCount: current.inFlightCount + 1,
					pendingCleanup: false,
				});

				if (variables.answerType === "choice") {
					setAnswer(qId, variables.selectedChoiceId);
				} else if (variables.answerType === "complex") {
					setComplexAnswer(qId, variables.selectedChoiceIds);
				} else if (variables.answerType === "essay") {
					setEssayAnswer(qId, variables.essayAnswer);
				}

				const queryKey = orpc.tryout.find.queryKey({ input: { id: tryoutId } });
				await queryClient.cancelQueries({ queryKey });

				return { seq, queryKey };
			},
			onSuccess: (_data, variables, context) => {
				const qId = variables.questionId;
				const key = `${tryoutId}:${qId}`;
				const state = mutationStateMap.get(key);
				if (!context || !state || context.seq < state.confirmedSeq) {
					return;
				}

				mutationStateMap.set(key, {
					...state,
					confirmedSeq: context.seq,
					confirmedChoiceId: variables.answerType === "choice" ? variables.selectedChoiceId : state.confirmedChoiceId,
					confirmedComplexIds:
						variables.answerType === "complex" ? variables.selectedChoiceIds : state.confirmedComplexIds,
				});

				queryClient.setQueryData(context.queryKey, (old) => updateTryoutAnswerCache(old, variables));
			},
			onError: (error, variables, context) => {
				const qId = variables.questionId;
				const key = `${tryoutId}:${qId}`;
				const state = mutationStateMap.get(key);
				if (!context || !state || context.seq !== state.requestSeq) {
					return;
				}

				if (variables.answerType === "choice") {
					const confirmed = state.confirmedChoiceId;
					if (confirmed !== undefined && confirmed !== null) {
						setAnswer(qId, confirmed);
					} else {
						removeAnswer(qId);
					}
				} else if (variables.answerType === "complex") {
					const confirmed = state.confirmedComplexIds;
					if (confirmed !== undefined && confirmed !== null) {
						setComplexAnswer(qId, confirmed);
					} else {
						removeComplexAnswer(qId);
					}
				}

				toast.error(`Gagal menyimpan jawaban: ${error.message}`);
			},
			onSettled: (_data, _error, variables) => {
				const key = `${tryoutId}:${variables.questionId}`;
				const state = mutationStateMap.get(key);
				if (!state) return;
				const nextInFlight = Math.max(0, state.inFlightCount - 1);
				if (nextInFlight === 0 && state.pendingCleanup) {
					mutationStateMap.delete(key);
				} else {
					mutationStateMap.set(key, { ...state, inFlightCount: nextInFlight });
				}
			},
		}),
	);

	const debouncedSaveAnswerMutation = useDebouncedMutation(
		orpc.tryout.saveAnswer.mutationOptions({
			networkMode: "always",
			onSuccess: (_data, variables) => {
				if ("essayAnswer" in variables && typeof variables.essayAnswer === "string") {
					setEssayAnswer(variables.questionId, variables.essayAnswer);
				}
				queryClient.setQueryData(orpc.tryout.find.queryKey({ input: { id: tryoutId } }), (old) =>
					updateTryoutAnswerCache(old, variables),
				);
			},
			onError: (error) => {
				toast.error(`Gagal menyimpan jawaban: ${error.message}`);
			},
		}),
		500,
	);

	const selectedAnswerId = questionId ? (storedAnswerId ?? currentQuestion?.userAnswer?.selectedChoiceId) : undefined;
	const handleSelectAnswer = usePendingChoiceSave({
		tryoutId,
		questionId,
		saveAnswerAsync: (variables) =>
			saveAnswerMutation.mutateAsync(variables).then(
				() => undefined,
				() => undefined,
			),
		saveAnswer: saveAnswerMutation.mutate,
		setAnswer,
	});

	const handleSaveEssayAnswer = (data: { tryoutId: number; questionId: number; essayAnswer: string }) => {
		debouncedSaveAnswerMutation.debouncedMutate({ ...data, answerType: "essay" as const });
	};

	const selectedComplexIds =
		questionId && currentQuestion?.type === "multiple_choice_complex"
			? (storedComplexIds ?? currentQuestion?.userAnswer?.selectedChoiceIds ?? [])
			: [];

	const handleToggleComplexCorrect = (choiceId: number) => {
		if (!questionId) return;

		const isSelected = selectedComplexIds.includes(choiceId);
		const updated = isSelected ? selectedComplexIds.filter((id) => id !== choiceId) : [...selectedComplexIds, choiceId];

		saveAnswerMutation.mutate({
			tryoutId,
			questionId,
			answerType: "complex",
			selectedChoiceIds: updated,
		});
	};

	if (!currentQuestion) return null;

	const isComplexQuestion = currentQuestion.type === "multiple_choice_complex";
	const choices: Choice[] = currentQuestion.choices ?? [];
	const selectedComplexIdSet = new Set(selectedComplexIds);

	return (
		<div className="flex h-full min-h-0 flex-col">
			<div
				key={questionId}
				className={cn("enter-fade flex flex-col gap-2", isComplexQuestion && "min-h-0 flex-1 overflow-y-auto pr-1")}
			>
				{currentQuestion?.type === "multiple_choice" ? (
					<RadioGroup
						aria-label="Pilih satu jawaban"
						value={selectedAnswerId !== undefined && selectedAnswerId !== null ? String(selectedAnswerId) : null}
						onValueChange={(nextValue, details) => {
							if (!nextValue) return;
							handleSelectAnswer(Number(nextValue), details.reason === "list-navigation");
						}}
					>
						{choices.map((choice) => (
							<AnswerOption
								key={choice.id}
								choiceId={choice.id}
								code={choice.code}
								content={choice.content}
								selected={selectedAnswerId === choice.id}
							/>
						))}
					</RadioGroup>
				) : currentQuestion?.type === "multiple_choice_complex" ? (
					<ComplexAnswerOptions
						choices={choices}
						selectedIds={selectedComplexIdSet}
						onToggle={handleToggleComplexCorrect}
					/>
				) : questionId ? (
					<EssayForm
						key={questionId}
						tryoutId={tryoutId}
						questionId={questionId}
						saveAnswer={handleSaveEssayAnswer}
						isPending={debouncedSaveAnswerMutation.isPending}
					/>
				) : null}
			</div>
		</div>
	);
}

function ComplexAnswerOptions({
	choices,
	selectedIds,
	onToggle,
}: {
	choices: Choice[];
	selectedIds: Set<number>;
	onToggle: (choiceId: number) => void;
}) {
	return (
		<div className="flex flex-col gap-3">
			{choices.map((choice) => {
				const isSelected = selectedIds.has(choice.id);
				return (
					<Item
						key={choice.id}
						variant="outline"
						selected={isSelected}
						size="lg"
						className="relative w-full cursor-(--cursor-interactive) touch-manipulation flex-nowrap items-start justify-between text-left"
						render={(props) => <label {...props}>{props.children}</label>}
					>
						<span className="min-w-0 flex-1 break-words whitespace-normal">{choice.content}</span>
						<Checkbox
							variant="circle"
							checked={isSelected}
							onCheckedChange={() => onToggle(choice.id)}
							className="shrink-0"
						/>
					</Item>
				);
			})}
		</div>
	);
}

function AnswerOption({
	choiceId,
	code,
	content,
	selected,
}: {
	choiceId: number;
	code: string;
	content: string;
	selected: boolean;
}) {
	return (
		<Item
			variant="outline"
			selected={selected}
			size="lg"
			className="w-full cursor-(--cursor-interactive) touch-manipulation flex-nowrap text-start"
			render={(props) => <Radio {...props} data-slot="radio" value={String(choiceId)} />}
		>
			<span
				className={cn(
					"border-foreground/20 rounded-xs border px-2.5 py-0.5 text-sm font-medium transition-colors duration-100",
					selected && "bg-primary text-primary-foreground",
				)}
			>
				{code}
			</span>
			{content}
		</Item>
	);
}
