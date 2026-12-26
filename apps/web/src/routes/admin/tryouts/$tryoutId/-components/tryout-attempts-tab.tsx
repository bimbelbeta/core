import { ATTEMPT_STATUS_FILTERS, AttemptStatusFilterSchema } from "@bimbelbeta/contract/common/enums";
import type { AttemptStatusFilter } from "@bimbelbeta/contract/common/enums";
import { ROLES } from "@bimbelbeta/contract/common/roles";
import { CalendarBlankIcon, ChartBarIcon, TimerIcon, UserIcon } from "@phosphor-icons/react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams, useRouteContext, useSearch } from "@tanstack/react-router";
import { AdminSection } from "@/components/admin/admin-page";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilterMenu } from "@/components/ui/filter-menu";
import { SearchInput } from "@/components/ui/search-input";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { TableSkeleton } from "@/components/ui/table-skeleton";
import { usePaginationNavigation } from "@/hooks/use-pagination-navigation";
import { formatDateTime } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
import { openInDialog } from "@/lib/open-in-dialog";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";
import { UserDetailDialog } from "@/routes/admin/_superadmin/users/-components/user-detail-dialog";
import { AttemptAnswersDialog } from "./attempt-answers-dialog";
import { ExportAttemptsButton } from "./export-attempts-button";

interface TryoutAttemptsTabProps {
	subtests: {
		id: number;
		name: string;
	}[];
}

function AttemptDate({ date, icon }: { date: Date | null; icon: React.ReactNode }) {
	if (!date) return <span className="text-muted-foreground text-meta">-</span>;
	return (
		<span className="text-muted-foreground text-meta flex items-center gap-1.5 whitespace-nowrap tabular-nums">
			{icon}
			{formatDateTime(date)}
		</span>
	);
}

const getStatusConfig = (status: string) => {
	switch (status) {
		case "finished":
			return { variant: "success" as const, label: "Selesai" };
		case "ongoing":
			return { variant: "warning" as const, label: "Berlangsung" };
		default:
			return { variant: "outline" as const, label: "Belum mulai" };
	}
};

