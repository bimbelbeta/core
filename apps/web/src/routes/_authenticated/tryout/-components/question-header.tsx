import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import useCountdown from "../-hooks/use-countdown";
import { useExamQuestions } from "../-hooks/use-exam-questions";
import { useTryoutStore } from "../-hooks/use-tryout-store";
import { QuestionGridToggle } from "./question-grid";

function SubtestCountdownBadge() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const { data } = useQuery(
		orpc.tryout.find.queryOptions({
			input: { id: tryoutId },
		}),
	);
	const deadline = data?.currentSubtest?.deadline ?? null;
	const { hours, minutes, seconds, isExpired } = useCountdown(deadline);

	if (!deadline) return null;

	return (
		<Badge size="lg" variant={isExpired ? "danger" : "outline"}>
			Sisa waktu:
			<span className="font-semibold tabular-nums">
				{hours}:{minutes}:{seconds}
			</span>
		</Badge>
	);
}

export function QuestionHeader() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);

	const currentQuestionIndex = useTryoutStore((state) => state.currentQuestionIndex);
	const { questions, currentQuestion } = useExamQuestions();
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
					<Typography tabularNums variant="subtitle2" as="p">
						Soal Nomor {currentQuestionIndex + 1}
						<span className="sr-only"> dari {questions.length}</span>
					</Typography>
					<Typography variant="caption" tone="default" truncate title={data?.currentSubtest?.name}>
						{data?.currentSubtest?.name}
					</Typography>
				</div>

				<div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
					<Badge
						size="lg"
						variant="highlight"
						aria-hidden={!isDoubtful}
						className={isDoubtful ? undefined : "invisible max-sm:hidden"}
					>
						Ragu-ragu
					</Badge>
					<SubtestCountdownBadge />
					<div className="max-sm:hidden">
						<QuestionGridToggle />
					</div>
				</div>
			</div>
			<Separator className="w-full" />
		</div>
	);
}
