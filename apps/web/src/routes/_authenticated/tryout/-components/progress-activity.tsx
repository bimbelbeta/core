import { PencilSimpleIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatCount, formatScore } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";
import { getAverageScore, getOfficialScores } from "../-utils/scores";
import type { TryoutLevel } from "../-utils/scores";
import { TargetSelectionDialog } from "../../-components/target-selection-dialog";
import { ScoreTrendChart } from "./score-trend-chart";
import { WeakestSubtests } from "./weakest-subtests";

export function ProgressActivity({ level }: { level: TryoutLevel }) {
	const history = useQuery(orpc.tryout.history.queryOptions());
	const scores = getOfficialScores(history.data ?? [], level);

	if (history.isLoadingError || (!history.isPending && scores.length === 0)) return null;

	return (
		<>
			<Card variant="panel">
				<Typography variant="card" as="h2">
					Perkembangan skor
				</Typography>
				<dl className="grid grid-cols-2 gap-3 max-sm:*:last:col-span-2 sm:grid-cols-3">
					<LatestScore level={level} />
					<AverageScore level={level} />
					{level === "utbk" ? <TargetScore /> : <HighestScore level={level} />}
				</dl>
				{(history.isPending || scores.length > 1) && <ScoreTrendChart level={level} />}
			</Card>
			<WeakestSubtests level={level} />
			<WrongQuestionsLink level={level} />
		</>
	);
}

function WrongQuestionsLink({ level }: { level: TryoutLevel }) {
	const wrongQuestions = useQuery(orpc.tryout.wrongQuestions.queryOptions({ input: { level, limit: 1 } }));
	const wrongCount = wrongQuestions.data?.subtests.reduce((sum, subtest) => sum + subtest.wrongCount, 0);

	if (wrongCount === 0) return null;

	return (
		<Card variant="panel" className="sm:flex-row sm:items-center sm:justify-between">
			<div className="flex min-w-0 flex-col gap-1">
				<Typography variant="card" as="h2">
					Soal salah
				</Typography>
				{wrongQuestions.isPending ? (
					<Skeleton className="h-4 w-44" />
				) : (
					<Typography variant="caption" tabularNums>
						{wrongCount === undefined
							? "Jumlah soal gagal dimuat"
							: `${formatCount(wrongCount)} soal untuk dipelajari lagi`}
					</Typography>
				)}
			</div>
			<Button className="shrink-0" render={<Link to="/tryout/soal-salah" search={{ level }} />}>
				Pelajari soal salah
			</Button>
		</Card>
	);
}

function ScoreStat({
	label,
	value,
	caption,
	isPending,
	action,
}: {
	label: string;
	value: string;
	caption: string;
	isPending: boolean;
	action?: ReactNode;
}) {
	return (
		<Card variant="inset" className="relative">
			<Typography variant="caption" as="dt" className={cn("wrap-break-word", action !== undefined && "mr-8")}>
				{label}
			</Typography>
			<dd className="mt-1 flex flex-col gap-1">
				{isPending ? (
					<>
						<Skeleton className="h-5.5 w-16" />
						<Skeleton className="h-4 w-40 max-w-full" />
					</>
				) : (
					<>
						<span className="text-metric text-neutral-1000 tabular-nums">{value}</span>
						<Typography variant="caption" as="span" tabularNums>
							{caption}
						</Typography>
					</>
				)}
			</dd>
			{action}
		</Card>
	);
}

function LatestScore({ level }: { level: TryoutLevel }) {
	const history = useQuery(orpc.tryout.history.queryOptions());
	const scores = getOfficialScores(history.data ?? [], level);
	const latest = scores.at(-1);
	const previous = scores.at(-2);
	const difference = latest && previous ? latest.score - previous.score : null;

	return (
		<ScoreStat
			label="Skor terakhir"
			value={latest ? formatScore(latest.score) : "-"}
			caption={
				difference === null
					? "Tryout pertamamu"
					: difference === 0
						? "Sama dengan tryout sebelumnya"
						: `${difference > 0 ? "Naik" : "Turun"} ${formatScore(Math.abs(difference))} poin dari tryout sebelumnya`
			}
			isPending={history.isPending}
		/>
	);
}

function AverageScore({ level }: { level: TryoutLevel }) {
	const history = useQuery(orpc.tryout.history.queryOptions());
	const scores = getOfficialScores(history.data ?? [], level);

	return (
		<ScoreStat
			label="Rata-rata"
			value={formatScore(getAverageScore(scores, level) ?? 0)}
			caption={`Dari ${formatCount(scores.length)} tryout`}
			isPending={history.isPending}
		/>
	);
}

function HighestScore({ level }: { level: TryoutLevel }) {
	const history = useQuery(orpc.tryout.history.queryOptions());
	const [highest] = getOfficialScores(history.data ?? [], level).sort((left, right) => right.score - left.score);

	return (
		<ScoreStat
			label="Skor tertinggi"
			value={highest ? formatScore(highest.score) : "-"}
			caption={highest?.title ?? ""}
			isPending={history.isPending}
		/>
	);
}

function TargetScore() {
	const [isDialogOpen, setIsDialogOpen] = useState(false);
	const history = useQuery(orpc.tryout.history.queryOptions());
	const target = useQuery(orpc.userSettings.findTarget.queryOptions());
	const average = getAverageScore(getOfficialScores(history.data ?? [], "utbk"), "utbk") ?? 0;
	const studyProgram = target.data?.studyProgram;
	const targetScore = studyProgram?.averageScore ?? null;
	const gap = targetScore === null ? null : targetScore - average;

	return (
		<>
			<ScoreStat
				label={studyProgram ? `Target ${studyProgram.name}` : "Target program studi"}
				value={targetScore === null ? "-" : formatScore(targetScore)}
				caption={
					target.isLoadingError
						? "Target gagal dimuat"
						: gap === null
							? "Belum ada target"
							: gap > 0
								? `Rata-ratamu kurang ${formatScore(gap)} poin`
								: "Rata-ratamu sudah mencapai target"
				}
				isPending={history.isPending || target.isPending}
				action={
					<Button
						variant="ghost-muted"
						size="icon-xs"
						aria-label="Ubah target"
						className="absolute top-2 right-2 pointer-coarse:after:absolute pointer-coarse:after:-inset-2"
						onClick={() => setIsDialogOpen(true)}
					>
						<PencilSimpleIcon />
					</Button>
				}
			/>
			<TargetSelectionDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
		</>
	);
}
