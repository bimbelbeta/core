import {
	ArrowCounterClockwiseIcon,
	ArrowLeftIcon,
	ArrowRightIcon,
	InfoIcon,
	LockSimpleIcon,
	ScalesIcon,
} from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ErrorState, InlineError } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IndexMarker } from "@/components/ui/index-marker";
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatDaysAgo } from "@/lib/format-date";
import { formatCount, formatScore } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import {
	AttemptComparisonPanel,
	formatAttemptLabel,
	getDefaultCompareAttemptId,
} from "./-components/attempt-comparison-panel";
import { RetakeButton } from "./-components/retake-button";
import { useRankingOverview } from "./-hooks/use-ranking-overview";

export const Route = createFileRoute("/_authenticated/tryout/results/$attemptId")({
	component: RouteComponent,
});

function RouteComponent() {
	const { attemptId: rawAttemptId } = Route.useParams();
	const attemptId = parseRouteParamToNumber(rawAttemptId);
	const { data, isPending, error, refetch } = useQuery(orpc.tryout.result.queryOptions({ input: { attemptId } }));
	const [isComparing, setIsComparing] = useState(false);
	const [compareSelection, setCompareSelection] = useState<{ forAttemptId: number; targetId: number } | null>(null);

	if (isPending) {
		return (
			<div className="flex flex-col gap-6 sm:gap-8" aria-busy>
				<Button variant="outline-secondary" className="self-start" render={<Link to="/tryout" />}>
					<ArrowLeftIcon />
					Kembali
				</Button>

				<section className="flex flex-col gap-4">
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="flex h-7.5 items-center">
							<Skeleton className="h-6 w-64 max-w-full" />
						</div>
						<Button variant="outline-secondary" disabled className="max-sm:flex-1">
							<ArrowCounterClockwiseIcon />
							Kerjakan ulang
						</Button>
					</div>
					<div className="grid grid-cols-2 gap-3 sm:gap-4">
						{["Skor", "Peringkat"].map((label) => (
							<Card key={label} variant="stat" tone="accent">
								<Typography weight="medium">{label}</Typography>
								<div className="flex h-9 items-center sm:h-12">
									<Skeleton className="h-7 w-24 sm:h-10 sm:w-32" />
								</div>
							</Card>
						))}
					</div>
				</section>

				<section className="flex flex-col gap-4 sm:gap-6">
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="flex flex-col gap-1.5">
							<div className="flex h-7 items-center">
								<Skeleton className="h-5 w-56" />
							</div>
							<div className="flex h-5 items-center">
								<Skeleton className="h-3.5 w-80 max-w-full" />
							</div>
						</div>
						<Button variant="outline-secondary" disabled className="shrink-0">
							Soal salah dari semua tryout
						</Button>
					</div>

					<Card variant="flush" className="max-sm:hidden">
						<div className="bg-primary-100 h-12" />
						{Array.from({ length: 4 }).map((_, i) => (
							<div
								// eslint-disable-next-line react/no-array-index-key -- skeleton items
								key={i.toString()}
								className="flex items-center gap-4 border-b px-5 py-3 last:border-b-0"
							>
								<div className="w-20">
									<Skeleton className="h-4 w-5" />
								</div>
								<div className="flex-1">
									<Skeleton className="h-4 w-56 max-w-full" />
								</div>
								<div className="flex w-48 flex-col gap-1.5">
									<Skeleton className="h-4 w-14" />
									<Skeleton className="h-2 w-full" />
								</div>
								<div className="w-36">
									<Skeleton className="h-4 w-20" />
								</div>
								<Skeleton className="size-9 shrink-0" />
							</div>
						))}
					</Card>

					<ol className="flex flex-col gap-3 sm:hidden">
						{Array.from({ length: 4 }).map((_, i) => (
							<Card
								// eslint-disable-next-line react/no-array-index-key -- skeleton items
								key={i.toString()}
								variant="row"
								render={<li />}
							>
								<IndexMarker variant="dot">{i + 1}</IndexMarker>
								<div className="flex min-w-0 flex-1 flex-col gap-1">
									<div className="flex h-5 items-center">
										<Skeleton className="h-4 w-48 max-w-full" />
									</div>
									<div className="flex h-4 items-center">
										<Skeleton className="h-3 w-36" />
									</div>
									<Skeleton className="h-2 w-full" />
								</div>
								<Skeleton className="size-9 shrink-0" />
							</Card>
						))}
					</ol>
				</section>
			</div>
		);
	}

	if (!data) {
		return (
			<ErrorState
				title="Hasil tryout gagal dimuat"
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

	const isTka = data.tryout.category !== "utbk";
	const unit = isTka ? "mapel" : "subtest";
	const finishedAttempts = data.allAttempts.filter((attempt) => attempt.status === "finished");
	const otherAttempts = finishedAttempts.filter((attempt) => attempt.id !== attemptId);
	const canCompare = finishedAttempts.length >= 2 && otherAttempts.length >= 1;
	const defaultCompareAttemptId = getDefaultCompareAttemptId(finishedAttempts, attemptId, data.isRetake);
	const compareAttemptId =
		compareSelection?.forAttemptId === attemptId &&
		otherAttempts.some((attempt) => attempt.id === compareSelection.targetId)
			? compareSelection.targetId
			: defaultCompareAttemptId;

	const subtestAttempts = new Map(data.subtestAttempts.map((attempt) => [attempt.subtestId, attempt]));
	const subtests = data.tryout.subtests.map((subtest, index) => {
		const attempt = subtestAttempts.get(subtest.id);
		const correctCount = attempt?.correctCount ?? 0;
		const questionCount = attempt?.questionCount ?? 0;
		return {
			...subtest,
			number: index + 1,
			score: attempt?.score ?? 0,
			correctCount,
			questionCount,
			correctLabel: questionCount > 0 ? `${formatCount(correctCount)} / ${formatCount(questionCount)} benar` : null,
			durationLabel: `${formatCount(subtest.duration)} menit`,
		};
	});
	const subtestScores = subtests.map((subtest) => subtest.score);
	const maxSubtestScore = subtestScores.length > 0 ? Math.max(...subtestScores) : 0;
	const minSubtestScore = subtestScores.length > 0 ? Math.min(...subtestScores) : 0;
	const hasScoreVariance = subtests.length >= 2 && maxSubtestScore > minSubtestScore;
	const getSubtestBadge = (score: number) => {
		if (!hasScoreVariance) return null;
		if (score === maxSubtestScore) return "strongest";
		if (score === minSubtestScore) return "weakest";
		return null;
	};

	return (
		<div className="flex flex-col gap-6 sm:gap-8">
			<Button
				variant="outline-secondary"
				className="self-start"
				render={<Link to="/tryout" search={{ level: isTka ? "tka" : "utbk", tab: "hasil" }} />}
			>
				<ArrowLeftIcon />
				Kembali
			</Button>

			<section className="flex flex-col gap-4">
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<Typography variant="page" as="h1" className="min-w-0 wrap-break-word">
						{data.tryout.title}
					</Typography>
					<div className="flex shrink-0 flex-wrap items-center gap-2 sm:gap-3">
						<AttemptSelector attemptId={attemptId} />
						{canCompare && (
							<Button
								variant={isComparing ? "outline-subtle" : "outline-secondary"}
								aria-expanded={isComparing}
								aria-controls={isComparing ? "attempt-comparison-panel" : undefined}
								onClick={() => setIsComparing((prev) => !prev)}
								className="max-sm:flex-auto"
							>
								<ScalesIcon />
								Bandingkan
							</Button>
						)}
						<RetakeButton
							tryoutId={data.tryout.id}
							disabled={!data.tryout.isOpen}
							withIcon
							className="max-sm:flex-auto"
						/>
					</div>
				</div>
				{data.isRetake && (
					<Card variant="row" tone="primary">
						<InfoIcon weight="fill" className="text-primary-700 size-5 shrink-0" />
						Hasil pengerjaan ulang bersifat latihan dan tidak mempengaruhi peringkat resmi di papan peringkat.
					</Card>
				)}
				<div className="grid grid-cols-2 gap-3 sm:gap-4">
					<Card variant="stat" tone="accent">
						<Typography weight="medium">Skor</Typography>
						<div className="flex flex-wrap items-end gap-x-2">
							<span className="text-primary-800 text-3xl font-bold tabular-nums sm:text-5xl">
								{formatCount(data.score ?? 0)}
							</span>
							<Typography tone="muted" weight="medium" tabularNums>
								/ {formatCount(data.maxScore)}
							</Typography>
						</div>
					</Card>
					<RankCard attemptId={attemptId} />
				</div>
			</section>

			{canCompare && isComparing && compareAttemptId !== null && (
				<section id="attempt-comparison-panel" aria-label="Perbandingan percobaan">
					<AttemptComparisonPanel
						attemptId={attemptId}
						compareAttemptId={compareAttemptId}
						onSelectCompareAttemptId={(targetId) => setCompareSelection({ forAttemptId: attemptId, targetId })}
					/>
				</section>
			)}

			<section className="flex flex-col gap-4 sm:gap-6">
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex flex-col gap-1.5">
						<Typography variant="section" as="h2" weight="bold">
							Pembahasan per {unit}
						</Typography>
						<Typography tone="muted">Buka untuk melihat jawaban dan pembahasan tiap {unit}</Typography>
					</div>
					<Button
						variant="outline-secondary"
						className="shrink-0"
						render={<Link to="/tryout/soal-salah" search={{ level: isTka ? "tka" : "utbk", attemptId }} />}
					>
						Soal salah dari semua tryout
					</Button>
				</div>

				<Card variant="flush" className="max-sm:hidden">
					<table className="w-full text-left">
						<thead className="bg-primary-100 text-primary-600">
							<tr>
								<th className="w-24 py-3 pr-4 pl-5 font-semibold">No</th>
								<th className="px-4 py-3 font-normal">Nama {unit}</th>
								<th className="w-56 px-4 py-3 font-normal">Skor</th>
								<th className="w-44 px-4 py-3 font-normal">Durasi</th>
								<th className="w-20 py-3 pr-5">
									<span className="sr-only">Pembahasan</span>
								</th>
							</tr>
						</thead>
						<tbody className="text-base">
							{subtests.map((subtest) => (
								<tr key={subtest.id} className="border-b last:border-b-0">
									<td className="py-3 pr-4 pl-5 tabular-nums">{subtest.number}</td>
									<td className="px-4 py-3 wrap-break-word">
										<div className="flex flex-wrap items-center gap-2">
											<span>{subtest.name}</span>
											<SubtestBadge status={getSubtestBadge(subtest.score)} />
										</div>
									</td>
									<td className="px-4 py-3">
										<div className="flex flex-col gap-1.5">
											<div className="flex items-baseline justify-between gap-2">
												<span className="font-medium tabular-nums">{formatScore(subtest.score)}</span>
												{subtest.correctLabel && (
													<Typography variant="caption" tabularNums>
														{subtest.correctLabel}
													</Typography>
												)}
											</div>
											<SubtestAccuracyBar correctCount={subtest.correctCount} questionCount={subtest.questionCount} />
										</div>
									</td>
									<td className="px-4 py-3 tabular-nums">{subtest.durationLabel}</td>
									<td className="py-3 pr-5 text-right">
										<ReviewLink attemptId={rawAttemptId} subtestId={subtest.id} name={subtest.name} />
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</Card>

				<ol className="flex flex-col gap-3 sm:hidden">
					{subtests.map((subtest) => (
						<Card key={subtest.id} variant="row" render={<li />}>
							<IndexMarker variant="dot">{subtest.number}</IndexMarker>
							<div className="flex min-w-0 flex-1 flex-col gap-1.5">
								<div className="flex flex-wrap items-center gap-1.5">
									<Typography weight="medium" className="wrap-break-word">
										{subtest.name}
									</Typography>
									<SubtestBadge status={getSubtestBadge(subtest.score)} />
								</div>
								<Typography variant="caption" tabularNums>
									Skor {formatScore(subtest.score)}
									{subtest.correctLabel && ` (${subtest.correctLabel})`} · {subtest.durationLabel}
								</Typography>
								<SubtestAccuracyBar correctCount={subtest.correctCount} questionCount={subtest.questionCount} />
							</div>
							<ReviewLink attemptId={rawAttemptId} subtestId={subtest.id} name={subtest.name} />
						</Card>
					))}
				</ol>
			</section>
		</div>
	);
}

function AttemptSelector({ attemptId }: { attemptId: number }) {
	const navigate = useNavigate();
	const { data } = useQuery(orpc.tryout.result.queryOptions({ input: { attemptId } }));
	const attempts = data?.allAttempts.filter((attempt) => attempt.status === "finished") ?? [];

	if (attempts.length < 2) return null;

	return (
		<Select
			value={attemptId.toString()}
			onValueChange={(value) => navigate({ to: "/tryout/results/$attemptId", params: { attemptId: value } })}
		>
			<SelectTrigger aria-label="Pilih percobaan" size="lg" className="max-sm:flex-auto sm:w-56">
				<SelectValue />
			</SelectTrigger>
			<SelectContent>
				{attempts.map((attempt) => (
					<SelectItem
						key={attempt.id}
						value={attempt.id.toString()}
						description={[
							attempt.completedAt && `Dikerjakan ${formatDaysAgo(attempt.completedAt)}`,
							`Skor ${formatCount(attempt.score ?? 0)}`,
						]
							.filter(Boolean)
							.join(" · ")}
					>
						{formatAttemptLabel(attempt.attemptNumber)}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}

function RankCard({ attemptId }: { attemptId: number }) {
	const { data } = useQuery(orpc.tryout.result.queryOptions({ input: { attemptId } }));

	if (!data) return null;
	if (data.isRetake) return <LockedRankCard />;
	return <OfficialRankCard attemptId={attemptId} />;
}

function LockedRankCard() {
	return (
		<Card variant="stat" tone="disabled" aria-disabled>
			<Typography weight="medium" tone="muted">
				Peringkat
			</Typography>
			<div className="flex flex-wrap items-end gap-x-2">
				<LockSimpleIcon className="size-8 text-neutral-600 sm:size-12" />
				<Typography tone="muted" weight="medium">
					Tidak dihitung untuk latihan
				</Typography>
			</div>
		</Card>
	);
}

function OfficialRankCard({ attemptId }: { attemptId: number }) {
	const { data: result } = useQuery(orpc.tryout.result.queryOptions({ input: { attemptId } }));
	const level = result?.tryout.category === "utbk" ? "utbk" : "tka";
	const { data, isPending, isLoadingError, refetch } = useRankingOverview(result?.tryout.id);
	const myRank = data?.myRank;

	if (isLoadingError) {
		return (
			<Card variant="stat" tone="accent">
				<Typography weight="medium">Peringkat</Typography>
				<InlineError onRetry={refetch} />
			</Card>
		);
	}

	return (
		<Card
			variant="stat"
			tone="accent"
			className="group"
			render={<Link to="/tryout" search={{ level, tab: "ranking", tryout: result?.tryout.id }} />}
		>
			<div className="flex items-center justify-between gap-2">
				<Typography weight="medium">Peringkat</Typography>
				<ArrowRightIcon
					aria-hidden
					className="text-muted-foreground size-4 transition-transform duration-150 ease-(--ease-out) group-hover:translate-x-0.5"
				/>
			</div>
			{isPending ? (
				<Skeleton className="h-9 w-32 sm:h-12" />
			) : (
				<div className="flex flex-wrap items-end gap-x-2">
					<span className="text-3xl font-bold text-green-200 tabular-nums sm:text-5xl">
						{myRank ? `#${formatCount(myRank.rank)}` : "-"}
					</span>
					<Typography tone="muted" weight="medium" tabularNums>
						{myRank ? `dari ${formatCount(myRank.totalParticipants)} peserta` : "Belum ada peringkat"}
					</Typography>
				</div>
			)}
		</Card>
	);
}

function SubtestBadge({ status }: { status: "strongest" | "weakest" | null }) {
	if (status === "strongest") return <Badge variant="success">Terkuat</Badge>;
	if (status === "weakest") return <Badge variant="warning">Perlu ditingkatkan</Badge>;
	return null;
}

function SubtestAccuracyBar({ correctCount, questionCount }: { correctCount: number; questionCount: number }) {
	return (
		<Progress
			value={correctCount}
			max={questionCount > 0 ? questionCount : 1}
			getValueLabel={() => (questionCount > 0 ? `${correctCount} dari ${questionCount} soal benar` : "Belum ada soal")}
		>
			<ProgressTrack>
				<ProgressIndicator />
			</ProgressTrack>
		</Progress>
	);
}

function ReviewLink({ attemptId, subtestId, name }: { attemptId: string; subtestId: number; name: string }) {
	return (
		<Button
			size="icon-sm"
			render={
				<Link
					to="/tryout/review/$attemptId/$subtestId"
					params={{ attemptId, subtestId: subtestId.toString() }}
					aria-label={`Lihat pembahasan ${name}`}
				/>
			}
		>
			<ArrowRightIcon />
		</Button>
	);
}