export const TryoutAttemptsTab = ({ subtests }: TryoutAttemptsTabProps) => {
	const { tryoutId: id } = useParams({ from: "/admin/tryouts/$tryoutId/" });
	const {
		after,
		before,
		limit = 10,
		search,
		status,
		user: openUserId,
	} = useSearch({ from: "/admin/tryouts/$tryoutId/" });
	const navigate = useNavigate({ from: "/admin/tryouts/$tryoutId/" });
	const { session } = useRouteContext({ from: "/admin" });
	const canOpenUsers = session?.user?.role === ROLES.SUPER_ADMIN;

	const { data, isPending, isPlaceholderData, isLoadingError, error, refetch } = useQuery(
		orpc.admin.tryout.attempts.list.queryOptions({
			input: {
				id: Number(id),
				after,
				before,
				limit,
				search,
				status,
			},
			placeholderData: keepPreviousData,
		}),
	);

	const pageInfo = data?.pageInfo;
	const tableColumnCount = 7 + subtests.length;

	const { handleNext, handlePrevious } = usePaginationNavigation(navigate, isPlaceholderData ? undefined : pageInfo, {
		tab: "attempts",
		limit,
		search,
		status,
	});
	const setFilters = (changes: { search?: string; status?: AttemptStatusFilter }) =>
		void navigate({
			search: (previous) => ({ ...previous, after: undefined, before: undefined, ...changes }),
			resetScroll: false,
		});
	const handleReset = search || status ? () => setFilters({ search: undefined, status: undefined }) : undefined;

	return (
		<AdminSection
			className="gap-6"
			title={
				<span className="flex items-center gap-2">
					<UserIcon className="size-4" />
					Daftar percobaan
				</span>
			}
			description="Riwayat pengerjaan tryout oleh peserta"
			actions={<ExportAttemptsButton tryoutId={Number(id)} />}
		>
			<SearchInput
				value={search ?? ""}
				onChange={(value) => setFilters({ search: value || undefined })}
				onBlur={({ target }) => {
					// A search still waiting would land in history after a dialog opened from the list.
					if (target.value !== (search ?? "")) setFilters({ search: target.value || undefined });
				}}
				placeholder="Cari nama atau email..."
				onReset={handleReset}
				filters={
					<FilterMenu
						fields={[
							{
								key: "status",
								label: "Status",
								value: status ?? "all",
								onValueChange: (value) =>
									setFilters({ status: AttemptStatusFilterSchema.allows(value) ? value : undefined }),
								options: ATTEMPT_STATUS_FILTERS.map((value) => ({ value, label: getStatusConfig(value).label })),
							},
						]}
					/>
				}
			/>

			<AdminTableRoot className="admin-tables-comfortable">
				<AdminTable>
					<AdminTableHeader>
						<AdminTableHead className="w-20">Peringkat</AdminTableHead>
						<AdminTableHead>Peserta</AdminTableHead>
						<AdminTableHead className="w-28">Status</AdminTableHead>
						<AdminTableHead className="w-24">Skor</AdminTableHead>
						<AdminTableHead className="w-32">Jawaban</AdminTableHead>
						{subtests.map((subtest) => (
							<AdminTableHead key={subtest.id} className="min-w-28">
								{subtest.name}
							</AdminTableHead>
						))}
						<AdminTableHead className="min-w-44">Mulai</AdminTableHead>
						<AdminTableHead className="min-w-44">Selesai</AdminTableHead>
					</AdminTableHeader>
					<AdminTableBody
						columns={tableColumnCount}
						isPlaceholderData={isPlaceholderData}
						isError={isLoadingError}
						error={error}
						onRetry={refetch}
						isEmpty={data?.items.length === 0}
						emptyIcon={<UserIcon />}
						emptyMessage={handleReset ? "Tidak ada percobaan yang cocok" : "Belum ada percobaan"}
						emptyDescription={
							handleReset ? "Coba kata kunci atau status lain." : "Belum ada peserta yang mengerjakan tryout ini."
						}
						onResetFilters={handleReset}
					>
						{isPending ? (
							<TableSkeleton columns={tableColumnCount} />
						) : (
							data?.items.map(({ attempt, user, subtestAttempts }) => {
								const statusConfig = getStatusConfig(attempt.status);
								const startedAt = attempt.startedAt ? new Date(attempt.startedAt) : null;
								const completedAt = attempt.completedAt ? new Date(attempt.completedAt) : null;
								const subtestScoreMap = new Map(
									subtestAttempts.map((subtestAttempt) => [subtestAttempt.subtestId, subtestAttempt.score]),
								);

								return (
									<AdminTableRow key={attempt.id}>
										<AdminTableCell>
											{attempt.rank === null || attempt.rank === undefined ? (
												<span className="text-muted-foreground text-meta">-</span>
											) : (
												<span className="text-foreground flex h-7 w-fit min-w-7 items-center justify-center rounded-full bg-neutral-200/60 px-1.5 text-xs font-semibold tabular-nums">
													{formatCount(attempt.rank)}
												</span>
											)}
										</AdminTableCell>
										<AdminTableCell>
											<div className="flex min-w-0 items-center gap-2.5">
												<span
													aria-hidden
													className="bg-primary-100 text-primary-600 flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold uppercase"
												>
													{user.name.trim().charAt(0)}
												</span>
												<TableRowStack
													title={
														canOpenUsers ? (
															<Link
																to="/admin/users/$userId"
																params={{ userId: user.id }}
																onClick={(event) =>
																	openInDialog(
																		event,
																		() =>
																			void navigate({
																				search: (previous) => ({ ...previous, user: user.id }),
																				resetScroll: false,
																			}),
																	)
																}
																className={tableRowLinkClass}
															>
																{user.name}
															</Link>
														) : (
															user.name
														)
													}
													subtitle={<span className="truncate">{user.email}</span>}
												/>
											</div>
										</AdminTableCell>

										<AdminTableCell>
											<Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
										</AdminTableCell>

										<AdminTableCell>
											<div className="flex items-center gap-1.5">
												<ChartBarIcon className="text-muted-foreground size-3.5" />
												<span
													className={cn(
														"text-row-title tabular-nums",
														attempt.score === null || attempt.score === undefined
															? "text-muted-foreground"
															: "text-foreground",
													)}
												>
													{attempt.score === null || attempt.score === undefined ? "-" : formatCount(attempt.score)}
												</span>
											</div>
										</AdminTableCell>

										<AdminTableCell>
											<Button
												variant="outline"
												size="xs"
												className="relative z-10"
												aria-label={`Lihat jawaban ${user.name}`}
												onClick={() =>
													void navigate({
														search: (previous) => ({ ...previous, attempt: attempt.id }),
														resetScroll: false,
													})
												}
											>
												Lihat jawaban
											</Button>
										</AdminTableCell>

										{subtests.map((subtest) => {
											const subtestScore = subtestScoreMap.get(subtest.id);
											return (
												<AdminTableCell key={subtest.id}>
													<span
														className={cn(
															"text-row-title tabular-nums",
															subtestScore === null || subtestScore === undefined
																? "text-muted-foreground"
																: "text-foreground",
														)}
													>
														{subtestScore === null || subtestScore === undefined ? "-" : formatCount(subtestScore)}
													</span>
												</AdminTableCell>
											);
										})}

										<AdminTableCell>
											<AttemptDate date={startedAt} icon={<CalendarBlankIcon className="size-3.5" />} />
										</AdminTableCell>
										<AdminTableCell>
											<AttemptDate date={completedAt} icon={<TimerIcon className="size-3.5" />} />
										</AdminTableCell>
									</AdminTableRow>
								);
							})
						)}
					</AdminTableBody>
				</AdminTable>
			</AdminTableRoot>

			<PaginationButtons pageInfo={pageInfo} onPrevious={handlePrevious} onNext={handleNext} align="center" />

			<AttemptAnswersDialog />
			{canOpenUsers && (
				<UserDetailDialog
					openId={openUserId}
					clear={(ignoreBlocker) =>
						navigate({
							search: (previous) => ({ ...previous, user: undefined }),
							replace: true,
							resetScroll: false,
							ignoreBlocker,
						})
					}
				/>
			)}
		</AdminSection>
	);
};
