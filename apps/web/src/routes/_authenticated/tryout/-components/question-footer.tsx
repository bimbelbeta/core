import { ArrowLeftIcon, ArrowRightIcon, CheckSquareIcon, SquareIcon } from "@phosphor-icons/react";
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { useExamUnit } from "../-hooks/use-exam-unit";
import { useTryoutStore } from "../-hooks/use-tryout-store";

export function QuestionFooter() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);

	const [showConfirmDialog, setShowConfirmDialog] = useState(false);
	const { unit, unitLower } = useExamUnit();
	const queryClient = useQueryClient();
	const {
		currentQuestionIndex,
		setView,
		nextQuestion,
		prevQuestion,
		currentQuestion,
		raguRaguIds,
		answers,
		complexAnswers,
		essayAnswers,
	} = useTryoutStore();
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
	const currentSubtestIndex = subtests.findIndex((s) => s.id === subtestId);
	const nextSubtest = subtests[currentSubtestIndex + 1];
	const isLastQuestion = currentQuestionIndex === questions.length - 1;

	const unansweredCount = questions.filter((q) => {
		if (q.type === "essay") {
			const val = essayAnswers[q.id];
			return !val || val.trim().length === 0;
		}
		if (q.type === "multiple_choice_complex") {
			const val = complexAnswers[q.id];
			return !val || val.length === 0;
		}
		return answers[q.id] === undefined;
	}).length;

	const doubtfulCount = questions.filter((q) => raguRaguIds.has(q.id)).length;

	const submitSubtestMutation = useMutation(
		orpc.tryout.submitSubtest.mutationOptions({
			onSuccess: (res) => {
				queryClient.invalidateQueries({ queryKey: orpc.tryout.find.key({ input: { id: tryoutId } }) });
				if (res.tryoutCompleted) {
					toast.success("Selamat, kamu telah menyelesaikan tryout!");
				}
				setShowConfirmDialog(false);
				setView("greeting");
			},
			onError: (error: Error) => {
				toast.error(error.message);
			},
		}),
	);

	const toggleRaguRaguMutation = useMutation(
		orpc.tryout.toggleRaguRagu.mutationOptions({
			onSuccess: () => {
				if (currentQuestion?.id) {
					useTryoutStore.getState().toggleRaguRagu(currentQuestion.id);
				}
				queryClient.invalidateQueries({ queryKey: orpc.tryout.find.key({ input: { id: tryoutId } }) });
			},
		}),
	);

	const handleNext = () => {
		if (isLastQuestion) {
			if (document.activeElement instanceof HTMLElement) {
				document.activeElement.blur();
			}
			setShowConfirmDialog(true);
		} else {
			nextQuestion();
		}
	};

	const handleConfirmSubmit = () => {
		if (!subtestId || isSavingAnswer) return;
		submitSubtestMutation.mutate({ tryoutId, subtestId });
	};

	const handlePrev = () => {
		prevQuestion();
	};

	const handleRaguRagu = () => {
		if (currentQuestion?.id) {
			toggleRaguRaguMutation.mutate({ tryoutId, questionId: currentQuestion.id });
		}
	};

	const isDoubtful = currentQuestion?.id && raguRaguIds.has(currentQuestion.id);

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
					<Button
						className="w-full"
						isPending={toggleRaguRaguMutation.isPending}
						variant="warning"
						onClick={handleRaguRagu}
						disabled={toggleRaguRaguMutation.isPending}
					>
						{isDoubtful ? <CheckSquareIcon /> : <SquareIcon />}
						Ragu-Ragu
					</Button>
				</div>

				<Button onClick={handleNext} isPending={submitSubtestMutation.isPending}>
					{isLastQuestion ? "Selesai" : "Selanjutnya"}
					<ArrowRightIcon weight="bold" />
				</Button>
			</div>

			<Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>{nextSubtest ? `Selesaikan ${unit}?` : "Selesaikan Tryout?"}</DialogTitle>
						<DialogDescription>
							{nextSubtest
								? `Setelah menyelesaikan ${unitLower} ini, kamu akan masuk ke jeda singkat sebelum melanjutkan ke ${nextSubtest.name} dan tidak dapat kembali mengubah jawaban.`
								: "Apakah kamu yakin ingin menyelesaikan seluruh tryout ini? Jawaban tidak dapat diubah setelah dikumpulkan."}
						</DialogDescription>
					</DialogHeader>

					{(unansweredCount > 0 || doubtfulCount > 0) && (
						<div className="flex flex-col gap-1.5 rounded-lg border border-yellow-200 bg-yellow-100/50 px-3.5 py-3 text-sm text-yellow-800">
							{unansweredCount > 0 && <p>{unansweredCount} Soal belum dijawab</p>}
							{doubtfulCount > 0 && <p>{doubtfulCount} Soal ragu-ragu</p>}
						</div>
					)}

					<DialogFooter>
						<Button
							variant="outline"
							disabled={submitSubtestMutation.isPending}
							onClick={() => setShowConfirmDialog(false)}
						>
							Cek Kembali
						</Button>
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
