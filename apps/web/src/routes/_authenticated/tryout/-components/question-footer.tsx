import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, CheckSquareIcon, SquareIcon } from "@phosphor-icons/react";
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { useTryoutStore } from "../-hooks/use-tryout-store";

export function QuestionFooter() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);

	const [isDialogOpen, setIsDialogOpen] = useState(false);
	const queryClient = useQueryClient();
	const { currentQuestionIndex, setView, nextQuestion, prevQuestion, currentQuestion, raguRaguIds } = useTryoutStore();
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

	const submitSubtestMutation = useMutation(
		orpc.tryout.submitSubtest.mutationOptions({
			onSuccess: (data) => {
				queryClient.invalidateQueries({ queryKey: orpc.tryout.find.key({ input: { id: tryoutId } }) });
				if (data.tryoutCompleted) {
					toast.success("Selamat, kamu telah menyelesaikan tryout!");
				}
				setIsDialogOpen(false);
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
			setIsDialogOpen(true);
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

			<Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Selesaikan Subtest?</DialogTitle>
						<DialogDescription>
							{nextSubtest ? (
								<span>
									Anda akan melanjutkan ke subtest berikutnya: <strong>{nextSubtest.name}</strong>. Anda tidak akan
									dapat mengubah jawaban Anda lagi, pastikan semua jawaban sudah sesuai.
								</span>
							) : (
								"Anda akan menyelesaikan tryout ini."
							)}
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<DialogClose render={<Button variant="outline" />}>Batal</DialogClose>
						<Button
							isPending={submitSubtestMutation.isPending || isSavingAnswer}
							pendingText={submitSubtestMutation.isPending ? "Memindahkan..." : "Menyimpan jawaban..."}
							onClick={handleConfirmSubmit}
							disabled={submitSubtestMutation.isPending || isSavingAnswer}
						>
							{submitSubtestMutation.isPending
								? "Memindahkan..."
								: isSavingAnswer
									? "Menyimpan jawaban..."
									: "Ya, Lanjutkan"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}
