import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, CheckSquareIcon, SquareIcon } from "@phosphor-icons/react";
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { Toggle } from "@/components/ui/toggle";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { useExamUnit } from "../-hooks/use-exam-unit";
import { updateTryoutAnswerCache, useTryoutStore } from "../-hooks/use-tryout-store";
import { flushPendingChoice } from "./answer-panel";

export function QuestionFooter() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);

	const [isFinishDialogOpen, setIsFinishDialogOpen] = useState(false);
	const { unit, unitLower } = useExamUnit();
	const queryClient = useQueryClient();
	const currentQuestionIndex = useTryoutStore((state) => state.currentQuestionIndex);
	const currentQuestionId = useTryoutStore((state) => state.currentQuestion?.id);
	const raguRaguIds = useTryoutStore((state) => state.raguRaguIds);
	const answers = useTryoutStore((state) => state.answers);
	const complexAnswers = useTryoutStore((state) => state.complexAnswers);
	const essayAnswers = useTryoutStore((state) => state.essayAnswers);
	const isDoubtful = currentQuestionId !== undefined && raguRaguIds.has(currentQuestionId);
	const setView = useTryoutStore((state) => state.setView);
	const nextQuestion = useTryoutStore((state) => state.nextQuestion);
	const prevQuestion = useTryoutStore((state) => state.prevQuestion);
	const savingAnswerCount = useIsMutating({ mutationKey: orpc.tryout.saveAnswer.mutationKey() });
	const isSavingAnswer = savingAnswerCount > 0;

	const { data } = useQuery(
		orpc.tryout.find.queryOptions({
			input: { id: tryoutId },
		}),
	);

	const questions = data?.currentSubtest?.questions ?? [];
	const subtestId = data?.currentSubtest?.id;
	const subtests = data?.subtests ?? [];
	const currentSubtestIndex = subtests.findIndex((subtest) => subtest.id === subtestId);
	const nextSubtest = subtests[currentSubtestIndex + 1];
	const isLastQuestion = currentQuestionIndex === questions.length - 1;

	const unansweredCount = questions.filter((question) => {
		const hasChoice =
			answers[question.id] !== undefined ||
			(question.userAnswer?.selectedChoiceId !== null && question.userAnswer?.selectedChoiceId !== undefined);
		const hasComplex =
			(complexAnswers[question.id]?.length ?? 0) > 0 || (question.userAnswer?.selectedChoiceIds?.length ?? 0) > 0;
		const hasEssay =
			(essayAnswers[question.id]?.trim().length ?? 0) > 0 || (question.userAnswer?.essayAnswer?.trim().length ?? 0) > 0;
		return !hasChoice && !hasComplex && !hasEssay;
	}).length;

	const doubtfulCount = questions.filter(
		(question) => raguRaguIds.has(question.id) || question.userAnswer?.isDoubtful,
	).length;

	const submitSubtestMutation = useMutation(
		orpc.tryout.submitSubtest.mutationOptions({
			onSuccess: (response) => {
				void queryClient.invalidateQueries({ queryKey: orpc.tryout.find.key({ input: { id: tryoutId } }) });
				if (response.tryoutCompleted) {
					toast.success("Selamat, kamu telah menyelesaikan tryout!");
				}
				setIsFinishDialogOpen(false);
				setView("greeting");
			},
			onError: (error: Error) => {
				toast.error(error.message);
			},
		}),
	);

	const toggleRaguRaguMutation = useMutation(
		orpc.tryout.toggleRaguRagu.mutationOptions({
			onMutate: async (variables) => {
				const queryKey = orpc.tryout.find.queryKey({ input: { id: tryoutId } });
				const wasDoubtful = useTryoutStore.getState().raguRaguIds.has(variables.questionId);
				const nextDoubtful = !wasDoubtful;
				useTryoutStore.getState().toggleRaguRagu(variables.questionId);
				queryClient.setQueryData(queryKey, (old) =>
					updateTryoutAnswerCache(old, { questionId: variables.questionId, isDoubtful: nextDoubtful }),
				);
				return { queryKey, wasDoubtful };
			},
			onError: (error: Error, variables, context) => {
				if (context) {
					useTryoutStore.getState().toggleRaguRagu(variables.questionId);
					queryClient.setQueryData(context.queryKey, (old) =>
						updateTryoutAnswerCache(old, { questionId: variables.questionId, isDoubtful: context.wasDoubtful }),
					);
				}
				toast.error(error.message);
			},
		}),
	);

	const handleNext = () => {
		void flushPendingChoice();
		if (isLastQuestion) {
			if (document.activeElement instanceof HTMLElement) {
				document.activeElement.blur();
			}
			setIsFinishDialogOpen(true);
		} else {
			nextQuestion();
		}
	};

	const handleConfirmSubmit = () => {
		void flushPendingChoice();
		const hasPendingSave = queryClient.isMutating({ mutationKey: orpc.tryout.saveAnswer.mutationKey() }) > 0;
		if (!subtestId || hasPendingSave) return;
		submitSubtestMutation.mutate({ tryoutId, subtestId });
	};

	const handlePrev = () => {
		prevQuestion();
	};

	const handleRaguRagu = () => {
		if (!currentQuestionId || toggleRaguRaguMutation.isPending) return;
		toggleRaguRaguMutation.mutate({ tryoutId, questionId: currentQuestionId });
	};

	return (
		<>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Button
					variant="outline-secondary"
					onClick={handlePrev}
					isPending={submitSubtestMutation.isPending}
					disabled={currentQuestionIndex === 0}
				>
					<ArrowLeftIcon weight="bold" />
					Sebelumnya
				</Button>

				<div className="max-sm:order-last max-sm:basis-full">
					<Toggle
						variant="warning"
						pressed={isDoubtful}
						onPressedChange={() => handleRaguRagu()}
						aria-busy={toggleRaguRaguMutation.isPending || undefined}
						className="w-full"
					>
						{isDoubtful ? <CheckSquareIcon /> : <SquareIcon />}
						Ragu-Ragu
					</Toggle>
				</div>

				<Button className="min-w-34" onClick={handleNext} isPending={submitSubtestMutation.isPending}>
					{isLastQuestion ? (
						<>
							Selesai
							<CheckIcon weight="bold" />
						</>
					) : (
						<>
							Selanjutnya
							<ArrowRightIcon weight="bold" />
						</>
					)}
				</Button>
			</div>

			<Dialog open={isFinishDialogOpen} onOpenChange={setIsFinishDialogOpen}>
				<DialogContent size="sm">
					<DialogHeader>
						<DialogTitle>Selesaikan {unit}?</DialogTitle>
					</DialogHeader>

					<DialogBody>
						<DialogDescription>
							{nextSubtest ? (
								<>
									Kamu akan melanjutkan ke {unitLower} berikutnya: <strong>{nextSubtest.name}</strong>. Jawaban pada{" "}
									{unitLower} ini tidak dapat diubah lagi setelah diselesaikan.
								</>
							) : (
								"Kamu akan menyelesaikan seluruh tryout ini. Pastikan semua jawaban sudah sesuai."
							)}
						</DialogDescription>

						<div className="grid grid-cols-2 gap-3">
							<div className="rounded-lg border border-red-100 bg-red-100/10 px-3 py-2.5">
								<p className="text-2xl font-bold text-red-800 tabular-nums">{unansweredCount}</p>
								<p className="text-muted-foreground text-xs">Soal belum dijawab</p>
							</div>
							<div className="rounded-lg border border-yellow-200 bg-yellow-100/30 px-3 py-2.5">
								<p className="text-2xl font-bold text-yellow-800 tabular-nums">{doubtfulCount}</p>
								<p className="text-muted-foreground text-xs">Soal ragu-ragu</p>
							</div>
						</div>
					</DialogBody>

					<DialogFooter>
						<DialogClose render={<Button variant="outline" />}>Cek Kembali</DialogClose>
						<Button
							isPending={submitSubtestMutation.isPending || isSavingAnswer}
							pendingText={submitSubtestMutation.isPending ? "Mengumpulkan..." : "Menyimpan jawaban..."}
							onClick={handleConfirmSubmit}
						>
							Ya, Selesaikan
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}
