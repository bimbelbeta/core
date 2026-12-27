import {
	ArrowCounterClockwiseIcon,
	ArrowLeftIcon,
	ArrowRightIcon,
	InfoIcon,
	LockSimpleIcon,
} from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ErrorState, InlineError } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatDaysAgo } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { RetakeButton } from "./-components/retake-button";
import { useRankingOverview } from "./-hooks/use-ranking-overview";

export const Route = createFileRoute("/_authenticated/tryout/results/$attemptId")({
	component: RouteComponent,
});

function RouteComponent() {
	const { attemptId: rawAttemptId } = Route.useParams();
	const attemptId = parseRouteParamToNumber(rawAttemptId);
	const { data, isPending, error, refetch } = useQuery(orpc.tryout.result.queryOptions({ input: { attemptId } }));

	if (isPending) {
		return (
			<div className="flex flex-col gap-6 sm:gap-9" aria-busy>
				<Button variant="outline-secondary" className="self-start" render={<Link to="/tryout" />}>
					<ArrowLeftIcon className="size-5" weight="bold" />
					Kembali
				</Button>

				<section className="flex flex-col gap-4">
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="flex h-7.5 items-center">
							<Skeleton className="h-6 w-64 max-w-full" />
						</div>
						<Button variant="outline-secondary" disabled className="max-sm:flex-1">
							<ArrowCounterClockwiseIcon className="size-4" weight="bold" />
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
					<div className="flex flex-col gap-1.5">
						<div className="flex h-7 items-center">
							<Skeleton className="h-5 w-56" />
						</div>
						<div className="flex h-6 items-center">
							<Skeleton className="h-4 w-80 max-w-full" />
						</div>
					</div>
					<ol className="flex flex-col gap-3">
						{Array.from({ length: 4 }).map((_, i) => (
							<Card
								// eslint-disable-next-line react/no-array-index-key -- skeleton items
								key={i.toString()}
								variant="row"
								render={<li />}
							>
								<span className="bg-primary-100 text-primary-800 flex size-7 shrink-0 items-center justify-center rounded-full text-xs tabular-nums">
									{i + 1}
								</span>
								<div className="flex min-w-0 flex-1 flex-col gap-1">
									<div className="flex h-6 items-center">
										<Skeleton className="h-4 w-48 max-w-full" />
									</div>
									<div className="flex h-4 items-center">
										<Skeleton className="h-3 w-36" />
									</div>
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
	const subtestAttempts = new Map(data.subtestAttempts.map((attempt) => [attempt.subtestId, attempt]));
	const subtests = data.tryout.subtests.map((subtest, index) => {
		const attempt = subtestAttempts.get(subtest.id);
		return {
			...subtest,
			number: index + 1,
			score: attempt?.score ?? 0,
			correctLabel: isTka
				? `${formatCount(attempt?.correctCount ?? 0)} / ${formatCount(attempt?.questionCount ?? 0)} benar`
				: null,
			durationLabel: `${formatCount(subtest.duration)} menit`,
		};
	});

	return (
		<div className="flex flex-col gap-6 sm:gap-9">
			<Button
				variant="outline-secondary"
				className="self-start"
				render={<Link to="/tryout" search={{ level: isTka ? "tka" : "utbk", tab: "hasil" }} />}
			>
				<ArrowLeftIcon className="size-5" weight="bold" />
				Kembali
			</Button>

			<section className="flex flex-col gap-4">
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<Typography variant="subtitle1" as="h1" weight="bold">
						{data.tryout.title}
					</Typography>
					<div className="flex flex-wrap items-center gap-2 sm:gap-3">
						<AttemptSelector attemptId={attemptId} />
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

			<section className="flex flex-col gap-4 sm:gap-6">
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex flex-col gap-1.5">
						<Typography variant="subtitle2" as="h2" weight="bold">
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
								<th className="w-24 py-3 pl-4 font-semibold">No</th>
								<th className="px-4 py-3 font-normal">Nama {unit}</th>
								<th className="w-56 px-4 py-3 font-normal">Skor</th>
								<th className="w-44 px-4 py-3 font-normal">Durasi</th>
								<th className="w-20 py-3 pr-8">
									<span className="sr-only">Pembahasan</span>
								</th>
							</tr>
						</thead>
						<tbody className="text-base">
							{subtests.map((subtest) => (
								<tr key={subtest.id} className="border-b border-neutral-200 last:border-b-0">
									<td className="py-3 pl-4 tabular-nums">{subtest.number}</td>
									<td className="px-4 py-3">{subtest.name}</td>
									<td className="px-4 py-3">
										<span className="tabular-nums">{formatCount(subtest.score)}</span>
										{subtest.correctLabel && (
											<Typography variant="caption" tabularNums>
												{subtest.correctLabel}
											</Typography>
										)}
									</td>
									<td className="px-4 py-3 tabular-nums">{subtest.durationLabel}</td>
									<td className="py-3 pr-8 text-right">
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
							<span className="bg-primary-100 text-primary-800 flex size-7 shrink-0 items-center justify-center rounded-full text-xs tabular-nums">
								{subtest.number}
							</span>
							<div className="flex min-w-0 flex-1 flex-col gap-1">
								<Typography weight="medium">{subtest.name}</Typography>
								<Typography variant="caption" tabularNums>
									Skor {formatCount(subtest.score)}
									{subtest.correctLabel && ` (${subtest.correctLabel})`} · {subtest.durationLabel}
								</Typography>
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
			<SelectTrigger aria-label="Pilih percobaan" className="h-10 max-sm:flex-auto sm:w-56">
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
						{`Percobaan ${attempt.attemptNumber} (${attempt.attemptNumber === 1 ? "Resmi" : "Latihan"})`}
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
				<LockSimpleIcon className="size-8 text-neutral-600 sm:size-12" weight="bold" />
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

function ReviewLink({ attemptId, subtestId, name }: { attemptId: string; subtestId: number; name: string }) {
	return (
		<Button
			size="icon"
			render={
				<Link
					to="/tryout/review/$attemptId/$subtestId"
					params={{ attemptId, subtestId: subtestId.toString() }}
					aria-label={`Lihat pembahasan ${name}`}
				/>
			}
		>
			<ArrowRightIcon className="size-5" weight="bold" />
		</Button>
	);
}
