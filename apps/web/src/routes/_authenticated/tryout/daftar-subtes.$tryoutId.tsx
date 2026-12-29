import { ArrowLeftIcon, CalendarBlankIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState, InlineError } from "@/components/shared/error-state";
import { UniversityLogo } from "@/components/shared/university-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IndexMarker } from "@/components/ui/index-marker";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { TargetSelectionDialog } from "../-components/target-selection-dialog";
import { RetakeButton } from "./-components/retake-button";
import { StartTryoutDialog } from "./-components/start-tryout-dialog";

export const Route = createFileRoute("/_authenticated/tryout/daftar-subtes/$tryoutId")({
	component: RouteComponent,
});

function RouteComponent() {
	const { tryoutId: rawTryoutId } = Route.useParams();
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const router = useRouter();
	const queryClient = useQueryClient();

	const {
		data: tryout,
		isPending,
		isLoadingError,
		error,
		refetch,
	} = useQuery(orpc.tryout.preview.queryOptions({ input: { id: tryoutId } }));
	const isTka = tryout !== undefined && tryout.category !== "utbk";
	const unit = isTka ? "Mapel TKA" : "Subtest";
	const emptySubtestsMessage = `Belum ada ${isTka ? "mapel TKA" : "subtest"} pada tryout ini.`;

	const startMutation = useMutation(
		orpc.tryout.start.mutationOptions({
			onSuccess: () => {
				void queryClient.invalidateQueries({ queryKey: orpc.tryout.key() });
				void router.navigate({ to: "/tryout/$tryoutId", params: { tryoutId: rawTryoutId } });
			},
		}),
	);

	return (
		<div className="flex flex-col gap-6">
			<Button
				variant="outline-secondary"
				className="self-start"
				render={<Link to="/tryout" search={{ level: isTka ? "tka" : "utbk", tab: "daftar" }} />}
			>
				<ArrowLeftIcon />
				Kembali
			</Button>

			{isPending ? (
				<DaftarSubtesSkeleton />
			) : isLoadingError ? (
				<Card variant="panel">
					<ErrorState title="Tryout gagal dimuat" error={error} onRetry={refetch} />
				</Card>
			) : !tryout ? (
				<Card variant="panel">
					<EmptyState
						icon={<CalendarBlankIcon size={80} />}
						title="Tryout tidak ditemukan"
						desc="Tryout ini belum dibuka atau sudah tidak tersedia."
					/>
				</Card>
			) : (
				<>
					<Card variant="panel" className="sm:flex-row sm:items-center">
						<div className="flex min-w-0 flex-1 flex-col gap-1.5">
							<Typography tone="muted">Daftar {unit}</Typography>
							<Typography variant="page" as="h1" className="wrap-break-word">
								{tryout.title}
							</Typography>
						</div>
						{tryout.attemptStatus === "finished" ? (
							<div className="flex shrink-0 flex-wrap items-center gap-2 self-start sm:self-center">
								{tryout.attemptId !== null && (
									<Button
										render={
											<Link to="/tryout/results/$attemptId" params={{ attemptId: tryout.attemptId.toString() }} />
										}
									>
										Lihat hasil
									</Button>
								)}
								{tryout.isOpen && <RetakeButton tryoutId={tryoutId} disabled={!tryout.isOpen} withIcon />}
							</div>
						) : tryout.attemptStatus === "ongoing" ? (
							<Button
								className="self-start sm:self-center"
								render={<Link to="/tryout/$tryoutId" params={{ tryoutId: rawTryoutId }} />}
							>
								Lanjutkan
							</Button>
						) : (
							<StartTryoutDialog
								trigger={
									<Button className="self-start sm:self-center" disabled={!tryout.isOpen}>
										Mulai
									</Button>
								}
								title={`Mulai “${tryout.title}”?`}
								confirmLabel="Mulai sekarang"
								error={startMutation.error}
								onConfirm={async () => {
									await startMutation.mutateAsync({ id: tryoutId });
								}}
							/>
						)}
					</Card>

					{!isTka && <TargetUniversitySummary />}

					<Card variant="flush" className="max-sm:hidden">
						<table className="w-full text-left text-sm">
							<thead className="bg-primary-100 text-primary-800 text-xs">
								<tr>
									<th scope="col" className="w-14 px-5 py-3 font-medium">
										No
									</th>
									<th scope="col" className="px-5 py-3 font-medium">
										Nama {unit}
									</th>
									<th scope="col" className="w-38 px-5 py-3 font-medium">
										Jumlah soal
									</th>
									<th scope="col" className="w-38 px-5 py-3 font-medium">
										Durasi
									</th>
								</tr>
							</thead>
							<tbody>
								{tryout.subtests.length === 0 ? (
									<tr>
										<td colSpan={4} className="text-muted-foreground px-5 py-8 text-center">
											{emptySubtestsMessage}
										</td>
									</tr>
								) : (
									tryout.subtests.map((subtest, index) => (
										<tr key={subtest.id} className="border-t">
											<td className="px-5 py-3 tabular-nums">{index + 1}</td>
											<td className="px-5 py-3">
												<Typography weight="medium" className="wrap-break-word">
													{subtest.name}
												</Typography>
												{subtest.description && (
													<Typography variant="caption" tone="muted">
														{subtest.description}
													</Typography>
												)}
											</td>
											<td className="px-5 py-3 tabular-nums">{formatCount(subtest.questionCount)} soal</td>
											<td className="px-5 py-3 tabular-nums">{formatCount(subtest.duration)} menit</td>
										</tr>
									))
								)}
							</tbody>
						</table>
					</Card>

					<section className="flex flex-col gap-3 sm:hidden">
						<Typography variant="section">{unit} yang dikerjakan</Typography>
						{tryout.subtests.length === 0 ? (
							<Card className="text-center">
								<Typography tone="muted">{emptySubtestsMessage}</Typography>
							</Card>
						) : (
							<ol className="flex flex-col gap-3">
								{tryout.subtests.map((subtest, index) => (
									<Card key={subtest.id} variant="row" render={<li />}>
										<IndexMarker variant="dot">{index + 1}</IndexMarker>
										<div className="flex min-w-0 flex-1 flex-col gap-0.5">
											<Typography weight="medium" className="wrap-break-word">
												{subtest.name}
											</Typography>
											{subtest.description && (
												<Typography variant="caption" tone="muted">
													{subtest.description}
												</Typography>
											)}
											<Typography variant="caption" tone="muted" tabularNums>
												{formatCount(subtest.questionCount)} soal · {formatCount(subtest.duration)} menit
											</Typography>
										</div>
									</Card>
								))}
							</ol>
						)}
					</section>
				</>
			)}
		</div>
	);
}

