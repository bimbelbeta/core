import {
	ArrowLeftIcon,
	ArrowRightIcon,
	CalendarBlankIcon,
	GraduationCapIcon,
	PencilSimpleIcon,
} from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { TargetSelectionDialog } from "../-components/target-selection-dialog";
import { RetakeButton } from "./-components/retake-button";

export const Route = createFileRoute("/_authenticated/tryout/daftar-subtes/$tryoutId")({
	component: RouteComponent,
});

function RouteComponent() {
	const { tryoutId: rawTryoutId } = Route.useParams();
	const tryoutId = parseRouteParamToNumber(rawTryoutId);
	const router = useRouter();
	const queryClient = useQueryClient();

	const { data: tryout, isPending } = useQuery({
		...orpc.tryout.preview.queryOptions({ input: { id: tryoutId } }),
		retry: false,
		meta: { skipErrorToast: true },
	});
	const isTka = tryout !== undefined && tryout.category !== "utbk";
	const unit = isTka ? "Mapel TKA" : "Subtest";
	const emptySubtestsMessage = `Belum ada ${isTka ? "mapel TKA" : "subtest"} pada tryout ini.`;

	const startMutation = useMutation(
		orpc.tryout.start.mutationOptions({
			onSuccess: () => {
				void queryClient.invalidateQueries({ queryKey: orpc.tryout.find.key({ input: { id: tryoutId } }) });
				void queryClient.invalidateQueries({ queryKey: orpc.tryout.preview.key({ input: { id: tryoutId } }) });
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
			) : !tryout ? (
				<EmptyState
					icon={<CalendarBlankIcon size={80} />}
					title="Tryout tidak ditemukan"
					desc="Tryout ini belum dibuka atau sudah tidak tersedia."
				/>
			) : (
				<>
					<section className="border-primary-200 flex flex-col gap-4 rounded-2xl border bg-white px-5 py-5 sm:flex-row sm:items-center sm:gap-6 sm:px-7 sm:py-6.5">
						<div className="flex min-w-0 flex-1 flex-col gap-1.5">
							<Typography tone="muted">Daftar {unit}</Typography>
							<Typography variant="display">{tryout.title}</Typography>
							{startMutation.error && <Typography tone="destructive">{startMutation.error.message}</Typography>}
						</div>
						{tryout.attemptStatus === "finished" ? (
							<div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
								{tryout.attemptId !== null && (
									<Button
										render={
											<Link to="/tryout/results/$attemptId" params={{ attemptId: tryout.attemptId.toString() }} />
										}
									>
										Lihat Hasil
										<ArrowRightIcon className="size-5" weight="bold" />
									</Button>
								)}
								{tryout.isOpen && <RetakeButton tryoutId={tryoutId} disabled={!tryout.isOpen} withIcon />}
							</div>
						) : (
							<Button
								className="self-start sm:self-center"
								isPending={startMutation.isPending}
								disabled={!tryout.isOpen || startMutation.isPending}
								onClick={() => startMutation.mutate({ id: tryoutId })}
							>
								{tryout.attemptStatus === "ongoing" ? "Lanjutkan" : "Mulai"}
								<ArrowRightIcon className="size-5" weight="bold" />
							</Button>
						)}
					</section>

					{!isTka && <TargetUniversitySummary />}

					<section className="border-primary-200 overflow-hidden rounded-2xl border bg-white max-sm:hidden">
						<table className="w-full text-left text-sm">
							<thead className="bg-primary-100 text-primary-800 text-xs">
								<tr>
									<th className="w-14 px-5 py-3 font-medium">No</th>
									<th className="px-5 py-3 font-medium">Nama {unit}</th>
									<th className="w-38 px-5 py-3 font-medium">Jumlah Soal</th>
									<th className="w-38 px-5 py-3 font-medium">Durasi</th>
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
											<td className="px-5 py-3.5 font-medium">{subtest.name}</td>
											<td className="px-5 py-3.5 tabular-nums">{formatCount(subtest.questionCount)} Soal</td>
											<td className="px-5 py-3.5 tabular-nums">{formatCount(subtest.duration)} Menit</td>
										</tr>
									))
								)}
							</tbody>
						</table>
					</section>

					<section className="flex flex-col gap-3 sm:hidden">
						<Typography variant="subtitle2">{unit} yang dikerjakan</Typography>
						{tryout.subtests.length === 0 ? (
							<div className="border-primary-200 rounded-2xl border bg-white px-4 py-6 text-center">
								<Typography tone="muted">{emptySubtestsMessage}</Typography>
							</div>
						) : (
							<ol className="flex flex-col gap-2.5">
								{tryout.subtests.map((subtest, index) => (
									<li
										key={subtest.id}
										className="border-primary-200 flex items-center gap-3 rounded-xl border bg-white px-4 py-3.5"
									>
										<span className="bg-primary-100 text-primary-800 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums">
											{index + 1}
										</span>
										<div className="flex min-w-0 flex-1 flex-col gap-0.5">
											<Typography weight="medium">{subtest.name}</Typography>
											<Typography variant="caption" tone="muted" tabularNums>
												{formatCount(subtest.questionCount)} Soal · {formatCount(subtest.duration)} Menit
											</Typography>
										</div>
									</li>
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
	const targetQuery = useQuery({
		...orpc.userSettings.findTarget.queryOptions(),
		retry: false,
		meta: { skipErrorToast: true },
	});

	const university = targetQuery.data?.university;
	const studyProgram = targetQuery.data?.studyProgram;

	return (
		<>
			<section className="border-primary-200 bg-primary-100/50 flex flex-col justify-between gap-3 rounded-2xl border px-5 py-4 sm:flex-row sm:items-center sm:px-7">
				<div className="flex items-start gap-3">
					<span className="bg-primary-navy-200/60 text-primary-navy-700 flex size-10 shrink-0 items-center justify-center rounded-lg">
						<GraduationCapIcon className="size-5" weight="fill" />
					</span>
					<div className="flex min-w-0 flex-col gap-0.5">
						<Typography variant="overline" tone="accent">
							Target PTN UTBK
						</Typography>
						{targetQuery.isPending ? (
							<>
								<div className="flex h-6 items-center">
									<Skeleton className="h-4.5 w-48" />
								</div>
								<div className="flex h-4 items-center">
									<Skeleton className="h-3 w-64 max-w-full" />
								</div>
							</>
						) : university && studyProgram ? (
							<>
								<Typography variant="subtitle4">{studyProgram.name}</Typography>
								<Typography variant="caption" tone="muted" tabularNums>
									{university.name}
									{studyProgram.averageScore !== null && ` · Passing Grade ${formatCount(studyProgram.averageScore)}`}
								</Typography>
							</>
						) : (
							<Typography variant="caption" tone="muted">
								Belum mengatur target universitas dan jurusan pilihan.
							</Typography>
						)}
					</div>
				</div>
				<Button
					variant="outline"
					size="sm"
					className="self-start sm:self-center"
					disabled={targetQuery.isPending}
					onClick={() => setIsDialogOpen(true)}
				>
					<PencilSimpleIcon weight="bold" />
					{university && studyProgram ? "Ubah Target" : "Atur Target"}
				</Button>
			</section>
			<TargetSelectionDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
		</>
	);
}

function DaftarSubtesSkeleton() {
	return (
		<>
			<section className="border-primary-200 flex flex-col gap-4 rounded-2xl border bg-white px-5 py-5 sm:flex-row sm:items-center sm:gap-6 sm:px-7 sm:py-6.5">
				<div className="flex min-w-0 flex-1 flex-col gap-1.5">
					<div className="flex h-5 items-center">
						<Skeleton className="h-3.5 w-28" />
					</div>
					<div className="flex h-9.5 items-center sm:h-11">
						<Skeleton className="h-7 w-72 max-w-full sm:h-8" />
					</div>
				</div>
				<Skeleton className="h-10 w-28 self-start sm:self-center" />
			</section>

			<section className="border-primary-200 overflow-hidden rounded-2xl border bg-white max-sm:hidden">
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
			</section>

			<section className="flex flex-col gap-3 sm:hidden">
				<div className="flex h-7 items-center">
					<Skeleton className="h-4.5 w-44" />
				</div>
				<ol className="flex flex-col gap-2.5">
					{Array.from({ length: 4 }).map((_, i) => (
						<li
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							key={i.toString()}
							className="border-primary-200 flex items-center gap-3 rounded-xl border bg-white px-4 py-3.5"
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
						</li>
					))}
				</ol>
			</section>
		</>
	);
}
