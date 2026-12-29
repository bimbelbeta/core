import { ArrowRightIcon, TrendDownIcon, TrendUpIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { InlineError } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IndexMarker } from "@/components/ui/index-marker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatDaysAgo } from "@/lib/format-date";
import { formatCount, formatScore } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";

export function formatAttemptLabel(attemptNumber: number) {
	return `Percobaan ${attemptNumber} (${attemptNumber === 1 ? "Resmi" : "Latihan"})`;
}

export function getDefaultCompareAttemptId(
	finishedAttempts: { id: number; attemptNumber: number }[],
	currentAttemptId: number,
	isRetake: boolean,
) {
	const others = finishedAttempts.filter((attempt) => attempt.id !== currentAttemptId);
	if (others.length === 0) return null;
	if (isRetake) {
		const official = others.find((attempt) => attempt.attemptNumber === 1);
		return official?.id ?? others[0]?.id ?? null;
	}
	const sorted = [...others].sort((left, right) => right.attemptNumber - left.attemptNumber);
	return sorted[0]?.id ?? null;
}

function roundDelta(value: number) {
	return Math.round(value * 100) / 100;
}

function formatScoreDelta(delta: number) {
	const rounded = roundDelta(delta);
	if (rounded > 0) return `+${formatScore(rounded)} poin`;
	if (rounded < 0) return `${formatScore(rounded)} poin`;
	return "0 poin";
}

function ScoreDeltaBadge({ delta }: { delta: number }) {
	const rounded = roundDelta(delta);
	if (rounded > 0) {
		return (
			<Badge variant="success">
				<TrendUpIcon aria-hidden />
				{formatScoreDelta(rounded)}
			</Badge>
		);
	}
	if (rounded < 0) {
		return (
			<Badge variant="danger">
				<TrendDownIcon aria-hidden />
				{formatScoreDelta(rounded)}
			</Badge>
		);
	}
	return <Badge variant="secondary">{formatScoreDelta(rounded)}</Badge>;
}

interface AttemptComparisonPanelProps {
	attemptId: number;
	compareAttemptId: number;
	onSelectCompareAttemptId: (attemptId: number) => void;
}

