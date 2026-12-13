import { ArrowRightIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { useExamUnit } from "../-hooks/use-exam-unit";
import { useTryoutStore } from "../-hooks/use-tryout-store";

type CountdownProps = {
	hours: string;
	minutes: string;
	seconds: string;
	isExpired: boolean;
};

interface TryoutGreetingProps {
	countdownProps: CountdownProps;
}

export function TryoutGreeting({ countdownProps }: TryoutGreetingProps) {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const { data } = useQuery(orpc.tryout.find.queryOptions({ input: { id: parseRouteParamToNumber(rawTryoutId) } }));
	const setView = useTryoutStore((state) => state.setView);
	const { unit } = useExamUnit();
	const { hours, minutes, seconds, isExpired } = countdownProps;

	if (!data?.currentSubtest) return null;

	const { currentSubtest } = data;

	return (
		<Card variant="panel" className="w-full">
			<div className="flex items-center justify-between gap-4">
				<Typography tabularNums variant="subtitle2" as="p" tone="muted" className="min-w-0">
					{unit} {data.completedSubtests + 1} dari {data.totalSubtests}
				</Typography>
				{currentSubtest.deadline && (
					<div
						className={buttonVariants({
							variant: "outline",
							size: "sm",
							className: "pointer-events-none shrink-0 border border-neutral-500 font-normal",
						})}
					>
						Sisa waktu:
						<span className="font-semibold tabular-nums">
							{hours}:{minutes}:{seconds}
						</span>
					</div>
				)}
			</div>

			<Separator />

			<div className="space-y-2">
				<Typography variant="display" as="h2">
					{currentSubtest.name}
				</Typography>
				{currentSubtest.description && (
					<Typography variant="body" tone="muted">
						{currentSubtest.description}
					</Typography>
				)}
				<Typography tone="muted">
					{currentSubtest.questions.length} Soal · {currentSubtest.duration} Menit
				</Typography>
			</div>

			<Button size="lg" disabled={isExpired} onClick={() => setView("questions")} className="mt-8 ml-auto">
				Mulai
				<ArrowRightIcon weight="bold" />
			</Button>
		</Card>
	);
}
