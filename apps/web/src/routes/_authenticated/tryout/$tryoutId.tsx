import { ArrowLeftIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { cn } from "@/lib/utils";
import { QuestionGridToggle } from "./-components/question-grid";
import { TimeUpDialog } from "./-components/time-up-dialog";
import { TryoutBreak } from "./-components/tryout-break";
import { TryoutGreeting } from "./-components/tryout-greeting";
import { TryoutInfoBar } from "./-components/tryout-info-bar";
import { TryoutQuestions } from "./-components/tryout-questions";
import useCountdown from "./-hooks/use-countdown";
import { flushPendingChoice, useTryoutStore } from "./-hooks/use-tryout-store";

export const Route = createFileRoute("/_authenticated/tryout/$tryoutId")({
	component: RouteComponent,
});

const AUTO_SUBMIT_GRACE_MS = 3000;

type TimeUpNotice = { kind: "next" | "completed"; subtestId: number };

function BackButton() {
	return (
		<Button variant="outline-secondary" className="self-start" render={<Link to="/tryout" />}>
			<ArrowLeftIcon className="size-5" weight="bold" />
			Kembali
		</Button>
	);
}

function RouteComponent() {
	const { tryoutId: rawTryoutId } = Route.useParams();
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const router = useRouter();
	const queryClient = useQueryClient();
	const findQueryKey = orpc.tryout.find.key({ input: { id: tryoutId } });
	const { data, isPending, error, refetch } = useQuery(orpc.tryout.find.queryOptions({ input: { id: tryoutId } }));

	const view = useTryoutStore((state) => state.view);
	const reset = useTryoutStore((state) => state.reset);
	const prevSubtestIdRef = useRef<number | null>(null);
	const autoSubmittedForSubtestIdRef = useRef<number | null>(null);
	const acknowledgedSubtestIdRef = useRef<number | null>(null);
	const [timeUpNotice, setTimeUpNotice] = useState<TimeUpNotice | null>(null);
	const [canAutoSubmit, setCanAutoSubmit] = useState(false);

	useEffect(() => {
		const timer = setTimeout(() => setCanAutoSubmit(true), AUTO_SUBMIT_GRACE_MS);
		return () => clearTimeout(timer);
	}, []);

	const deadline = data?.currentSubtest?.deadline ?? null;
	const { isExpired } = useCountdown(deadline);
	const isOnBreak = data?.currentSubtest?.status === "not_started";

	const { mutate: submitExpiredSubtest, isPending: isSubmittingExpired } = useMutation(
		orpc.tryout.submitSubtest.mutationOptions({
			onSuccess: (result, variables) => {
				if (result.autoCompletedByTimer) {
					setTimeUpNotice({ kind: result.tryoutCompleted ? "completed" : "next", subtestId: variables.subtestId });
				}
				void queryClient.invalidateQueries({ queryKey: orpc.tryout.result.key() });
				return queryClient.invalidateQueries({ queryKey: findQueryKey });
			},
			onError: (error) => {
				toast.error(error.message);
				return queryClient.invalidateQueries({ queryKey: findQueryKey });
			},
		}),
	);

	useEffect(() => {
		if (!data || timeUpNotice) return;

		const { autoSubmittedSubtestId, currentSubtest, attempt } = data;
		if (autoSubmittedSubtestId !== null && acknowledgedSubtestIdRef.current !== autoSubmittedSubtestId) {
			setTimeUpNotice({ kind: currentSubtest ? "next" : "completed", subtestId: autoSubmittedSubtestId });
			return;
		}

		if (attempt.status === "finished" || !currentSubtest) {
			void router.navigate({
				to: "/tryout/results/$attemptId",
				params: { attemptId: String(attempt.id) },
				replace: true,
			});
			return;
		}

		if (prevSubtestIdRef.current !== currentSubtest.id) {
			reset();
			prevSubtestIdRef.current = currentSubtest.id;
		}
	}, [data, timeUpNotice, router, reset]);

	useEffect(() => {
		const subtestId = data?.currentSubtest?.id;
		if (
			!isExpired ||
			!canAutoSubmit ||
			isSubmittingExpired ||
			subtestId === undefined ||
			autoSubmittedForSubtestIdRef.current === subtestId
		) {
			return;
		}
		autoSubmittedForSubtestIdRef.current = subtestId;
		void Promise.race([
			flushPendingChoice(),
			new Promise<void>((resolve) => {
				setTimeout(resolve, 2000);
			}),
		]).finally(() => {
			submitExpiredSubtest(
				{ tryoutId, subtestId },
				{
					onError: () => {
						autoSubmittedForSubtestIdRef.current = null;
					},
				},
			);
		});
	}, [isExpired, canAutoSubmit, isSubmittingExpired, data?.currentSubtest?.id, submitExpiredSubtest, tryoutId]);

	const handleTimeUpContinue = () => {
		if (!timeUpNotice || !data) return;
		acknowledgedSubtestIdRef.current = timeUpNotice.subtestId;
		setTimeUpNotice(null);
		if (timeUpNotice.kind === "completed") {
			void router.navigate({ to: "/tryout/results/$attemptId", params: { attemptId: String(data.attempt.id) } });
		}
	};

	if (isPending) {
		return (
			<div className="flex flex-col gap-4">
				<div className="flex items-center justify-between gap-3">
					<BackButton />
					<Skeleton className="h-10 w-72" />
				</div>
				<Card variant="panel" className="w-full" aria-hidden>
					<div className="flex items-center justify-between gap-4">
						<div className="flex h-7 items-center">
							<Skeleton className="h-4.5 w-28" />
						</div>
						<Skeleton className="h-9 w-40" />
					</div>
					<Separator />
					<div className="space-y-2">
						<div className="flex h-9.5 items-center sm:h-11">
							<Skeleton className="h-7 w-72 max-w-full sm:h-8" />
						</div>
						<div className="flex h-5 items-center">
							<Skeleton className="h-3.5 w-32" />
						</div>
					</div>
					<Skeleton className="mt-8 ml-auto h-11 w-28" />
				</Card>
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
		<div className={cn("flex flex-col gap-4", view === "questions" && !isOnBreak && "h-screen-inset")}>
			{!isOnBreak && (
				<div className="flex flex-wrap items-center justify-between gap-3">
					<BackButton />
					{view === "questions" && (
						<div className="sm:hidden">
							<QuestionGridToggle />
						</div>
					)}
					<div className="min-w-0 max-sm:basis-full sm:ml-auto">
						<TryoutInfoBar />
					</div>
				</div>
			)}

			{isOnBreak && !timeUpNotice ? <TryoutBreak /> : view === "greeting" ? <TryoutGreeting /> : <TryoutQuestions />}

			<TimeUpDialog kind={timeUpNotice?.kind ?? null} onContinue={handleTimeUpContinue} />
		</div>
	);
}
