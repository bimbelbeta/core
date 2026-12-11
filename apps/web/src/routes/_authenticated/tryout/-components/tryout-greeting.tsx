import { ArrowRightIcon, ClockIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Typography } from "@/components/ui/typography";
import { useNow } from "@/hooks/use-now";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import useCountdown from "../-hooks/use-countdown";
import { useTryoutStore } from "../-hooks/use-tryout-store";

export function TryoutGreeting() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);

	const { data } = useQuery(
		orpc.tryout.find.queryOptions({
			input: { id: tryoutId },
		}),
	);

	const queryClient = useQueryClient();
	const view = useTryoutStore((state) => state.view);
	const setView = useTryoutStore((state) => state.setView);
	const now = useNow();
	const deadline = data?.currentSubtest?.deadline ?? null;
	const { hours, minutes, seconds, isExpired } = useCountdown(deadline);

	const startSubtestMutation = useMutation(
		orpc.tryout.startSubtest.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({ queryKey: orpc.tryout.find.key({ input: { id: tryoutId } }) });
			},
		}),
	);

	const hasSubtestStarted = data?.currentSubtest?.deadline !== null;

	const submitSubtestMutation = useMutation(
		orpc.tryout.submitSubtest.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({ queryKey: orpc.tryout.find.key({ input: { id: tryoutId } }) });
			},
		}),
	);

	if (view !== "greeting" || !data || !data.currentSubtest) return null;

	const isCompletedSubtest = isExpired && data.currentSubtest.deadline !== null;

	const isOverallDeadlineExpired = data.overallDeadline && now > new Date(data.overallDeadline).getTime();

	return (
		<Card variant="panel" className="w-full">
			<div className="flex items-center justify-between gap-4">
				<Typography tabularNums variant="subtitle2" as="p" tone="muted" className="min-w-0">
					Subtest {data.currentSubtest.order}
				</Typography>
				{data.currentSubtest?.deadline && (
					<div
						className={buttonVariants({ variant: "outline", size: "sm", className: "pointer-events-none shrink-0" })}
					>
						Sisa Waktu:
						<span className="text-primary tabular-nums">
							{hours}:{minutes}:{seconds}
						</span>
					</div>
				)}
			</div>

			<Separator />

			<div className="space-y-2">
				<Typography variant="display" as="h2">
					{data.currentSubtest?.name}
				</Typography>
				{data.currentSubtest.description && (
					<Typography variant="body" tone="muted">
						{data.currentSubtest.description}
					</Typography>
				)}
				<div className="text-muted-foreground">
					<Typography>
						{data.currentSubtest.questions.length} Soal - {data.currentSubtest.duration} Menit
					</Typography>
				</div>
			</div>

			<Button
				isPending={startSubtestMutation.isPending || submitSubtestMutation.isPending}
				size="lg"
				onClick={() => {
					if (isCompletedSubtest) {
						submitSubtestMutation.mutate({ tryoutId, subtestId: data.currentSubtest!.id });
					} else if (!hasSubtestStarted) {
						startSubtestMutation.mutate(
							{ tryoutId, subtestId: data.currentSubtest!.id },
							{
								onSuccess: () => {
									setView("questions");
								},
							},
						);
					} else {
						setView("questions");
					}
				}}
				disabled={startSubtestMutation.isPending || submitSubtestMutation.isPending || isOverallDeadlineExpired}
				className="mt-8 ml-auto"
			>
				{isOverallDeadlineExpired ? (
					<>
						<ClockIcon weight="bold" />
						Tryout Berakhir
					</>
				) : isCompletedSubtest ? (
					<>
						<ClockIcon weight="bold" />
						Lanjut
					</>
				) : (
					<>
						Mulai
						<ArrowRightIcon weight="bold" />
					</>
				)}
			</Button>
		</Card>
	);
}
