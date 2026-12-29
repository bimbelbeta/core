import { LIVE_FINISHED_HOURS, LIVE_IDLE_MINUTES } from "@bimbelbeta/contract/common/enums";
import type { LiveAttemptStatus } from "@bimbelbeta/contract/common/enums";
import { BroadcastIcon } from "@phosphor-icons/react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { AdminSection } from "@/components/admin/admin-page";
import { AdminMeta } from "@/components/admin/admin-status";
import {
	AdminTable,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { PaginationButtons } from "@/components/admin/pagination-buttons";
import { ActionError } from "@/components/ui/action-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { TableSkeleton } from "@/components/ui/table-skeleton";
import { useNow } from "@/hooks/use-now";
import { usePaginationNavigation } from "@/hooks/use-pagination-navigation";
import { formatDateTime } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { getServerNow } from "@/lib/server-clock";
import useCountdown from "@/routes/_authenticated/tryout/-hooks/use-countdown";

const POLL_INTERVAL_MS = 10_000;
const TABLE_COLUMNS = 6;

const statusConfig = {
	idle: { variant: "outline", label: "Belum ada jawaban baru" },
	working: { variant: "info", label: "Mengerjakan" },
	break: { variant: "secondary", label: "Istirahat" },
	finished: { variant: "success", label: "Selesai" },
} as const satisfies Record<LiveAttemptStatus, { variant: string; label: string }>;

const summaryStats = [
	{ status: "idle", label: `Belum ada jawaban baru ${LIVE_IDLE_MINUTES} menit` },
	{ status: "working", label: statusConfig.working.label },
	{ status: "break", label: statusConfig.break.label },
	{ status: "finished", label: `Selesai ${LIVE_FINISHED_HOURS} jam terakhir` },
] as const;

function RemainingTime({ deadline }: { deadline: Date }) {
	const { hours, minutes, seconds } = useCountdown(deadline);
	return (
		<span className="tabular-nums">
			{hours}:{minutes}:{seconds}
		</span>
	);
}

function LastChange({ date }: { date: Date }) {
	const minutes = Math.floor((useNow() - date.getTime()) / 60_000);
	return <span className="tabular-nums">{minutes < 1 ? "Baru saja" : `${formatCount(minutes)} menit lalu`}</span>;
}

export function TryoutLiveTab() {
	const { tryoutId: rawTryoutId } = useParams({ from: "/admin/tryouts/$tryoutId/" });
	const { after, before, limit, search } = useSearch({ from: "/admin/tryouts/$tryoutId/" });
	const navigate = useNavigate({ from: "/admin/tryouts/$tryoutId/" });
	const tryoutId = Number(rawTryoutId);

	const { data: tryoutData } = useQuery(orpc.admin.tryout.find.queryOptions({ input: { id: tryoutId } }));
	const { data, dataUpdatedAt, isPending, isPlaceholderData, isLoadingError, isRefetchError, error, refetch } =
		useQuery(
			orpc.admin.tryout.attempts.live.queryOptions({
				input: { id: tryoutId, after, before, limit, search },
				placeholderData: keepPreviousData,
				staleTime: 0,
				meta: { showsRefreshError: true },
				refetchInterval: ({ state }) => {
					if (!state.data || !tryoutData) return POLL_INTERVAL_MS;
					const { status, endsAt } = tryoutData.tryout;
					const isClosed = status !== "published" || (endsAt !== null && endsAt.getTime() < getServerNow());
					const { idle, working, break: onBreak } = state.data.summary;
					return isClosed && idle + working + onBreak === 0 ? false : POLL_INTERVAL_MS;
				},
			}),
		);

	const isEmpty = data?.items.length === 0;
	// Students move up the list between polls, so a later page can run out of rows.
	const isPastLastRow = isEmpty && (after !== undefined || before !== undefined);
	const { handleNext, handlePrevious } = usePaginationNavigation(
		navigate,
		isPlaceholderData ? undefined : data?.pageInfo,
		{ tab: "live", limit, search },
	);
	const setSearch = (value: string) =>
		void navigate({ search: { tab: "live", limit, search: value || undefined }, resetScroll: false });
	const handleReset = search ? () => setSearch("") : undefined;

	return (
		<AdminSection
			className="gap-6"
			title="Pantauan langsung"
			description="Siswa yang sedang membaca soal juga bisa masuk hitungan “Belum ada jawaban baru”."
			actions={
				isRefetchError && (
					<ActionError
						error={`Data gagal diperbarui. Ini data pukul ${new Date(dataUpdatedAt).toLocaleTimeString("id-ID")}.`}
					/>
				)
			}
		>
			<dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
				{summaryStats.map(({ status, label }) => (
					<div key={status} className="flex flex-col justify-between gap-2">
						<dt className="text-muted-foreground text-meta">{label}</dt>
						<dd className="text-foreground text-metric">
							{data ? formatCount(data.summary[status]) : isPending ? <Skeleton className="h-5.5 w-10" /> : "-"}
						</dd>
					</div>
				))}
			</dl>

			<SearchInput
				value={search ?? ""}
				onChange={setSearch}
				placeholder="Cari nama atau email..."
				onReset={handleReset}
			/>

			<AdminTableRoot className="admin-tables-comfortable">
				<AdminTable>
					<AdminTableHeader>
						<AdminTableHead>Peserta</AdminTableHead>
						<AdminTableHead>Status</AdminTableHead>
						<AdminTableHead>Subtest</AdminTableHead>
						<AdminTableHead>Terjawab</AdminTableHead>
						<AdminTableHead>Sisa waktu</AdminTableHead>
						<AdminTableHead>Perubahan terakhir</AdminTableHead>
					</AdminTableHeader>
					<AdminTableBody
						columns={TABLE_COLUMNS}
						isPlaceholderData={isPlaceholderData}
						isError={isLoadingError}
						error={error}
						onRetry={refetch}
						isEmpty={isEmpty}
						emptyIcon={<BroadcastIcon />}
						emptyMessage={
							isPastLastRow
								? "Tidak ada peserta lagi di halaman ini"
								: search
									? "Tidak ada peserta yang cocok"
									: "Belum ada yang mengerjakan"
						}
						emptyDescription={
							isPastLastRow
								? "Urutan peserta berubah saat status mereka berubah."
								: search
									? "Coba nama atau email lain."
									: `Peserta muncul di sini saat mulai mengerjakan, sampai ${LIVE_FINISHED_HOURS} jam setelah selesai.`
						}
						onResetFilters={isPastLastRow ? undefined : handleReset}
						emptyAction={
							isPastLastRow && (
								<Button
									variant="outline"
									size="xs"
									onClick={() => void navigate({ search: { tab: "live", limit, search }, resetScroll: false })}
								>
									Buka halaman pertama
								</Button>
							)
						}
					>
						{isPending ? (
							<TableSkeleton columns={TABLE_COLUMNS} />
						) : (
							data?.items.map(
								({ attemptId, attemptNumber, user, status, subtest, deadline, lastActivityAt, finishedAt }) => (
									<AdminTableRow key={attemptId}>
										<AdminTableCell className="max-w-52">
											<TableRowStack
												title={user.name}
												subtitle={
													<>
														<span className="truncate">{user.email}</span>
														{attemptNumber > 1 && (
															<span className="shrink-0 whitespace-nowrap">Percobaan {attemptNumber}</span>
														)}
													</>
												}
											/>
										</AdminTableCell>
										<AdminTableCell>
											<Badge variant={statusConfig[status].variant}>{statusConfig[status].label}</Badge>
										</AdminTableCell>
										<AdminTableCell className="max-w-52">
											{subtest ? (
												<TableRowStack
													title={<span className="block truncate">{subtest.name}</span>}
													subtitle={`Subtest ${subtest.position}`}
												/>
											) : (
												<AdminMeta>-</AdminMeta>
											)}
										</AdminTableCell>
										<AdminTableCell>
											{subtest ? (
												<span className="tabular-nums">
													{subtest.answeredCount}/{subtest.questionCount}
												</span>
											) : (
												<AdminMeta>-</AdminMeta>
											)}
										</AdminTableCell>
										<AdminTableCell>
											{deadline ? <RemainingTime deadline={deadline} /> : <AdminMeta>-</AdminMeta>}
										</AdminTableCell>
										<AdminTableCell className="whitespace-nowrap">
											{finishedAt ? (
												<AdminMeta>{formatDateTime(finishedAt)}</AdminMeta>
											) : lastActivityAt ? (
												<LastChange date={lastActivityAt} />
											) : (
												<AdminMeta>-</AdminMeta>
											)}
										</AdminTableCell>
									</AdminTableRow>
								),
							)
						)}
					</AdminTableBody>
				</AdminTable>
			</AdminTableRoot>

			<PaginationButtons
				pageInfo={isEmpty ? undefined : data?.pageInfo}
				onPrevious={handlePrevious}
				onNext={handleNext}
				align="center"
			/>
		</AdminSection>
	);
}
