import { ArrowRightIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatDateMedium } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { RetakeButton } from "./retake-button";

export function ResultsActivity({ level }: { level: "utbk" | "tka" }) {
	const attempts = useQuery(orpc.tryout.history.queryOptions());
	const tryoutsQuery = useQuery({
		...orpc.tryout.list.queryOptions({ input: { limit: 100, level } }),
		retry: false,
		meta: { skipErrorToast: true },
	});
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
		<section className="border-primary-200 flex flex-col gap-2.5 rounded-xl border bg-white px-3.5 py-4 sm:gap-3 sm:rounded-lg sm:px-7 sm:py-6.5">
			<Typography variant="subtitle3" as="h2">
				Hasil TryOut
			</Typography>
			{attempts.isPending ? (
				<ul className="flex flex-col gap-2.5 sm:gap-3" aria-hidden>
					{Array.from({ length: 3 }).map((_, i) => (
						<li
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							key={i.toString()}
							className="border-secondary-500 bg-secondary-100 flex flex-wrap items-center gap-x-2 gap-y-2.5 rounded-xl border p-3.5 sm:flex-nowrap sm:gap-x-4 sm:rounded-lg sm:px-5 sm:py-4"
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
								<span className="text-xs text-neutral-700">Total Skor</span>
								<div className="flex h-7 items-center sm:h-8">
									<Skeleton className="h-5 w-20 sm:h-6" />
								</div>
							</div>
							<div className="flex w-full gap-2 sm:w-auto sm:gap-4">
								<Button size="sm" className="flex-1 sm:flex-none" disabled>
									Lihat Hasil
								</Button>
								<Button size="sm" variant="outline-secondary" className="flex-1 sm:flex-none" disabled>
									Kerjakan Ulang
								</Button>
							</div>
						</li>
					))}
				</ul>
			) : officialAttempts.length === 0 ? (
				<EmptyState
					title="Kamu belum mengikuti tryout apapun"
					desc={null}
					action={
						<Button render={<Link to="/tryout" search={{ level, tab: "daftar" }} />}>
							Mulai Tryout <ArrowRightIcon />
						</Button>
					}
				/>
			) : (
				<ul className="flex flex-col gap-2.5 sm:gap-3">
					{officialAttempts.map((attempt) => (
						<li
							key={attempt.tryout.id}
							className="border-secondary-500 bg-secondary-100 flex flex-wrap items-center gap-x-2 gap-y-2.5 rounded-xl border p-3.5 sm:flex-nowrap sm:gap-x-4 sm:rounded-lg sm:px-5 sm:py-4"
						>
							<div className="flex min-w-0 flex-1 flex-col gap-0.5">
								<p className="text-neutral-1000 truncate text-sm sm:text-base">{attempt.tryout.title}</p>
								<p className="text-xs text-neutral-700">
									Dikerjakan {formatDateMedium(new Date(attempt.completedAt ?? attempt.startedAt))}
								</p>
							</div>
							<div className="flex shrink-0 flex-col items-end">
								<span className="text-xs text-neutral-700">Total Skor</span>
								<span className="text-primary-800 text-xl font-bold tabular-nums sm:text-2xl">
									{formatCount(attempt.score ?? 0)} /{formatCount(attempt.maxScore)}
								</span>
							</div>
							<div className="flex w-full gap-2 sm:w-auto sm:gap-4">
								<Button
									size="sm"
									className="flex-1 sm:flex-none"
									render={<Link to="/tryout/results/$attemptId" params={{ attemptId: attempt.id.toString() }} />}
								>
									Lihat Hasil
								</Button>
								<RetakeButton
									tryoutId={attempt.tryout.id}
									disabled={isOpenByTryoutId.get(attempt.tryout.id) === false}
									size="sm"
									className="flex-1 sm:flex-none"
								/>
							</div>
						</li>
					))}
				</ul>
			)}
		</section>
	);
}
