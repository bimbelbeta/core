import { ArrowLeftIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import ErrorComponent from "@/components/shared/error";
import { Button } from "@/components/ui/button";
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
import { useTryoutStore } from "./-hooks/use-tryout-store";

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
	const { data, isPending, error } = useQuery(orpc.tryout.find.queryOptions({ input: { id: tryoutId } }));

	const { reset, view } = useTryoutStore();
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
	const [, hours, minutes, seconds] = useCountdown(deadline);
	const isExpired = deadline !== null && hours === "00" && minutes === "00" && seconds === "00";
	const isOnBreak = data?.currentSubtest?.status === "not_started";
	const countdownProps = { hours: String(hours), minutes: String(minutes), seconds: String(seconds), isExpired };

	const { mutate: submitExpiredSubtest, isPending: isSubmittingExpired } = useMutation(
		orpc.tryout.submitSubtest.mutationOptions({
			onSuccess: (result, variables) => {
				if (result.autoCompletedByTimer) {
					setTimeUpNotice({ kind: result.tryoutCompleted ? "completed" : "next", subtestId: variables.subtestId });
				}
				queryClient.invalidateQueries({ queryKey: orpc.tryout.result.key() });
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
			router.navigate({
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
		submitExpiredSubtest({ tryoutId, subtestId });
	}, [isExpired, canAutoSubmit, isSubmittingExpired, data?.currentSubtest?.id, submitExpiredSubtest, tryoutId]);

	const handleTimeUpContinue = () => {
		if (!timeUpNotice || !data) return;
		acknowledgedSubtestIdRef.current = timeUpNotice.subtestId;
		setTimeUpNotice(null);
		if (timeUpNotice.kind === "completed") {
			router.navigate({ to: "/tryout/results/$attemptId", params: { attemptId: String(data.attempt.id) } });
		}
	};

	if (isPending) {
		return (
			<div className="flex flex-col gap-4">
				<div className="flex items-center justify-between gap-3">
					<BackButton />
					<Skeleton className="h-10 w-72" />
				</div>
				<Skeleton className="h-96 w-full" />
			</div>
		);
	}

	if (error || !data) {
		return <ErrorComponent error={error} />;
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
					<div className="min-w-0 max-sm:order-last max-sm:basis-full sm:ml-auto">
						<TryoutInfoBar />
					</div>
				</div>
			)}

			{isOnBreak ? (
				<TryoutBreak />
			) : view === "greeting" ? (
				<TryoutGreeting countdownProps={countdownProps} />
			) : (
				<TryoutQuestions countdownProps={countdownProps} data={data} />
			)}

			<TimeUpDialog kind={timeUpNotice?.kind ?? null} onContinue={handleTimeUpContinue} />
		</div>
	);
}
