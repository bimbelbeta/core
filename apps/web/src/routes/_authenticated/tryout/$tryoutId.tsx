import { ArrowLeftIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import ErrorComponent from "@/components/shared/error";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { cn } from "@/lib/utils";
import { TryoutGreeting } from "./-components/tryout-greeting";
import { TryoutQuestions } from "./-components/tryout-questions";
import useCountdown from "./-hooks/use-countdown";
import { useTryoutStore } from "./-hooks/use-tryout-store";

export const Route = createFileRoute("/_authenticated/tryout/$tryoutId")({
	component: RouteComponent,
});

function SubtestAutoSubmitWatcher() {
	const { tryoutId: rawTryoutId } = Route.useParams();
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const router = useRouter();
	const queryClient = useQueryClient();
	const { data } = useQuery(
		orpc.tryout.find.queryOptions({
			input: { id: tryoutId },
		}),
	);
	const setView = useTryoutStore((state) => state.setView);
	const hasAutoSubmitted = useRef(false);
	const [canAutoSubmit, setCanAutoSubmit] = useState(false);

	const attemptId = data?.attempt.id;
	const subtestId = data?.currentSubtest?.id ?? null;
	const deadline = data?.currentSubtest?.deadline ?? null;

	useEffect(() => {
		const timer = setTimeout(() => {
			setCanAutoSubmit(true);
		}, 3000);
		return () => clearTimeout(timer);
	}, []);

	useEffect(() => {
		hasAutoSubmitted.current = false;
	}, [subtestId]);

	const { isExpired } = useCountdown(deadline);

	const submitSubtestMutation = useMutation(
		orpc.tryout.submitSubtest.mutationOptions({
			onSuccess: (responseData) => {
				queryClient.invalidateQueries({ queryKey: orpc.tryout.find.key({ input: { id: tryoutId } }) });
				queryClient.invalidateQueries({
					queryKey: orpc.tryout.result.key({ input: { attemptId } }),
				});
				if (responseData.tryoutCompleted) {
					toast.success("Tryout selesai!");
				} else {
					toast.info("Waktu habis! Subtest otomatis dikumpulkan.");
				}
				setView("greeting");
			},
			onError: (error: Error) => {
				toast.error(error.message);
			},
		}),
	);

	useEffect(() => {
		if (
			isExpired &&
			deadline &&
			subtestId !== null &&
			!hasAutoSubmitted.current &&
			!submitSubtestMutation.isPending &&
			canAutoSubmit
		) {
			hasAutoSubmitted.current = true;
			submitSubtestMutation.mutate({ tryoutId, subtestId });
			router.navigate({ to: "/tryout" });
		}
	}, [isExpired, deadline, subtestId, tryoutId, submitSubtestMutation, router, canAutoSubmit]);

	return null;
}

function RouteComponent() {
	const { tryoutId: rawTryoutId } = Route.useParams();
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const router = useRouter();
	const { data, isPending, error } = useQuery(
		orpc.tryout.find.queryOptions({
			input: { id: tryoutId },
		}),
	);

	const view = useTryoutStore((state) => state.view);
	const reset = useTryoutStore((state) => state.reset);
	const prevSubtestIdRef = useRef<number | null>(null);

	useEffect(() => {
		if (!data) return;

		if (data.attempt === null) {
			toast.error("Kamu belum memulai tryout ini");
			router.navigate({ to: "/tryout" });
			return;
		}

		if (data.attempt.status === "finished") {
			router.navigate({ to: "/tryout" });
			return;
		}

		if (data.currentSubtest === null) {
			toast.success("Tryout selesai!");
			router.navigate({ to: "/tryout" });
			return;
		}

		if (prevSubtestIdRef.current !== data.currentSubtest.id) {
			reset();
			prevSubtestIdRef.current = data.currentSubtest.id;
		}
	}, [data, router, reset]);

	if (isPending) {
		return (
			<div className="flex flex-col gap-4">
				<div className="flex flex-col gap-1">
					<Button variant="ghost" size="sm" render={<Link to="/tryout" />}>
						<ArrowLeftIcon />
						Kembali
					</Button>
					<Skeleton className="h-8 w-56" />
				</div>
				<Skeleton className="h-96 w-full" />
			</div>
		);
	}

	if (error || !data) {
		return <ErrorComponent error={error} />;
	}

	return (
		<div className={cn("flex flex-col gap-4", view === "questions" && "h-screen-inset")}>
			<SubtestAutoSubmitWatcher />
			<div className="flex flex-col gap-1">
				<Button variant="ghost" size="sm" className="self-start" render={<Link to="/tryout" />}>
					<ArrowLeftIcon />
					Kembali
				</Button>
				<Typography variant="title">{data.title}</Typography>
			</div>

			{view === "greeting" ? <TryoutGreeting /> : <TryoutQuestions />}
		</div>
	);
}
