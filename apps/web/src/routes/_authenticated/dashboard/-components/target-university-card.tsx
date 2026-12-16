import { GraduationCapIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { TargetSelectionDialog } from "../../-components/target-selection-dialog";

const UTBK_SCORE_SCALE = 1000;

export function TargetUniversityCard() {
	const [isDialogOpen, setIsDialogOpen] = useState(false);

	const targetQuery = useQuery({
		...orpc.userSettings.findTarget.queryOptions(),
		retry: false,
		meta: { skipErrorToast: true },
	});
	const historyQuery = useQuery({
		...orpc.tryout.history.queryOptions(),
		retry: false,
		meta: { skipErrorToast: true },
	});
	const activeQuery = useQuery({
		...orpc.tryout.active.queryOptions(),
		retry: false,
		meta: { skipErrorToast: true },
	});

	if (targetQuery.isPending) {
		return (
			<section className="space-y-3">
				<Card variant="panel" tone="info">
					<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
						<div className="flex items-start gap-3">
							<Skeleton className="size-10 shrink-0" />
							<div className="space-y-2">
								<Skeleton className="h-3.5 w-28" />
								<Skeleton className="h-5 w-52" />
								<Skeleton className="h-4 w-40" />
							</div>
						</div>
						<Skeleton className="h-8 w-full sm:w-28" />
					</div>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<Skeleton className="h-27 w-full" />
						<Skeleton className="h-27 w-full" />
					</div>
				</Card>
			</section>
		);
	}

	const historyItems = historyQuery.data ?? [];
	const activeItems = activeQuery.data ?? [];
	const hasTarget = Boolean(targetQuery.data?.university && targetQuery.data?.studyProgram);
	const hasUtbkActivity =
		historyItems.some((item) => item.tryout.category === "utbk") ||
		activeItems.some((item) => item.category === "utbk");
	const hasTkaActivity =
		historyItems.some((item) => item.tryout.category !== "utbk") ||
		activeItems.some((item) => item.category !== "utbk");
	const isTkaOnly =
		!historyQuery.isPending && !activeQuery.isPending && hasTkaActivity && !hasUtbkActivity && !hasTarget;

	if (isTkaOnly) return null;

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
	const passingGrade = targetQuery.data?.studyProgram?.averageScore ?? null;

	return (
		<section className="space-y-3">
			<Card variant="panel" tone="info">
				<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
					<div className="flex items-start gap-3">
						<div className="bg-primary-navy-200/60 text-primary-navy-700 flex size-10 shrink-0 items-center justify-center rounded-lg">
							<GraduationCapIcon className="size-5" weight="fill" />
						</div>
						<div className="space-y-0.5">
							<Typography variant="overline" tone="accent">
								Target PTN UTBK
							</Typography>
							{targetQuery.data?.university && targetQuery.data?.studyProgram ? (
								<>
									<Typography variant="subtitle4">{targetQuery.data.studyProgram.name}</Typography>
									<Typography variant="caption" tone="muted">
										{targetQuery.data.university.name}
									</Typography>
								</>
							) : (
								<>
									<Typography variant="subtitle4">Belum mengatur target universitas</Typography>
									<Typography variant="caption" tone="muted">
										Pilih kampus dan jurusan tujuanmu untuk memantau target skor UTBK.
									</Typography>
								</>
							)}
						</div>
					</div>

					<Button variant="outline" size="sm" onClick={() => setIsDialogOpen(true)} className="w-full sm:w-auto">
						<PencilSimpleIcon weight="bold" />
						Edit Target
					</Button>
				</div>

				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<div className="border-primary-navy-200 bg-card rounded-lg border p-3.5">
						<Typography variant="caption" tone="muted">
							Passing Grade Target
						</Typography>
						<p className="text-metric text-primary-navy-700 mt-1 tabular-nums">
							{passingGrade !== null ? passingGrade : "-"}
						</p>
						<Typography variant="caption" tone="muted" className="mt-1">
							{passingGrade !== null
								? "Ambang batas rata-rata prodi pilihan"
								: "Atur target untuk melihat passing grade"}
						</Typography>
					</div>

					<div className="border-primary-navy-200 bg-card rounded-lg border p-3.5">
						<Typography variant="caption" tone="muted">
							Rata-rata Skor UTBK Kamu
						</Typography>
						<p className="text-metric text-primary mt-1 tabular-nums">
							{averageUtbkScore !== null ? averageUtbkScore : "-"}
						</p>
						<Typography variant="caption" tone="muted" tabularNums className="mt-1">
							{finishedUtbkScores.length > 0
								? `Dari ${finishedUtbkScores.length} tryout UTBK selesai`
								: "Belum ada tryout UTBK yang diselesaikan"}
						</Typography>
					</div>
				</div>
			</Card>

			<TargetSelectionDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
		</section>
	);
}
