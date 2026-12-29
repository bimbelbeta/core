import { PencilSimpleIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import useCountdown from "../-hooks/use-countdown";
import { useExamQuestions } from "../-hooks/use-exam-questions";
import { ExamScratchpadSheet } from "./exam-scratchpad-sheet";
import { QuestionGridToggle } from "./question-grid";

const ONE_MINUTE_MS = 60_000;

export function SubtestCountdownBadge({ compact = false }: { compact?: boolean }) {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const { data } = useQuery(
		orpc.tryout.find.queryOptions({
			input: { id: tryoutId },
		}),
	);
	const deadline = data?.currentSubtest?.deadline ?? null;
	const { hours, minutes, seconds, remainingMs } = useCountdown(deadline);

	if (!deadline) return null;

	return (
		<Badge
			size={compact ? "xl" : "lg"}
			variant={remainingMs <= ONE_MINUTE_MS ? "danger" : remainingMs <= 5 * ONE_MINUTE_MS ? "warning" : "outline"}
		>
			<span className={compact ? "sr-only" : undefined}>Sisa waktu:</span>
			<span className="font-semibold tabular-nums">
				{hours}:{minutes}:{seconds}
			</span>
		</Badge>
	);
}

export function QuestionHeader() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const [isScratchpadOpen, setIsScratchpadOpen] = useState(false);

	const { questions, currentQuestion, currentQuestionIndex } = useExamQuestions();
	const isDoubtful = currentQuestion?.userAnswer.isDoubtful ?? false;

	const { data } = useQuery(
		orpc.tryout.find.queryOptions({
			input: { id: tryoutId },
		}),
	);

	return (
		<div className="bg-card sticky top-20 z-10 -mt-4 flex flex-col gap-4 pt-4 sm:-mt-5 sm:pt-5">
			<div className="flex items-center justify-between gap-2">
				<div className="flex min-w-0 flex-col">
					{currentQuestion && (
						<Typography tabularNums variant="section" as="p">
							Soal {currentQuestionIndex + 1}
							<span className="sr-only"> dari {questions.length}</span>
						</Typography>
					)}
					<Typography variant="caption" tone="default" truncate title={data?.currentSubtest?.name}>
						{data?.currentSubtest?.name}
					</Typography>
				</div>

				<div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
					<Badge
						size="lg"
						variant="highlight"
						aria-hidden={!isDoubtful}
						className={isDoubtful ? "shrink-0 whitespace-nowrap" : "invisible shrink-0 whitespace-nowrap max-sm:hidden"}
					>
						Ragu-ragu
					</Badge>
					<SubtestCountdownBadge />
					<Button type="button" variant="outline" size="xs" onClick={() => setIsScratchpadOpen(true)}>
						<PencilSimpleIcon />
						Coret-coret
					</Button>
					<div className="max-sm:hidden">
						<QuestionGridToggle size="xs" />
					</div>
				</div>
			</div>
			<Separator className="w-full" />
			<ExamScratchpadSheet tryoutId={tryoutId} open={isScratchpadOpen} onOpenChange={setIsScratchpadOpen} />
		</div>
	);
}
