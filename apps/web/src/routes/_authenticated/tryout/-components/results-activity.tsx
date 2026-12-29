import type { TryoutLevel } from "@bimbelbeta/contract/common/enums";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatDateMedium } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { RetakeButton } from "./retake-button";

export function ResultsActivity({ level }: { level: TryoutLevel }) {
	const attempts = useQuery(orpc.tryout.history.queryOptions());
	const tryoutsQuery = useQuery(orpc.tryout.list.queryOptions({ input: { limit: 100, level } }));
	const isOpenByTryoutId = new Map((tryoutsQuery.data?.items ?? []).map((item) => [item.id, item.isOpen]));
	const levelAttempts = (attempts.data ?? []).filter(
		(attempt) => (attempt.tryout.category === "utbk") === (level === "utbk"),
	);
	const officialByTryout = new Map<number, (typeof levelAttempts)[number]>();
	for (const attempt of levelAttempts) {
		const existing = officialByTryout.get(attempt.tryout.id);
		if (!existing || attempt.attemptNumber === 1 || attempt.attemptNumber < existing.attemptNumber) {
			officialByTryout.set(attempt.tryout.id, attempt);
		}
	}
	const officialAttempts = [...officialByTryout.values()];

	return (
		<Card variant="panel">
			<Typography variant="card" as="h2">
				Riwayat tryout
			</Typography>
			{attempts.isPending ? (
				<ul className="flex flex-col gap-2.5 sm:gap-3" aria-hidden>
					{Array.from({ length: 3 }).map((_, i) => (
						<Card
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							key={i.toString()}
							variant="row"
							className="flex-wrap sm:flex-nowrap"
							render={<li />}
						>
							<div className="flex min-w-0 flex-1 flex-col gap-0.5">
								<div className="flex h-5 items-center sm:h-6">
									<Skeleton className="h-4 w-48 max-w-full" />
								</div>
								<div className="flex h-4 items-center">
									<Skeleton className="h-3 w-32" />
								</div>
							</div>
							<div className="flex shrink-0 flex-col items-end">
								<span className="text-xs text-neutral-700">Total skor</span>
								<div className="flex h-5.5 items-center">
									<Skeleton className="h-5 w-20" />
								</div>
							</div>
							<div className="flex w-full gap-2 sm:w-auto">
								<Button size="sm" variant="outline-secondary" className="flex-1 sm:flex-none" disabled>
									Lihat hasil
								</Button>
								<Button size="sm" variant="outline-secondary" className="flex-1 sm:flex-none" disabled>
									Kerjakan ulang
								</Button>
							</div>
						</Card>
					))}
				</ul>
			) : attempts.isLoadingError ? (
				<ErrorState title="Hasil tryout gagal dimuat" error={attempts.error} onRetry={attempts.refetch} />
			) : officialAttempts.length === 0 ? (
				<EmptyState
					title="Kamu belum mengikuti tryout apapun"
					desc={null}
					action={
						<Button render={<Link to="/tryout" search={{ level, tab: "daftar" }} />}>
							Mulai tryout <ArrowRightIcon />
						</Button>
					}
				/>
			) : (
				<ul className="flex flex-col gap-2.5 sm:gap-3">
					{officialAttempts.map((attempt) => (
						<Card key={attempt.tryout.id} variant="row" className="flex-wrap sm:flex-nowrap" render={<li />}>
							<div className="flex min-w-0 flex-1 flex-col gap-0.5">
								<p className="text-neutral-1000 line-clamp-2 text-sm wrap-anywhere sm:text-base">
									{attempt.tryout.title}
								</p>
								<p className="text-xs text-neutral-700">
									Dikerjakan {formatDateMedium(new Date(attempt.completedAt ?? attempt.startedAt))}
								</p>
							</div>
							<div className="flex shrink-0 flex-col items-end">
								<span className="text-xs text-neutral-700">Total skor</span>
								<span className="text-neutral-1000 text-metric whitespace-nowrap tabular-nums">
									{formatCount(attempt.score ?? 0)} / {formatCount(attempt.maxScore)}
								</span>
							</div>
							<div className="flex w-full gap-2 sm:w-auto">
								<Button
									size="sm"
									variant="outline-secondary"
									className="flex-1 sm:flex-none"
									render={<Link to="/tryout/results/$attemptId" params={{ attemptId: attempt.id.toString() }} />}
								>
									Lihat hasil
								</Button>
								<RetakeButton
									tryoutId={attempt.tryout.id}
									disabled={!isOpenByTryoutId.get(attempt.tryout.id)}
									size="sm"
									className="flex-1 sm:flex-none"
								/>
							</div>
						</Card>
					))}
				</ul>
			)}
		</Card>
	);
}
