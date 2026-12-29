import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, CheckSquareIcon, SquareIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { ActionError } from "@/components/ui/action-error";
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
import { Toggle } from "@/components/ui/toggle";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { useExamQuestions } from "../-hooks/use-exam-questions";
import { useExamUnit } from "../-hooks/use-exam-unit";
import { useTryoutStore } from "../-hooks/use-tryout-store";
import { isAnswered, updateUserAnswer } from "../-utils/answers";

export function QuestionFooter() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);

	const [isFinishDialogOpen, setIsFinishDialogOpen] = useState(false);
	const { unitLower } = useExamUnit();
	const queryClient = useQueryClient();
	const setCurrentQuestionId = useTryoutStore((state) => state.setCurrentQuestionId);
	const isSavingAnswer = useTryoutStore((state) => Object.keys(state.drafts).length > 0);
	const { questions, currentQuestion, currentQuestionIndex } = useExamQuestions();
	const isDoubtful = currentQuestion?.userAnswer.isDoubtful ?? false;

	const { data } = useQuery(
		orpc.tryout.find.queryOptions({
			input: { id: tryoutId },
		}),
	);

	const subtestId = data?.currentSubtest?.id;
	const subtests = data?.subtests ?? [];
	const currentSubtestIndex = subtests.findIndex((subtest) => subtest.id === subtestId);
	const nextSubtest = subtests[currentSubtestIndex + 1];
	const previousQuestion = questions[currentQuestionIndex - 1];
	const nextQuestion = questions[currentQuestionIndex + 1];

	const unansweredCount = questions.filter((question) => !isAnswered(question.userAnswer)).length;
	const doubtfulCount = questions.filter((question) => question.userAnswer.isDoubtful).length;

	const submitSubtestMutation = useMutation(
		orpc.tryout.submitSubtest.mutationOptions({
			onSuccess: async () => {
				await queryClient.invalidateQueries({ queryKey: orpc.tryout.find.key({ input: { id: tryoutId } }) });
				setIsFinishDialogOpen(false);
			},
		}),
	);

	const findQueryKey = orpc.tryout.find.queryKey({ input: { id: tryoutId } });
	const flipDoubtful = (questionId: number) =>
		queryClient.setQueryData(findQueryKey, (attempt) =>
			updateUserAnswer(attempt, questionId, (userAnswer) => ({ ...userAnswer, isDoubtful: !userAnswer.isDoubtful })),
		);

	const toggleRaguRaguMutation = useMutation(
		orpc.tryout.toggleRaguRagu.mutationOptions({
			onMutate: async ({ questionId }) => {
				await queryClient.cancelQueries({ queryKey: findQueryKey });
				flipDoubtful(questionId);
			},
			onError: (_error, { questionId }) => flipDoubtful(questionId),
		}),
	);

	const handleNext = () => {
		if (nextQuestion) setCurrentQuestionId(nextQuestion.id);
		else setIsFinishDialogOpen(true);
	};

	const handleConfirmSubmit = () => {
		if (!subtestId || isSavingAnswer) return;
		submitSubtestMutation.mutate({ tryoutId, subtestId });
	};

	const handleRaguRagu = () => {
		if (!currentQuestion || toggleRaguRaguMutation.isPending) return;
		toggleRaguRaguMutation.mutate({ tryoutId, questionId: currentQuestion.id });
	};

	return (
		<>
			<div className="max-lg:bg-card/95 max-lg:pb-safe max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:border-t max-lg:shadow-md max-lg:backdrop-blur-sm">
				<div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 max-lg:px-3 max-lg:py-3 max-lg:md:px-8">
					{currentQuestion && (
						<>
							{toggleRaguRaguMutation.variables?.questionId === currentQuestion.id && (
								<ActionError error={toggleRaguRaguMutation.error} className="basis-full justify-center" />
							)}
							<Button
								variant="outline-secondary"
								className="pointer-coarse:hit-area-half"
								onClick={() => previousQuestion && setCurrentQuestionId(previousQuestion.id)}
								isPending={submitSubtestMutation.isPending}
								disabled={!previousQuestion}
							>
								<ArrowLeftIcon />
								Sebelumnya
							</Button>

							<div className="max-sm:order-last max-sm:basis-full">
								<Toggle
									variant="warning"
									pressed={isDoubtful}
									onPressedChange={() => handleRaguRagu()}
									aria-busy={toggleRaguRaguMutation.isPending || undefined}
									className="w-full pointer-coarse:min-h-11"
								>
									{isDoubtful ? <CheckSquareIcon /> : <SquareIcon />}
									Ragu-ragu
								</Toggle>
							</div>
						</>
					)}

					<Button
						className="pointer-coarse:hit-area-half ml-auto min-w-34"
						onClick={handleNext}
						isPending={submitSubtestMutation.isPending}
					>
						{nextQuestion ? (
							<>
								Selanjutnya
								<ArrowRightIcon />
							</>
						) : (
							<>
								Selesai
								<CheckIcon />
							</>
						)}
					</Button>
				</div>
			</div>

			<Dialog
				open={isFinishDialogOpen}
				onOpenChange={(open) => {
					setIsFinishDialogOpen(open);
					if (!open) submitSubtestMutation.reset();
				}}
			>
				<DialogContent size="sm">
					<DialogHeader>
						<DialogTitle>Selesaikan {unitLower}?</DialogTitle>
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
						<ActionError error={submitSubtestMutation.error} />
						<DialogClose render={<Button variant="outline" />}>Cek kembali</DialogClose>
						<Button
							isPending={submitSubtestMutation.isPending || isSavingAnswer}
							pendingText={submitSubtestMutation.isPending ? "Mengumpulkan..." : "Menyimpan jawaban..."}
							onClick={handleConfirmSubmit}
						>
							{nextSubtest ? `Selesaikan ${unitLower}` : "Selesaikan tryout"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}
