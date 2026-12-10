import { ArrowLeftIcon, ArrowRightIcon, CheckSquareIcon, SquareIcon } from "@phosphor-icons/react";
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { useExamUnit } from "../-hooks/use-exam-unit";
import { useTryoutStore } from "../-hooks/use-tryout-store";
import { ExamNoticeDialog } from "./exam-notice-dialog";

export function QuestionFooter() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);

	const [notice, setNotice] = useState<"finish" | "locked" | null>(null);
	const { unitLower } = useExamUnit();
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
				setNotice(null);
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
			setNotice(nextSubtest ? "locked" : "finish");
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
					Selanjutnya
					<ArrowRightIcon weight="bold" />
				</Button>
			</div>

			<ExamNoticeDialog
				open={notice === "locked"}
				subtitle="Waktu belum habis"
				description={`Waktu belum habis, kamu belum bisa berganti ${unitLower}.`}
				onClose={() => setNotice(null)}
			/>
			<ExamNoticeDialog
				open={notice === "finish"}
				subtitle="Selesai Mengerjakan"
				description="Apakah kamu yakin sudah selesai?"
				onClose={() => setNotice(null)}
				action={
					<Button
						isPending={submitSubtestMutation.isPending || isSavingAnswer}
						pendingText={submitSubtestMutation.isPending ? "Mengumpulkan..." : "Menyimpan jawaban..."}
						onClick={handleConfirmSubmit}
					>
						Sudah Selesai
					</Button>
				}
			/>
		</>
	);
}
