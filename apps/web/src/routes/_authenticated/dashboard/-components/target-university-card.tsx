import { ArrowRightIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { UniversityLogo } from "@/components/shared/university-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatCount, formatScore } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { TargetSelectionDialog } from "../../-components/target-selection-dialog";
import { getAverageScore, getOfficialScores } from "../../tryout/-utils/scores";

export function TargetUniversityCard() {
	const [isDialogOpen, setIsDialogOpen] = useState(false);

	const targetQuery = useQuery(orpc.userSettings.findTarget.queryOptions());
	const historyQuery = useQuery(orpc.tryout.history.queryOptions());
	const activeQuery = useQuery(orpc.tryout.active.queryOptions());

	const failedQuery = [targetQuery, historyQuery, activeQuery].find((query) => query.isLoadingError);
	if (failedQuery) {
		return (
			<section>
				<Typography variant="section" className="mb-4">
					Target PTN
				</Typography>
				<Card variant="panel">
					<ErrorState
						title="Target PTN gagal dimuat"
						error={failedQuery.error}
						onRetry={() => {
							for (const query of [targetQuery, historyQuery, activeQuery]) {
								if (query.isLoadingError) void query.refetch();
							}
						}}
					/>
				</Card>
			</section>
		);
	}

	const isPending = targetQuery.isPending || historyQuery.isPending || activeQuery.isPending;

	const historyItems = historyQuery.data ?? [];
	const activeItems = activeQuery.data ?? [];
	const university = targetQuery.data?.university;
	const studyProgram = targetQuery.data?.studyProgram;
	const hasTarget = Boolean(university && studyProgram);
	const hasUtbkActivity =
		historyItems.some((item) => item.tryout.category === "utbk") ||
		activeItems.some((item) => item.category === "utbk");
	const hasTkaActivity =
		historyItems.some((item) => item.tryout.category !== "utbk") ||
		activeItems.some((item) => item.category !== "utbk");
	const isTkaOnly = hasTkaActivity && !hasUtbkActivity && !hasTarget;

	if (!isPending && isTkaOnly) return null;

	const finishedUtbkScores = getOfficialScores(historyItems, "utbk");
	const averageUtbkScore = getAverageScore(finishedUtbkScores, "utbk");
	const passingGrade = studyProgram?.averageScore ?? null;
	const gap = averageUtbkScore === null || passingGrade === null ? null : averageUtbkScore - passingGrade;

	return (
		<section>
			<div className="mb-4 flex items-center justify-between gap-4">
				<Typography variant="section">Target PTN</Typography>
				<div className="flex shrink-0 items-center gap-4">
					{!isPending && averageUtbkScore !== null && <TargetProgressLink className="hidden sm:inline-flex" />}
					<Button variant="outline" size="sm" className="shrink-0" onClick={() => setIsDialogOpen(true)}>
						<PencilSimpleIcon />
						{isPending || hasTarget ? "Ubah target" : "Pilih target"}
					</Button>
				</div>
			</div>

			<Card variant="panel" className="sm:flex-row sm:items-center sm:justify-between">
				<div className="flex min-w-0 items-start gap-3 sm:items-center">
					{isPending ? (
						<Skeleton className="size-12 shrink-0" />
					) : (
						university && <UniversityLogo logo={university.logo} className="size-12" />
					)}
					<div className="min-w-0 flex-1 space-y-1">
						{isPending ? (
							<>
								<div className="flex h-5.25 items-center">
									<Skeleton className="h-4 w-56 max-w-full" />
								</div>
								<div className="flex h-4 items-center">
									<Skeleton className="h-3 w-40 max-w-full" />
								</div>
								<div className="flex h-5 items-center sm:hidden">
									<Skeleton className="h-3.5 w-36" />
								</div>
							</>
						) : (
							<>
								<Typography variant="item">
									{university && studyProgram ? studyProgram.name : "Belum ada target"}
								</Typography>
								<Typography variant="caption" tone="muted">
									{university && studyProgram
										? university.name
										: "Pilih universitas dan program studi untuk membandingkan skormu dengan passing grade."}
								</Typography>
								{averageUtbkScore !== null && <TargetProgressLink className="sm:hidden" />}
							</>
						)}
					</div>
				</div>

				{(isPending || hasTarget || averageUtbkScore !== null) && (
					<dl className="grid shrink-0 auto-cols-fr grid-flow-col gap-4 border-t pt-4 sm:flex sm:gap-10 sm:border-t-0 sm:pt-0 sm:text-right">
						<div className="space-y-2">
							<Typography as="dt" variant="caption" tone="muted">
								Rata-rata
							</Typography>
							<dd className="text-metric tabular-nums">
								{isPending ? (
									<Skeleton className="h-5.5 w-12 sm:ml-auto" />
								) : averageUtbkScore !== null ? (
									formatCount(averageUtbkScore)
								) : (
									"-"
								)}
							</dd>
						</div>
						{(isPending || hasTarget) && (
							<div className="space-y-2">
								<Typography as="dt" variant="caption" tone="muted">
									Passing grade
								</Typography>
								<dd className="text-metric tabular-nums">
									{isPending ? (
										<Skeleton className="h-5.5 w-12 sm:ml-auto" />
									) : passingGrade !== null ? (
										formatScore(passingGrade)
									) : (
										"-"
									)}
								</dd>
							</div>
						)}
						{(isPending || gap !== null) && (
							<div className="space-y-2">
								{isPending ? (
									<>
										<dt className="flex h-4 items-center sm:justify-end">
											<Skeleton className="h-3 w-12" />
										</dt>
										<dd className="text-metric tabular-nums">
											<Skeleton className="h-5.5 w-12 sm:ml-auto" />
										</dd>
									</>
								) : (
									gap !== null && (
										<>
											<Typography as="dt" variant="caption" tone="muted">
												{gap < 0 ? "Kurang" : "Lebih"}
											</Typography>
											<dd className="text-metric tabular-nums">{formatScore(Math.abs(gap))}</dd>
										</>
									)
								)}
							</div>
						)}
					</dl>
				)}
			</Card>

			<TargetSelectionDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
		</section>
	);
}

function TargetProgressLink({ className }: { className: string }) {
	return (
		<Button
			variant="link"
			size="none"
			className={className}
			render={<Link to="/tryout" search={{ level: "utbk", tab: "hasil" }} />}
		>
			Lihat perkembangan
			<ArrowRightIcon />
		</Button>
	);
}
