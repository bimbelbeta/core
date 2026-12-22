import { CalendarBlankIcon, ChartBarIcon, TimerIcon, UserIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import { useState } from "react";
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
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { TableSkeleton } from "@/components/ui/table-skeleton";
import { formatDateTime } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";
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
			return { variant: "outline" as const, label: "Belum Mulai" };
	}
};

export const TryoutAttemptsTab = ({ subtests }: TryoutAttemptsTabProps) => {
	const { tryoutId: id } = useParams({ from: "/admin/tryouts/$tryoutId/" });

	const [after, setAfter] = useState<string | undefined>();
	const [before, setBefore] = useState<string | undefined>();

	const { data, isPending, isLoadingError, error, refetch } = useQuery(
		orpc.admin.tryout.attempts.list.queryOptions({
			input: {
				id: Number(id),
				after,
				before,
				limit: 10,
			},
		}),
	);

	const pageInfo = data?.pageInfo;
	const tableColumnCount = 6 + subtests.length;

	const handleNext = () => {
		if (!pageInfo?.endCursor) return;
		setAfter(pageInfo.endCursor);
		setBefore(undefined);
	};

	const handlePrevious = () => {
		if (!pageInfo?.startCursor) return;
		setBefore(pageInfo.startCursor);
		setAfter(undefined);
	};

	const isEmpty = !isPending && data?.items.length === 0;

	return (
		<AdminSection
			className="gap-6"
			title={
				<span className="flex items-center gap-2">
					<UserIcon className="size-4" />
					Daftar Percobaan
				</span>
			}
			description="Riwayat pengerjaan tryout oleh peserta"
			actions={<ExportAttemptsButton tryoutId={Number(id)} />}
		>
			{isEmpty ? (
				<AdminTableRoot>
					<Empty className="min-h-48">
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<UserIcon />
							</EmptyMedia>
							<EmptyTitle>Belum ada percobaan</EmptyTitle>
							<EmptyDescription>
								Belum ada peserta yang mengerjakan tryout ini. Bagikan kode akses agar peserta bisa mulai.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				</AdminTableRoot>
			) : (
				<AdminTableRoot className="admin-tables-comfortable">
					<AdminTable>
						<AdminTableHeader>
							<AdminTableHead className="w-20">Peringkat</AdminTableHead>
							<AdminTableHead>User</AdminTableHead>
							<AdminTableHead className="w-28">Status</AdminTableHead>
							<AdminTableHead className="w-24">Skor</AdminTableHead>
							{subtests.map((subtest) => (
								<AdminTableHead key={subtest.id} className="min-w-28">
									{subtest.name}
								</AdminTableHead>
							))}
							<AdminTableHead className="min-w-44">Mulai</AdminTableHead>
							<AdminTableHead className="min-w-44">Selesai</AdminTableHead>
						</AdminTableHeader>
						<AdminTableBody columns={tableColumnCount} isError={isLoadingError} error={error} onRetry={refetch}>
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
													<span className="text-foreground flex size-7 items-center justify-center rounded-full bg-neutral-200/60 text-xs font-semibold tabular-nums">
														{attempt.rank === null ? "–" : formatCount(attempt.rank)}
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
															<Link
																to="/admin/users/$userId"
																params={{ userId: user.id }}
																className={tableRowLinkClass}
															>
																{user.name}
															</Link>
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
														{attempt.score ?? "-"}
													</span>
												</div>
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
															{subtestScore ?? "-"}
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
			)}

			<PaginationButtons pageInfo={pageInfo} onPrevious={handlePrevious} onNext={handleNext} align="center" />
		</AdminSection>
	);
};
