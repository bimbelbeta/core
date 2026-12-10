import { ListIcon } from "@phosphor-icons/react";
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

export function QuestionGridToggle() {
	const toggleQuestionGrid = useTryoutStore((state) => state.toggleQuestionGrid);

	return (
		<Button size="xs" onClick={toggleQuestionGrid}>
			<ListIcon className="size-5" />
			Daftar Soal
		</Button>
	);
}

export function QuestionHeader({ countdownProps }: QuestionHeaderProps) {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);

	const { currentQuestionIndex, currentQuestion, raguRaguIds } = useTryoutStore();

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
					)}
					<div className="max-sm:hidden">
						<QuestionGridToggle />
					</div>
				</div>
			</div>
			<Separator className="w-full" />
		</>
	);
}
