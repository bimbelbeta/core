import { PlayCircleIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import type { TryoutLevel } from "../-utils/scores";

export function WeakestSubtests({ level }: { level: TryoutLevel }) {
	const weakest = useQuery(orpc.tryout.weakestSubtests.queryOptions({ input: { level } }));

	const unit = level === "tka" ? "mapel" : "subtest";
	const hasClass = weakest.data?.subtests.some((subtest) => subtest.subjectId !== null);
	const heading = level === "tka" ? "Mapel terlemah" : "Subtest terlemah";

	return (
		<Card variant="panel">
			<div className="flex flex-wrap items-baseline justify-between gap-x-4">
				<Typography variant="card" as="h2">
					{heading}
				</Typography>
				{weakest.data && weakest.data.tryoutCount > 0 && (
					<Typography variant="caption" tabularNums>
						Dari {formatCount(weakest.data.tryoutCount)} tryout terakhir
					</Typography>
				)}
			</div>
			{weakest.isPending ? (
				<ul className="flex flex-col gap-2.5 sm:gap-3" aria-hidden>
					{Array.from({ length: 3 }).map((_, i) => (
						<Card
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							key={i.toString()}
							variant="row"
							className="flex-wrap sm:flex-nowrap"
							render={<li />}
						>
							<div className="flex w-full min-w-0 flex-col gap-1.5 sm:mr-3 sm:flex-1">
								<div className="flex h-4 items-center">
									<Skeleton className="h-3 w-48 max-w-full" />
								</div>
								<Skeleton className="h-2 w-full" />
							</div>
							<div className="flex w-full shrink-0 sm:w-64 sm:justify-end">
								<Button size="sm" variant="outline-secondary" className="flex-1 sm:flex-none" disabled>
									Buka kelas
								</Button>
							</div>
						</Card>
					))}
				</ul>
			) : weakest.isLoadingError ? (
				<ErrorState title={`${heading} gagal dimuat`} error={weakest.error} onRetry={weakest.refetch} />
			) : weakest.data?.subtests.length === 0 ? (
				<EmptyState title={`Tidak ada ${unit} yang perlu diperbaiki`} desc="Semua jawabanmu benar." />
			) : (
				<ul className="flex flex-col gap-2.5 sm:gap-3">
					{weakest.data?.subtests.map((subtest) => (
						<Card
							key={`${subtest.category}-${subtest.name}`}
							variant="row"
							className="flex-wrap sm:flex-nowrap"
							render={<li />}
						>
							<Progress
								value={subtest.correctCount}
								max={subtest.questionCount}
								getValueLabel={() => `${subtest.correctCount} dari ${subtest.questionCount} soal benar`}
								className="w-full sm:mr-3 sm:flex-1"
							>
								<div className="flex items-baseline justify-between gap-4">
									<ProgressLabel className="wrap-break-word">{subtest.name}</ProgressLabel>
									<ProgressValue className="shrink-0">
										{formatCount(subtest.correctCount)}/{formatCount(subtest.questionCount)} benar
									</ProgressValue>
								</div>
								<ProgressTrack>
									<ProgressIndicator />
								</ProgressTrack>
							</Progress>
							{hasClass && (
								<div className="flex w-full shrink-0 gap-2 max-sm:empty:hidden sm:w-64 sm:justify-end">
									{subtest.subjectId !== null && subtest.video && (
										<Button
											size="sm"
											variant="outline-secondary"
											className="flex-1 sm:flex-none"
											title={subtest.video.title}
											aria-label={`Tonton video ${subtest.name}`}
											render={
												<Link
													to="/classes/$subjectId/$contentId/video"
													params={{
														subjectId: subtest.subjectId.toString(),
														contentId: subtest.video.contentId.toString(),
													}}
												/>
											}
										>
											<PlayCircleIcon />
											Tonton video
										</Button>
									)}
									{subtest.subjectId !== null && (
										<Button
											size="sm"
											aria-label={`Buka kelas ${subtest.name}`}
											variant="outline-secondary"
											className="flex-1 sm:flex-none"
											render={
												<Link
													to="/classes/$subjectId"
													params={{ subjectId: subtest.subjectId.toString() }}
													search={{ category: subtest.category }}
												/>
											}
										>
											Buka kelas
										</Button>
									)}
								</div>
							)}
						</Card>
					))}
				</ul>
			)}
		</Card>
	);
}
