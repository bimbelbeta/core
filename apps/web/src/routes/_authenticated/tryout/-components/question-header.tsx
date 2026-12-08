import { ClockIcon, ListIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Separator } from "@/components/ui/separator";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { cn } from "@/lib/utils";
import { useTryoutStore } from "../-hooks/use-tryout-store";

type CountdownProps = {
	hours: string;
	minutes: string;
	seconds: string;
	isExpired: boolean;
};

interface QuestionHeaderProps {
	countdownProps: CountdownProps;
}

export function QuestionHeader({ countdownProps }: QuestionHeaderProps) {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);

	const { currentQuestionIndex, currentQuestion, raguRaguIds, toggleQuestionGrid } = useTryoutStore();

	const { data } = useQuery(
		orpc.tryout.find.queryOptions({
			input: { id: tryoutId },
		}),
	);

	const questions = data?.currentSubtest?.questions ?? [];
	const totalQuestions = questions.length;
	const { hours, minutes, seconds, isExpired } = countdownProps;

	const isDoubtful = currentQuestion ? raguRaguIds.has(currentQuestion.id) : false;

	return (
		<>
			<div className="flex justify-between gap-2 max-sm:flex-col lg:items-center">
				<div className="flex min-w-0 flex-col">
					<Typography tabularNums variant="subtitle2" as="p">
						Soal Nomor {currentQuestionIndex + 1} dari {totalQuestions}
					</Typography>
					<Typography truncate tone="muted" title={data?.currentSubtest?.name}>
						{data?.currentSubtest?.name}
					</Typography>
				</div>

				<div className="flex shrink-0 items-center gap-2">
					{isDoubtful && (
						<div className={cn(buttonVariants({ size: "xs", variant: "warning" }), "pointer-events-none")}>
							Ragu-Ragu
						</div>
					)}
					{data?.currentSubtest?.deadline && (
						<div
							className={cn(
								buttonVariants({
									size: "xs",
									variant: "outline",
									className: "text-secondary-700 pointer-events-none tabular-nums",
								}),
								isExpired && "text-destructive",
							)}
						>
							<ClockIcon className="size-5" />
							{hours}:{minutes}:{seconds}
						</div>
					)}
					<Button size="xs" variant="default" onClick={toggleQuestionGrid}>
						<ListIcon className="size-5" />
						Daftar Soal
					</Button>
				</div>
			</div>
			<Separator className="w-full" />
		</>
	);
}
