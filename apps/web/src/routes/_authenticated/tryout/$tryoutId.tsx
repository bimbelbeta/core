import { ArrowLeftIcon } from "@phosphor-icons/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { orpc } from "@/lib/orpc";
import { getServerNow } from "@/lib/server-clock";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { cn } from "@/lib/utils";
import { QuestionGridToggle } from "./-components/question-grid";
import { TimeUpDialog } from "./-components/time-up-dialog";
import { TryoutBreak } from "./-components/tryout-break";
import { TryoutInfoBar } from "./-components/tryout-info-bar";
import { TryoutQuestions } from "./-components/tryout-questions";
import { useAnswerAutosave } from "./-hooks/use-answer-autosave";
import { useExamUnit } from "./-hooks/use-exam-unit";
import { useTryoutStore } from "./-hooks/use-tryout-store";

export const Route = createFileRoute("/_authenticated/tryout/$tryoutId")({
	component: RouteComponent,
});

const DEADLINE_RECHECK_MS = 1000;

type TimeUpNotice = { kind: "next" | "completed"; subtestId: number };

function BackButton() {
	const { level } = useExamUnit();

	return (
		<Button
			variant="outline-secondary"
			className="self-start"
			render={<Link to="/tryout" search={{ level, tab: "daftar" }} />}
		>
			<ArrowLeftIcon />
			Kembali
		</Button>
	);
}

function RouteComponent() {
	const { tryoutId: rawTryoutId } = Route.useParams();
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const router = useRouter();
	const queryClient = useQueryClient();
	const { data, isPending, error, refetch } = useQuery(
		orpc.tryout.find.queryOptions({
			input: { id: tryoutId },
			// The server closes the subtest when its deadline passes, so the page only has to ask again at that moment.
			refetchInterval: ({ state }) => {
				const deadline = state.data?.currentSubtest?.deadline;
				return deadline ? Math.max(deadline.getTime() - getServerNow(), DEADLINE_RECHECK_MS) : false;
			},
			refetchIntervalInBackground: true,
		}),
	);

	const openSubtest = useTryoutStore((state) => state.openSubtest);
	const forgetAttempt = useTryoutStore((state) => state.forgetAttempt);
	const prevSubtestIdRef = useRef<number | null>(null);
	const acknowledgedSubtestIdRef = useRef<number | null>(null);
	const [timeUpNotice, setTimeUpNotice] = useState<TimeUpNotice | null>(null);

	useAnswerAutosave(tryoutId);

	const isOnBreak = data?.currentSubtest?.status === "not_started";

	useEffect(() => {
		if (!data || timeUpNotice) return;

		const { autoSubmittedSubtestId, currentSubtest, attempt } = data;
		if (autoSubmittedSubtestId !== null && acknowledgedSubtestIdRef.current !== autoSubmittedSubtestId) {
			setTimeUpNotice({ kind: currentSubtest ? "next" : "completed", subtestId: autoSubmittedSubtestId });
			return;
		}

		if (attempt.status === "finished" || !currentSubtest) {
			forgetAttempt(attempt.id);
			// Results, progress and wrong questions refetch when they open; refetching here would rerun this effect.
			void queryClient.invalidateQueries({ queryKey: orpc.tryout.key(), refetchType: "none" });
			void router.navigate({
				to: "/tryout/results/$attemptId",
				params: { attemptId: String(attempt.id) },
				replace: true,
			});
			return;
		}

		if (prevSubtestIdRef.current !== currentSubtest.id) {
			openSubtest(attempt.id, currentSubtest.questions);
			prevSubtestIdRef.current = currentSubtest.id;
		}
	}, [data, timeUpNotice, router, queryClient, openSubtest, forgetAttempt]);

	const handleTimeUpContinue = () => {
		if (!timeUpNotice) return;
		acknowledgedSubtestIdRef.current = timeUpNotice.subtestId;
		setTimeUpNotice(null);
	};

	if (isPending) {
		return (
			<div className="h-exam flex flex-col gap-4">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<BackButton />
					<Skeleton className="h-10 w-24 sm:hidden" />
					<div className="min-w-0 max-sm:basis-full sm:ml-auto">
						<Skeleton className="h-12 w-full sm:h-10.5 sm:w-72" />
					</div>
				</div>
				<div className="flex min-h-0 flex-1 flex-col max-lg:pb-16 max-sm:pb-24">
					<Card variant="panel" className="flex-1" aria-hidden>
						<div className="flex items-center justify-between gap-2">
							<div className="flex min-w-0 flex-col">
								<div className="flex h-7 items-center">
									<Skeleton className="h-5 w-16" />
								</div>
								<div className="flex h-4 items-center">
									<Skeleton className="h-3 w-28" />
								</div>
							</div>
							<Skeleton className="h-8 w-38" />
						</div>
						<Separator />
						<div className="flex-1 space-y-3 rounded-lg border p-4">
							<Skeleton className="h-5 w-full" />
							<Skeleton className="h-5 w-2/3" />
						</div>
						<div className="flex justify-between gap-2 max-lg:hidden">
							<Skeleton className="h-10 w-36" />
							<Skeleton className="h-10 w-36" />
						</div>
					</Card>
				</div>
			</div>
		);
	}

	if (!data) {
		return (
			<ErrorState
				title="Tryout gagal dimuat"
				error={error}
				onRetry={refetch}
				action={
					<Button variant="outline" size="sm" render={<Link to="/tryout" />}>
						Kembali ke tryout
					</Button>
				}
			/>
		);
	}

	return (
		<div className={cn("flex flex-col gap-4", !isOnBreak && "h-exam")}>
			{!isOnBreak && (
				<div className="flex flex-wrap items-center justify-between gap-3">
					<BackButton />
					<div className="sm:hidden">
						<QuestionGridToggle />
					</div>
					<div className="min-w-0 max-sm:basis-full sm:ml-auto">
						<TryoutInfoBar />
					</div>
				</div>
			)}

			{isOnBreak && !timeUpNotice ? <TryoutBreak /> : <TryoutQuestions />}

			<TimeUpDialog kind={timeUpNotice?.kind ?? null} onContinue={handleTimeUpContinue} />
		</div>
	);
}