export function AttemptComparisonPanel({
	attemptId,
	compareAttemptId,
	onSelectCompareAttemptId,
}: AttemptComparisonPanelProps) {
	const currentQuery = useQuery(orpc.tryout.result.queryOptions({ input: { attemptId } }));
	const compareQuery = useQuery(orpc.tryout.result.queryOptions({ input: { attemptId: compareAttemptId } }));

	const currentData = currentQuery.data;
	const compareData = compareQuery.data;
	const compareOptions =
		currentData?.allAttempts.filter((attempt) => attempt.status === "finished" && attempt.id !== attemptId) ?? [];
	const skeletonRows = currentData?.tryout.subtests.length || 4;

	const headerControl =
		compareOptions.length >= 2 ? (
			<Select
				value={compareAttemptId.toString()}
				onValueChange={(value) => {
					const parsed = Number.parseInt(value, 10);
					if (Number.isFinite(parsed)) onSelectCompareAttemptId(parsed);
				}}
			>
				<SelectTrigger aria-label="Pilih pembanding" size="default" className="w-full sm:w-56">
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					{compareOptions.map((attempt) => (
						<SelectItem
							key={attempt.id}
							value={attempt.id.toString()}
							description={[
								attempt.completedAt && `Dikerjakan ${formatDaysAgo(attempt.completedAt)}`,
								`Skor ${formatScore(attempt.score ?? 0)}`,
							]
								.filter(Boolean)
								.join(" · ")}
						>
							{formatAttemptLabel(attempt.attemptNumber)}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		) : compareOptions[0] ? (
			<Typography variant="caption" weight="medium" tabularNums>
				Dibandingkan dengan {formatAttemptLabel(compareOptions[0].attemptNumber)}
			</Typography>
		) : null;

	if (currentQuery.isPending || compareQuery.isPending) {
		return (
			<Card variant="panel" aria-busy>
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex flex-col gap-1">
						<Typography variant="card" as="h2" weight="bold">
							Perbandingan percobaan
						</Typography>
						<div className="flex h-4 items-center">
							<Skeleton className="h-3 w-56 max-w-full" />
						</div>
					</div>
					{headerControl ?? <Skeleton className="h-9 w-full sm:w-56" />}
				</div>

				<Card variant="inset" tone="muted">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="flex flex-col gap-1">
							<Typography variant="caption" weight="medium">
								Perubahan skor total
							</Typography>
							<div className="flex h-7 items-center">
								<Skeleton className="h-5 w-36" />
							</div>
						</div>
						<Skeleton className="h-5 w-24" />
					</div>
				</Card>

				<Card variant="flush" className="max-sm:hidden">
					<div className="bg-primary-100 h-11" />
					{Array.from({ length: skeletonRows }).map((_, i) => (
						<div
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							key={i.toString()}
							className="flex items-center gap-4 border-b px-5 py-3 last:border-b-0"
						>
							<div className="w-12">
								<Skeleton className="h-4 w-5" />
							</div>
							<div className="flex-1">
								<Skeleton className="h-4 w-48 max-w-full" />
							</div>
							<div className="w-28">
								<Skeleton className="h-4 w-16" />
							</div>
							<div className="w-28">
								<Skeleton className="h-4 w-16" />
							</div>
							<div className="w-28">
								<Skeleton className="h-5 w-20" />
							</div>
							<Skeleton className="size-9 shrink-0" />
						</div>
					))}
				</Card>

				<ol className="flex flex-col gap-2.5 sm:hidden">
					{Array.from({ length: skeletonRows }).map((_, i) => (
						<Card
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							key={i.toString()}
							variant="row"
							render={<li />}
						>
							<IndexMarker variant="dot">{i + 1}</IndexMarker>
							<div className="flex min-w-0 flex-1 flex-col gap-1.5">
								<div className="flex items-center justify-between gap-2">
									<Skeleton className="h-4 w-36 max-w-full" />
									<Skeleton className="h-5 w-16 shrink-0" />
								</div>
								<Skeleton className="h-3 w-44 max-w-full" />
							</div>
							<Skeleton className="size-9 shrink-0" />
						</Card>
					))}
				</ol>
			</Card>
		);
	}

	if (currentQuery.isLoadingError || compareQuery.isLoadingError || !currentData || !compareData) {
		const handleRetry = () => {
			if (currentQuery.isLoadingError || !currentData) void currentQuery.refetch();
			if (compareQuery.isLoadingError || !compareData) void compareQuery.refetch();
		};
		return (
			<Card variant="panel">
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<Typography variant="card" as="h2" weight="bold">
						Perbandingan percobaan
					</Typography>
					{headerControl}
				</div>
				<InlineError title="Perbandingan percobaan gagal dimuat" onRetry={handleRetry} />
			</Card>
		);
	}

	const isTka = currentData.tryout.category !== "utbk";
	const unit = isTka ? "mapel" : "subtest";
	const currentTotal = currentData.score ?? 0;
	const compareTotal = compareData.score ?? 0;
	const totalDelta = currentTotal - compareTotal;
	const currentSubtestById = new Map(currentData.subtestAttempts.map((item) => [item.subtestId, item]));
	const compareSubtestById = new Map(compareData.subtestAttempts.map((item) => [item.subtestId, item]));

	const rows = currentData.tryout.subtests.map((subtest, index) => {
		const currentAttempt = currentSubtestById.get(subtest.id);
		const compareAttempt = compareSubtestById.get(subtest.id);
		const currentScore = currentAttempt?.score ?? 0;
		const compareScore = compareAttempt?.score ?? 0;
		return {
			id: subtest.id,
			number: index + 1,
			name: subtest.name,
			currentScore,
			compareScore,
			delta: currentScore - compareScore,
			currentCorrectLabel:
				(currentAttempt?.questionCount ?? 0) > 0
					? `${formatCount(currentAttempt?.correctCount ?? 0)}/${formatCount(currentAttempt?.questionCount ?? 0)} benar`
					: null,
			compareCorrectLabel:
				(compareAttempt?.questionCount ?? 0) > 0
					? `${formatCount(compareAttempt?.correctCount ?? 0)}/${formatCount(compareAttempt?.questionCount ?? 0)} benar`
					: null,
		};
	});

	return (
		<Card variant="panel">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex flex-col gap-0.5">
					<Typography variant="card" as="h2" weight="bold">
						Perbandingan percobaan
					</Typography>
					<Typography variant="caption" tabularNums>
						{formatAttemptLabel(currentData.attemptNumber)} dibandingkan dengan{" "}
						{formatAttemptLabel(compareData.attemptNumber)}
					</Typography>
				</div>
				{headerControl}
			</div>

			<Card variant="inset" tone="muted">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div className="flex flex-col gap-0.5">
						<Typography variant="caption" weight="medium">
							Perubahan skor total
						</Typography>
						<div className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
							<Typography tone="muted" weight="medium" tabularNums>
								{formatScore(compareTotal)}
							</Typography>
							<ArrowRightIcon aria-hidden className="text-muted-foreground size-3.5 shrink-0 self-center" />
							<span className="text-primary-800 text-lg font-bold tabular-nums">{formatScore(currentTotal)}</span>
							<Typography variant="caption" tabularNums>
								/ {formatScore(currentData.maxScore)}
							</Typography>
						</div>
					</div>
					<ScoreDeltaBadge delta={totalDelta} />
				</div>
			</Card>

			<Card variant="flush" className="max-sm:hidden">
				<table className="w-full text-left">
					<thead className="bg-primary-100 text-primary-600 text-sm">
						<tr>
							<th className="w-16 py-2.5 pr-3 pl-5 font-semibold">No</th>
							<th className="px-3 py-2.5 font-normal">Nama {unit}</th>
							<th className="w-32 px-3 py-2.5 font-normal tabular-nums">Percobaan {compareData.attemptNumber}</th>
							<th className="w-32 px-3 py-2.5 font-normal tabular-nums">Percobaan {currentData.attemptNumber}</th>
							<th className="w-32 px-3 py-2.5 font-normal">Selisih</th>
							<th className="w-16 py-2.5 pr-5">
								<span className="sr-only">Pembahasan</span>
							</th>
						</tr>
					</thead>
					<tbody className="text-sm">
						{rows.map((row) => (
							<tr key={row.id} className="border-b last:border-b-0">
								<td className="py-3 pr-3 pl-5 tabular-nums">{row.number}</td>
								<td className="px-3 py-3 font-medium wrap-break-word">{row.name}</td>
								<td className="px-3 py-3">
									<span className="text-muted-foreground tabular-nums">{formatScore(row.compareScore)}</span>
									{row.compareCorrectLabel && (
										<Typography variant="caption" tabularNums>
											{row.compareCorrectLabel}
										</Typography>
									)}
								</td>
								<td className="px-3 py-3">
									<span className="font-medium tabular-nums">{formatScore(row.currentScore)}</span>
									{row.currentCorrectLabel && (
										<Typography variant="caption" tabularNums>
											{row.currentCorrectLabel}
										</Typography>
									)}
								</td>
								<td className="px-3 py-3">
									<ScoreDeltaBadge delta={row.delta} />
								</td>
								<td className="py-3 pr-5 text-right">
									<Button
										size="icon-sm"
										variant="outline-secondary"
										render={
											<Link
												to="/tryout/review/$attemptId/$subtestId"
												params={{ attemptId: attemptId.toString(), subtestId: row.id.toString() }}
												aria-label={`Lihat pembahasan ${row.name}`}
											/>
										}
									>
										<ArrowRightIcon />
									</Button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</Card>

			<ol className="flex flex-col gap-2.5 sm:hidden">
				{rows.map((row) => (
					<Card key={row.id} variant="row" render={<li />}>
						<IndexMarker variant="dot">{row.number}</IndexMarker>
						<div className="flex min-w-0 flex-1 flex-col gap-1">
							<div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
								<Typography weight="medium" className="min-w-0 wrap-break-word">
									{row.name}
								</Typography>
								<ScoreDeltaBadge delta={row.delta} />
							</div>
							<Typography variant="caption" tabularNums>
								P{compareData.attemptNumber}: {formatScore(row.compareScore)}
								{row.compareCorrectLabel && ` (${row.compareCorrectLabel})`} → P{currentData.attemptNumber}:{" "}
								{formatScore(row.currentScore)}
								{row.currentCorrectLabel && ` (${row.currentCorrectLabel})`}
							</Typography>
						</div>
						<Button
							size="icon-sm"
							variant="outline-secondary"
							render={
								<Link
									to="/tryout/review/$attemptId/$subtestId"
									params={{ attemptId: attemptId.toString(), subtestId: row.id.toString() }}
									aria-label={`Lihat pembahasan ${row.name}`}
								/>
							}
						>
							<ArrowRightIcon />
						</Button>
					</Card>
				))}
			</ol>
		</Card>
	);
}
