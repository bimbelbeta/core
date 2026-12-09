import { ClockIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { useNow } from "@/hooks/use-now";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";

function formatRemainingCountdown(deadlineIso: string | Date | null | undefined, nowMs: number) {
	if (!deadlineIso) return "00:00";
	const deadlineMs = new Date(deadlineIso).getTime();
	const diffSeconds = Math.max(0, Math.floor((deadlineMs - nowMs) / 1000));
	const minutes = Math.floor(diffSeconds / 60);
	const seconds = diffSeconds % 60;
	return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function ActiveTryoutsSection() {
	const nowMs = useNow(1000);

	const activeTryoutsQuery = useQuery({
		...orpc.tryout.active.queryOptions(),
		retry: false,
		meta: { skipErrorToast: true },
	});

	const activeItems = activeTryoutsQuery.data ?? [];

	if (activeTryoutsQuery.isPending) {
		return (
			<section className="space-y-3">
				<Typography variant="subtitle2">Tryout yang Sedang Berjalan</Typography>
				<Skeleton className="h-24 w-full" />
			</section>
		);
	}

	if (activeItems.length === 0) return null;

	return (
		<section className="space-y-3">
			<Typography variant="subtitle2">Tryout yang Sedang Berjalan</Typography>

			<div className="space-y-3">
				{activeItems.map((item) => {
					const currentSubtestNumber =
						item.totalSubtests > 0 ? Math.min(item.totalSubtests, item.completedSubtests + 1) : 1;
					const activeDeadline = item.activeDeadline ?? item.breakDeadline;
					const remainingTime = formatRemainingCountdown(activeDeadline, nowMs);

					return (
						<Card key={item.attemptId} variant="panel" tone="secondary">
							<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
								<div className="space-y-1.5">
									<div className="flex flex-wrap items-center gap-2">
										<Typography variant="subtitle4">{item.title}</Typography>
										<Badge variant="info">{SUBJECT_CATEGORY_LABELS[item.category]}</Badge>
									</div>

									<div className="text-secondary-800 flex flex-wrap items-center gap-2 text-xs font-medium tabular-nums sm:text-sm">
										<span>
											Subtes {currentSubtestNumber} dari {item.totalSubtests}
										</span>
										<span>·</span>
										<span className="inline-flex items-center gap-1">
											<ClockIcon className="size-3.5" weight="bold" />
											Sisa waktu {remainingTime}
										</span>
									</div>
								</div>

								<Button asChild className="w-full sm:w-auto">
									<Link to="/tryout/$tryoutId" params={{ tryoutId: item.id.toString() }}>
										Lanjutkan
									</Link>
								</Button>
							</div>
						</Card>
					);
				})}
			</div>
		</section>
	);
}
