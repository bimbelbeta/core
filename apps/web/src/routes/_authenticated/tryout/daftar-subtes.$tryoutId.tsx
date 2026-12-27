import { ArrowLeftIcon, CalendarBlankIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState, InlineError } from "@/components/shared/error-state";
import { UniversityLogo } from "@/components/shared/university-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
		<div className="flex flex-col gap-5">
			<Button
				variant="outline-secondary"
				className="self-start"
				render={<Link to="/tryout" search={{ level: isTka ? "tka" : "utbk", tab: "daftar" }} />}
			>
				<ArrowLeftIcon className="size-5" weight="bold" />
				Kembali
			</Button>

			{isPending ? (
				<DaftarSubtesSkeleton />
			) : isLoadingError ? (
				<Card variant="section">
					<ErrorState title="Tryout gagal dimuat" error={error} onRetry={refetch} />
				</Card>
			) : !tryout ? (
				<Card variant="section">
					<EmptyState
						icon={<CalendarBlankIcon size={80} />}
						title="Tryout tidak ditemukan"
						desc="Tryout ini belum dibuka atau sudah tidak tersedia."
					/>
				</Card>
			) : (
				<>
					<Card variant="section" className="sm:flex-row sm:items-center">
						<div className="flex min-w-0 flex-1 flex-col gap-1.5">
							<Typography tone="muted">Daftar {unit}</Typography>
							<Typography variant="display">{tryout.title}</Typography>
						</div>
						{tryout.attemptStatus === "finished" ? (
							<div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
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

					<Card variant="section" className="sm:flex-row sm:items-center">
						<div className="flex min-w-0 flex-1 flex-col gap-1">
							<div className="flex h-5 items-center">
								<Skeleton className="h-3.5 w-20" />
							</div>
							<div className="flex items-center gap-3">
								<Skeleton className="size-10 shrink-0" />
								<div className="flex min-w-0 flex-1 flex-col gap-1">
									<Skeleton className="h-4.5 w-48 max-w-full" />
									<Skeleton className="h-3 w-36 max-w-full" />
								</div>
							</div>
						</div>
						<Skeleton className="h-9 w-28 self-start sm:self-center" />
					</Card>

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
										<tr key={subtest.id} className="border-t border-neutral-200">
											<td className="px-5 py-3.5 tabular-nums">{index + 1}</td>
											<td className="px-5 py-3.5">
												<Typography weight="medium">{subtest.name}</Typography>
												{subtest.description && (
													<Typography variant="caption" tone="muted">
														{subtest.description}
													</Typography>
												)}
											</td>
											<td className="px-5 py-3.5 tabular-nums">{formatCount(subtest.questionCount)} soal</td>
											<td className="px-5 py-3.5 tabular-nums">{formatCount(subtest.duration)} menit</td>
										</tr>
									))
								)}
							</tbody>
						</table>
					</Card>

					<section className="flex flex-col gap-3 sm:hidden">
						<Typography variant="subtitle2">{unit} yang dikerjakan</Typography>
						{tryout.subtests.length === 0 ? (
							<Card className="text-center">
								<Typography tone="muted">{emptySubtestsMessage}</Typography>
							</Card>
						) : (
							<ol className="flex flex-col gap-2.5">
								{tryout.subtests.map((subtest, index) => (
									<Card key={subtest.id} variant="row" render={<li />}>
										<span className="bg-primary-100 text-primary-800 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums">
											{index + 1}
										</span>
										<div className="flex min-w-0 flex-1 flex-col gap-0.5">
											<Typography weight="medium">{subtest.name}</Typography>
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

function TargetUniversitySummary() {
	const [isDialogOpen, setIsDialogOpen] = useState(false);
	const targetQuery = useQuery(orpc.userSettings.findTarget.queryOptions());

	const university = targetQuery.data?.university;
	const studyProgram = targetQuery.data?.studyProgram;

	return (
		<>
			<Card variant="section" className="sm:flex-row sm:items-center">
				<div className="flex min-w-0 flex-1 flex-col gap-1">
					<Typography tone="muted">Target PTN</Typography>
					{targetQuery.isPending ? (
						<div className="flex items-center gap-3">
							<Skeleton className="size-10 shrink-0" />
							<div className="flex min-w-0 flex-1 flex-col gap-1">
								<div className="flex h-6 items-center">
									<Skeleton className="h-4.5 w-48" />
								</div>
								<div className="flex h-4 items-center">
									<Skeleton className="h-3 w-64 max-w-full" />
								</div>
							</div>
						</div>
					) : targetQuery.isLoadingError ? (
						<InlineError onRetry={targetQuery.refetch} />
					) : university && studyProgram ? (
						<div className="flex items-center gap-3">
							<UniversityLogo logo={university.logo} />
							<div className="flex min-w-0 flex-col gap-1">
								<Typography variant="subtitle4">{studyProgram.name}</Typography>
								<Typography variant="caption" tone="muted">
									{university.name}
								</Typography>
							</div>
						</div>
					) : (
						<Typography variant="subtitle4">Belum ada target</Typography>
					)}
				</div>
				<div className="flex items-center gap-6">
					{studyProgram && studyProgram.averageScore !== null && (
						<dl className="shrink-0 space-y-2 sm:text-right">
							<Typography as="dt" variant="caption" tone="muted">
								Passing grade
							</Typography>
							<dd className="text-metric tabular-nums">{formatCount(studyProgram.averageScore)}</dd>
						</dl>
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
			<Card variant="section" className="sm:flex-row sm:items-center">
				<div className="flex min-w-0 flex-1 flex-col gap-1.5">
					<div className="flex h-5 items-center">
						<Skeleton className="h-3.5 w-28" />
					</div>
					<div className="flex h-9.5 items-center sm:h-11">
						<Skeleton className="h-7 w-72 max-w-full sm:h-8" />
					</div>
				</div>
				<Skeleton className="h-10 w-28 self-start sm:self-center" />
			</Card>

			<Card variant="section" className="sm:flex-row sm:items-center">
				<div className="flex min-w-0 flex-1 flex-col gap-1">
					<div className="flex h-5 items-center">
						<Skeleton className="h-3.5 w-20" />
					</div>
					<div className="flex items-center gap-3">
						<Skeleton className="size-10 shrink-0" />
						<div className="flex min-w-0 flex-1 flex-col gap-1">
							<Skeleton className="h-4.5 w-48 max-w-full" />
							<Skeleton className="h-3 w-36 max-w-full" />
						</div>
					</div>
				</div>
				<Skeleton className="h-9 w-28 self-start sm:self-center" />
			</Card>

			<Card variant="flush" className="max-sm:hidden">
				<div className="bg-primary-100 h-10" />
				{Array.from({ length: 4 }).map((_, i) => (
					<div
						// eslint-disable-next-line react/no-array-index-key -- skeleton items
						key={i.toString()}
						className="flex h-12 items-center gap-10 border-t border-neutral-200 px-5"
					>
						<Skeleton className="h-4 w-4" />
						<Skeleton className="h-4 w-64" />
					</div>
				))}
			</Card>

			<section className="flex flex-col gap-3 sm:hidden">
				<div className="flex h-7 items-center">
					<Skeleton className="h-4.5 w-44" />
				</div>
				<ol className="flex flex-col gap-2.5">
					{Array.from({ length: 4 }).map((_, i) => (
						<Card
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							key={i.toString()}
							variant="row"
							render={<li />}
						>
							<span className="bg-primary-100 text-primary-800 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums">
								{i + 1}
							</span>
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
