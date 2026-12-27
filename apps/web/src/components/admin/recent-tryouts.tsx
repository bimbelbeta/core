import { CaretRightIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AdminStatusLabel } from "@/components/admin/admin-status";
import {
	AdminTable,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { Button } from "@/components/ui/button";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { Typography } from "@/components/ui/typography";
import { formatDateMedium } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";

export function RecentTryouts() {
	const { data, isLoading, isLoadingError, error, refetch } = useQuery(orpc.admin.dashboard.stats.queryOptions());
	const tryouts = data?.recentTryouts ?? [];

	return (
		<section>
			<header className="flex min-h-8 flex-wrap items-center justify-between gap-3 pb-3">
				<Typography variant="subtitle4" as="h2">
					Tryout terbaru
				</Typography>
				<Button variant="ghost-muted" size="xs" render={<Link to="/admin/tryouts" />}>
					Lihat semua tryout
					<CaretRightIcon className="size-3" />
				</Button>
			</header>

			<AdminTableRoot>
				<AdminTable>
					<AdminTableHeader>
						<AdminTableHead>Judul</AdminTableHead>
						<AdminTableHead className="w-28">Status</AdminTableHead>
						<AdminTableHead className="hidden w-32 sm:table-cell">Diperbarui</AdminTableHead>
						<AdminTableHead className="hidden w-10 sm:table-cell">
							<span className="sr-only">Buka</span>
						</AdminTableHead>
					</AdminTableHeader>
					<AdminTableBody
						loadingRows={6}
						isLoading={isLoading}
						isError={isLoadingError}
						error={error}
						onRetry={refetch}
						isEmpty={!isLoading && tryouts.length === 0}
						emptyMessage="Belum ada tryout"
						emptyAction={
							<Button size="xs" render={<Link to="/admin/tryouts" />}>
								Buka daftar tryout
							</Button>
						}
						columns={4}
					>
						{tryouts.map((tryout) => (
							<AdminTableRow key={tryout.id}>
								<AdminTableCell className="w-full max-w-0">
									<TableRowStack
										title={
											<Link
												to="/admin/tryouts/$tryoutId"
												params={{ tryoutId: tryout.id.toString() }}
												className={tableRowLinkClass}
											>
												{tryout.title}
											</Link>
										}
										subtitle={
											<span className="tabular-nums">
												{SUBJECT_CATEGORY_LABELS[tryout.category]}
												<span aria-hidden> · </span>
												{formatCount(tryout.subtestCount)} subtest
												<span aria-hidden> · </span>
												{formatCount(tryout.attemptCount)} percobaan
											</span>
										}
									/>
								</AdminTableCell>
								<AdminTableCell>
									<AdminStatusLabel status={tryout.status} />
								</AdminTableCell>
								<AdminTableCell variant="muted" className="hidden whitespace-nowrap sm:table-cell">
									{tryout.updatedAt ? formatDateMedium(new Date(tryout.updatedAt)) : "—"}
								</AdminTableCell>
								<AdminTableCell variant="muted" className="hidden sm:table-cell">
									<CaretRightIcon className="size-3.5" />
								</AdminTableCell>
							</AdminTableRow>
						))}
					</AdminTableBody>
				</AdminTable>
			</AdminTableRoot>
		</section>
	);
}