function TargetUniversitySkeletonRow() {
	return (
		<div className="flex items-center gap-3">
			<Skeleton className="size-10 shrink-0" />
			<div className="flex min-w-0 flex-1 flex-col gap-1">
				<div className="flex h-5.25 items-center">
					<Skeleton className="h-4 w-48 max-w-full" />
				</div>
				<div className="flex h-4 items-center">
					<Skeleton className="h-3 w-64 max-w-full" />
				</div>
			</div>
		</div>
	);
}

function TargetUniversitySummary() {
	const [isDialogOpen, setIsDialogOpen] = useState(false);
	const targetQuery = useQuery(orpc.userSettings.findTarget.queryOptions());

	const university = targetQuery.data?.university;
	const studyProgram = targetQuery.data?.studyProgram;

	return (
		<>
			<Card variant="panel" className="sm:flex-row sm:items-center">
				<div className="flex min-w-0 flex-1 flex-col gap-1">
					<Typography tone="muted">Target PTN</Typography>
					{targetQuery.isPending ? (
						<TargetUniversitySkeletonRow />
					) : targetQuery.isLoadingError ? (
						<InlineError onRetry={targetQuery.refetch} />
					) : university && studyProgram ? (
						<div className="flex items-center gap-3">
							<UniversityLogo logo={university.logo} />
							<div className="flex min-w-0 flex-col gap-1">
								<Typography variant="item" className="wrap-break-word">
									{studyProgram.name}
								</Typography>
								<Typography variant="caption" tone="muted" className="wrap-break-word">
									{university.name}
								</Typography>
							</div>
						</div>
					) : (
						<Typography variant="item">Belum ada target</Typography>
					)}
				</div>
				<div className="flex shrink-0 items-center gap-6">
					{targetQuery.isPending ? (
						<dl className="shrink-0 space-y-2 sm:text-right">
							<Typography as="dt" variant="caption" tone="muted">
								Passing grade
							</Typography>
							<dd className="text-metric">
								<Skeleton className="h-5.5 w-12 sm:ml-auto" />
							</dd>
						</dl>
					) : (
						studyProgram &&
						studyProgram.averageScore !== null && (
							<dl className="shrink-0 space-y-2 sm:text-right">
								<Typography as="dt" variant="caption" tone="muted">
									Passing grade
								</Typography>
								<dd className="text-metric tabular-nums">{formatCount(studyProgram.averageScore)}</dd>
							</dl>
						)
					)}
					<Button
						variant="outline"
						size="sm"
						className="ml-auto"
						disabled={!targetQuery.data}
						onClick={() => setIsDialogOpen(true)}
					>
						<PencilSimpleIcon />
						{university && studyProgram ? "Ubah target" : "Pilih target"}
					</Button>
				</div>
			</Card>
			<TargetSelectionDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
		</>
	);
}

