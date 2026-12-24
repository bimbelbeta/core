import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { useNow } from "@/hooks/use-now";
import { getErrorMessage } from "@/lib/error-message";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { useExamUnit } from "../-hooks/use-exam-unit";
import { useTryoutStore } from "../-hooks/use-tryout-store";

const BREAK_DURATION_MS = 60_000;

function formatBreakCountdown(remainingMs: number) {
	const totalSeconds = Math.floor(remainingMs / 1000);
	const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
	const seconds = String(totalSeconds % 60).padStart(2, "0");
	return `${minutes}:${seconds}`;
}

export function TryoutBreak() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/_authenticated/tryout/$tryoutId" });
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const findQueryKey = orpc.tryout.find.key({ input: { id: tryoutId } });
	const { data } = useQuery(orpc.tryout.find.queryOptions({ input: { id: tryoutId } }));
	const queryClient = useQueryClient();
	const setView = useTryoutStore((state) => state.setView);
	const { unit, unitLower } = useExamUnit();
	const now = useNow(250);
	const autoStartedSubtestIdRef = useRef<number | null>(null);

	const { mutate: startSubtest, isPending } = useMutation(
		orpc.tryout.startSubtest.mutationOptions({
			onSuccess: () => {
				setView("questions");
				return queryClient.invalidateQueries({ queryKey: findQueryKey });
			},
			onError: (error) => {
				toast.error(getErrorMessage(error));
				return queryClient.invalidateQueries({ queryKey: findQueryKey });
			},
		}),
	);

	const nextSubtest = data?.currentSubtest;
	const breakDeadlineMs = data?.breakDeadline ? new Date(data.breakDeadline).getTime() : null;
	const remainingMs = breakDeadlineMs === null ? 0 : Math.max(breakDeadlineMs - now, 0);
	const isBreakOver = breakDeadlineMs !== null && remainingMs === 0;
	const remainingPercent = Math.min((remainingMs / BREAK_DURATION_MS) * 100, 100);

	useEffect(() => {
		if (!isBreakOver || !nextSubtest || autoStartedSubtestIdRef.current === nextSubtest.id) return;
		autoStartedSubtestIdRef.current = nextSubtest.id;
		startSubtest(
			{ tryoutId, subtestId: nextSubtest.id },
			{
				onError: () => {
					autoStartedSubtestIdRef.current = null;
				},
			},
		);
	}, [isBreakOver, nextSubtest, startSubtest, tryoutId]);

	if (!data || !nextSubtest) return null;

	return (
		<div className="enter-view flex justify-center py-6 sm:py-16">
			<section className="bg-card flex w-full max-w-140 flex-col items-center gap-4.5 rounded-xl px-6 py-8 text-center shadow-lg sm:px-12 sm:py-10">
				<Badge variant="accent">Jeda antar {unitLower}</Badge>
				<Typography as="h2" variant="subtitle1" tabularNums>
					{unit} {data.completedSubtests} selesai, istirahat sebentar
				</Typography>
				<Typography tone="muted" tabularNums>
					{unit} berikutnya: {nextSubtest.name} ({formatCount(nextSubtest.questionCount)} soal · {nextSubtest.duration}{" "}
					menit)
				</Typography>
				<p role="timer" className="text-secondary-700 text-6xl font-bold tabular-nums sm:text-7xl">
					{formatBreakCountdown(remainingMs)}
				</p>
				<Progress
					value={remainingPercent}
					min={0}
					max={100}
					aria-label={`Progres waktu jeda ${unitLower}`}
					getValueLabel={() => formatBreakCountdown(remainingMs)}
				>
					<ProgressTrack variant="timer">
						<ProgressIndicator variant="timer" />
					</ProgressTrack>
				</Progress>
				<Typography variant="caption">
					{isBreakOver
						? `Waktu jeda habis. Memulai ${unitLower} berikutnya secara otomatis...`
						: `${unit} berikutnya dimulai otomatis saat jeda 1 menit habis. Kamu bisa langsung mulai sebelum waktunya.`}
				</Typography>
				<Button
					className="w-full"
					isPending={isPending}
					pendingText="Memulai..."
					onClick={() => startSubtest({ tryoutId, subtestId: nextSubtest.id })}
				>
					Mulai sekarang
				</Button>
			</section>
		</div>
	);
}
