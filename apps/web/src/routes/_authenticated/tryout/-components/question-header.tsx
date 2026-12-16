import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { buttonVariants } from "@/components/ui/button-variants";
import { Separator } from "@/components/ui/separator";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { cn } from "@/lib/utils";
import useCountdown from "../-hooks/use-countdown";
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
		<div
			className={cn(
				buttonVariants({
					size: "xs",
					variant: "outline",
					className: "pointer-events-none border border-neutral-500 font-normal",
				}),
				isExpired && "text-destructive",
			)}
		>
			Sisa waktu:
			<span className="font-semibold tabular-nums">
				{hours}:{minutes}:{seconds}
			</span>
		</div>
	);
}

export function QuestionHeader() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);

	const currentQuestionIndex = useTryoutStore((state) => state.currentQuestionIndex);
	const isDoubtful = useTryoutStore((state) =>
		state.currentQuestion ? state.raguRaguIds.has(state.currentQuestion.id) : false,
	);

	const { data } = useQuery(
		orpc.tryout.find.queryOptions({
			input: { id: tryoutId },
		}),
	);

	const totalQuestions = data?.currentSubtest?.questions.length ?? 0;

	return (
		<>
			<div className="flex items-center justify-between gap-2">
				<div className="flex min-w-0 flex-col">
					<Typography tabularNums variant="subtitle2" as="p">
						Soal Nomor {currentQuestionIndex + 1}
						<span className="sr-only"> dari {totalQuestions}</span>
					</Typography>
					<Typography variant="caption" tone="default" truncate title={data?.currentSubtest?.name}>
						{data?.currentSubtest?.name}
					</Typography>
				</div>

				<div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
					<div
						aria-hidden={!isDoubtful}
						className={cn(
							buttonVariants({ size: "xs", variant: "warning" }),
							"pointer-events-none",
							!isDoubtful && "invisible max-sm:hidden",
						)}
					>
						Ragu-Ragu
					</div>
					<SubtestCountdownBadge />
					<div className="max-sm:hidden">
						<QuestionGridToggle />
					</div>
				</div>
			</div>
			<Separator className="w-full" />
		</>
	);
}