function DaftarSubtesSkeleton() {
	return (
		<>
			<Card variant="panel" className="sm:flex-row sm:items-center">
				<div className="flex min-w-0 flex-1 flex-col gap-1.5">
					<div className="flex h-5 items-center">
						<Skeleton className="h-3.5 w-28" />
					</div>
					<div className="flex h-7.5 items-center">
						<Skeleton className="h-6 w-72 max-w-full" />
					</div>
				</div>
				<Skeleton className="h-10 w-28 self-start sm:self-center" />
			</Card>

			<Card variant="panel" className="sm:flex-row sm:items-center">
				<div className="flex min-w-0 flex-1 flex-col gap-1">
					<div className="flex h-5 items-center">
						<Skeleton className="h-3.5 w-20" />
					</div>
					<TargetUniversitySkeletonRow />
				</div>
				<div className="flex shrink-0 items-center gap-6">
					<dl className="shrink-0 space-y-2 sm:text-right">
						<Typography as="dt" variant="caption" tone="muted">
							Passing grade
						</Typography>
						<dd className="text-metric">
							<Skeleton className="h-5.5 w-12 sm:ml-auto" />
						</dd>
					</dl>
					<Skeleton className="ml-auto h-9 w-33 shrink-0" />
				</div>
			</Card>

			<Card variant="flush" className="max-sm:hidden">
				<div className="bg-primary-100 h-10" />
				{Array.from({ length: 4 }).map((_, i) => (
					<div
						// eslint-disable-next-line react/no-array-index-key -- skeleton items
						key={i.toString()}
						className="flex items-center gap-10 border-t px-5 py-3"
					>
						<div className="flex h-5 w-4 items-center">
							<Skeleton className="h-3.5 w-4" />
						</div>
						<div className="flex h-5 flex-1 items-center">
							<Skeleton className="h-3.5 w-64 max-w-full" />
						</div>
						<div className="flex h-5 w-28 items-center">
							<Skeleton className="h-3.5 w-16" />
						</div>
						<div className="flex h-5 w-28 items-center">
							<Skeleton className="h-3.5 w-16" />
						</div>
					</div>
				))}
			</Card>

			<section className="flex flex-col gap-3 sm:hidden">
				<div className="flex h-7 items-center">
					<Skeleton className="h-4.5 w-44" />
				</div>
				<ol className="flex flex-col gap-3">
					{Array.from({ length: 4 }).map((_, i) => (
						<Card
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							key={i.toString()}
							variant="row"
							render={<li />}
						>
							<IndexMarker variant="dot">{i + 1}</IndexMarker>
							<div className="flex min-w-0 flex-1 flex-col gap-0.5">
								<div className="flex h-5 items-center">
									<Skeleton className="h-3.5 w-40" />
								</div>
								<div className="flex h-4 items-center">
									<Skeleton className="h-3 w-28" />
								</div>
							</div>
						</Card>
					))}
				</ol>
			</section>
		</>
	);
}
