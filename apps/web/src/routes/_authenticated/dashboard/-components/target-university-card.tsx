import { PencilSimpleIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatCount, formatScore } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { TargetSelectionDialog } from "../../-components/target-selection-dialog";

const UTBK_SCORE_SCALE = 1000;

export function TargetUniversityCard() {
	const [isDialogOpen, setIsDialogOpen] = useState(false);

	const targetQuery = useQuery(orpc.userSettings.findTarget.queryOptions());
	const historyQuery = useQuery(orpc.tryout.history.queryOptions());
	const activeQuery = useQuery(orpc.tryout.active.queryOptions());

	const failedQuery = [targetQuery, historyQuery, activeQuery].find((query) => query.isLoadingError);
	if (failedQuery) {
		return (
			<section>
				<Typography variant="subtitle2" className="mb-4">
					Target PTN
				</Typography>
				<Card variant="section">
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

	const finishedUtbkScores = historyItems
		.filter(
			(item) =>
				item.tryout.category === "utbk" &&
				item.status === "finished" &&
				item.attemptNumber === 1 &&
				item.score !== null &&
				item.maxScore > 0,
		)
		.map((item) => Math.round(((item.score ?? 0) / item.maxScore) * UTBK_SCORE_SCALE));
	const averageUtbkScore =
		finishedUtbkScores.length > 0
			? Math.round(finishedUtbkScores.reduce((sum, score) => sum + score, 0) / finishedUtbkScores.length)
			: null;
	const passingGrade = studyProgram?.averageScore ?? null;

	return (
		<section>
			<div className="mb-4 flex items-center justify-between gap-4">
				<Typography variant="subtitle2">Target PTN</Typography>
				<Button variant="outline" size="sm" onClick={() => setIsDialogOpen(true)}>
					<PencilSimpleIcon />
					{isPending || hasTarget ? "Ubah target" : "Pilih target"}
				</Button>
			</div>

			<Card variant="section" className="sm:flex-row sm:items-center sm:justify-between">
				<div className="min-w-0 space-y-1">
					{isPending ? (
						<>
							<Skeleton className="h-6 w-56 max-w-full" />
							<Skeleton className="h-4 w-40 max-w-full" />
						</>
					) : (
						<>
							<Typography variant="subtitle4">
								{university && studyProgram ? studyProgram.name : "Belum ada target"}
							</Typography>
							<Typography variant="caption" tone="muted">
								{university && studyProgram
									? university.name
									: "Pilih universitas dan program studi untuk membandingkan skormu dengan passing grade."}
							</Typography>
						</>
					)}
				</div>

				{(isPending || hasTarget || averageUtbkScore !== null) && (
					<dl className="grid shrink-0 grid-cols-2 gap-6 border-t pt-4 sm:flex sm:gap-10 sm:border-t-0 sm:pt-0 sm:text-right">
						<div className="space-y-2">
							<Typography as="dt" variant="caption" tone="muted">
								{finishedUtbkScores.length > 0 ? `Rata-rata ${finishedUtbkScores.length} tryout` : "Rata-rata tryout"}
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
					</dl>
				)}
			</Card>

			<TargetSelectionDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
		</section>
	);
}
