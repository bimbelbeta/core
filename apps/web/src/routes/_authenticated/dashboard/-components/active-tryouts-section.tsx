import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { InlineError } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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

function ActiveTryoutCountdown({ deadline }: { deadline: string | Date | null | undefined }) {
	const nowMs = useNow(1000);
	return <>{formatRemainingCountdown(deadline, nowMs)}</>;
}

export function ActiveTryoutsSection() {
	const activeTryoutsQuery = useQuery(orpc.tryout.active.queryOptions());

	const activeItems = activeTryoutsQuery.data ?? [];

	if (activeTryoutsQuery.isLoadingError) {
		return <InlineError title="Tryout yang sedang berjalan gagal dimuat" onRetry={activeTryoutsQuery.refetch} />;
	}

	if (activeTryoutsQuery.isPending || activeItems.length === 0) return null;

	return (
		<section className="space-y-3">
			<Typography variant="section" tone="accent">
				Tryout yang sedang berjalan
			</Typography>

			<div className="space-y-3">
				{activeItems.map((item) => {
					const currentSubtestNumber =
						item.totalSubtests > 0 ? Math.min(item.totalSubtests, item.completedSubtests + 1) : 1;
					const activeDeadline = item.activeDeadline ?? item.breakDeadline;

					return (
						<Card key={item.attemptId} variant="panel" tone="secondary">
							<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
								<div className="min-w-0 flex-1 space-y-1.5">
									<div className="flex flex-wrap items-center gap-2">
										<Typography variant="item" weight="bold" className="break-words">
											{item.title}
										</Typography>
										<Badge variant="info" className="shrink-0">
											{SUBJECT_CATEGORY_LABELS[item.category]}
										</Badge>
									</div>

									<div className="tabular-nums">
										<Typography variant="caption" tone="muted">
											<span className="hidden sm:inline">Sedang dikerjakan: </span>
											Subtest {currentSubtestNumber} dari {item.totalSubtests} · Sisa waktu{" "}
											<ActiveTryoutCountdown deadline={activeDeadline} />
										</Typography>
									</div>
								</div>

								<Button
									className="w-full shrink-0 sm:w-auto"
									render={<Link to="/tryout/$tryoutId" params={{ tryoutId: item.id.toString() }} />}
								>
									Lanjutkan
								</Button>
							</div>
						</Card>
					);
				})}
			</div>
		</section>
	);
}
