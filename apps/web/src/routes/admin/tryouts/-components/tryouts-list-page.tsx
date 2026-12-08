import { TRYOUT_STATUSES } from "@bimbelbeta/contract/common/enums";
import { Link } from "@tanstack/react-router";
import {
	AdminPageContent,
	AdminPageHeader,
	AdminPageHeaderActions,
	AdminPageHeaderContent,
	AdminPageRoot,
} from "@/components/admin/admin-page";
import { AdminDeleteConfirm, AdminRowActions, AdminRowDeleteItem } from "@/components/admin/admin-row-actions";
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
import { AdminTablePagination, AdminTableToolbar } from "@/components/admin/admin-table-toolbar";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { FilterMenu } from "@/components/ui/filter-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { Typography } from "@/components/ui/typography";
import { formatDateMedium } from "@/lib/format-date";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { useTryoutsList } from "../-hooks/use-tryouts-list";
import { AddTryoutDialog } from "./add-tryout-dialog";

export function TryoutsListPage() {
	const {
		category,
		status,
		sort,
		searchInput,
		isAddDialogOpen,
		setIsAddDialogOpen,
		deleteDialogOpen,
		setDeleteDialogOpen,
		data,
		isLoading,
		isError,
		refetch,
		pageInfo,
		handleSearch,
		handleCategoryChange,
		handleStatusChange,
		handleSortChange,
		handleReset,
		handleNext,
		handlePrevious,
		handleDelete,
		isDeleting,
	} = useTryoutsList();

	const hasFilters = Boolean(searchInput || category || status);

	return (
		<AdminPageRoot>
			<AdminPageHeader>
				<AdminPageHeaderContent>
					<Typography variant="title">Tryout</Typography>
				</AdminPageHeaderContent>
				<AdminPageHeaderActions>
					<AddTryoutDialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} onSuccess={() => refetch()} />
				</AdminPageHeaderActions>
			</AdminPageHeader>

			<AdminPageContent>
				<AdminTableToolbar
					searchValue={searchInput}
					onSearchChange={handleSearch}
					searchPlaceholder="Cari tryout..."
					onReset={hasFilters ? handleReset : undefined}
					trailing={
						<Select value={sort ?? "terbaru"} onValueChange={handleSortChange}>
							<SelectTrigger className="w-full sm:w-44" aria-label="Urutkan tryout">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="terbaru">Terbaru</SelectItem>
								<SelectItem value="terlama">Terlama</SelectItem>
							</SelectContent>
						</Select>
					}
				>
					<FilterMenu
						fields={[
							{
								key: "category",
								label: "Kategori",
								value: category ?? "all",
								onValueChange: handleCategoryChange,
								options: Object.entries(SUBJECT_CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
							},
							{
								key: "status",
								label: "Status",
								value: status ?? "all",
								onValueChange: handleStatusChange,
								options: TRYOUT_STATUSES.map((value) => ({ value, label: <AdminStatusLabel status={value} /> })),
							},
						]}
					/>
				</AdminTableToolbar>

				<AdminTableRoot>
					<AdminTable className="table-fixed">
						<AdminTableHeader>
							<AdminTableHead className="w-9/25">Tryout</AdminTableHead>
							<AdminTableHead className="w-4/25">Status</AdminTableHead>
							<AdminTableHead className="hidden w-21/50 text-right sm:table-cell">Diperbarui</AdminTableHead>
							<AdminTableHead className="w-3/50 text-right">
								<span className="sr-only">Aksi</span>
							</AdminTableHead>
						</AdminTableHeader>
						<AdminTableBody
							isLoading={isLoading}
							isError={isError}
							onRetry={() => refetch()}
							isEmpty={!isLoading && !isError && data?.items.length === 0}
							emptyMessage={hasFilters ? "Tidak ada tryout yang cocok dengan filter ini." : "Belum ada tryout."}
							emptyAction={
								hasFilters ? (
									<Button variant="outline" size="xs" onClick={handleReset}>
										Hapus filter
									</Button>
								) : (
									<Button size="xs" onClick={() => setIsAddDialogOpen(true)}>
										Tambah tryout
									</Button>
								)
							}
							columns={4}
						>
							{data?.items.map((tryout) => (
								<AdminTableRow key={tryout.id}>
									<AdminTableCell>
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
												<>
													<span>{SUBJECT_CATEGORY_LABELS[tryout.category]}</span>
													<span>· {tryout.subtestCount} subtest</span>
													<span>· {tryout.attemptCount} percobaan</span>
												</>
											}
										/>
									</AdminTableCell>
									<AdminTableCell>
										<AdminStatusLabel status={tryout.status} />
									</AdminTableCell>
									<AdminTableCell variant="muted" className="hidden text-right whitespace-nowrap sm:table-cell">
										{tryout.updatedAt ? formatDateMedium(new Date(tryout.updatedAt)) : "—"}
									</AdminTableCell>
									<AdminTableCell className="relative z-10 text-right">
										<AdminRowActions label={`Aksi untuk ${tryout.title}`}>
											<DropdownMenuItem asChild>
												<Link to="/admin/tryouts/$tryoutId" params={{ tryoutId: tryout.id.toString() }}>
													Buka tryout
												</Link>
											</DropdownMenuItem>
											<AdminRowDeleteItem onSelect={() => setDeleteDialogOpen(tryout.id)}>
												Hapus tryout
											</AdminRowDeleteItem>
										</AdminRowActions>
										<AdminDeleteConfirm
											open={deleteDialogOpen === tryout.id}
											onOpenChange={(open) => setDeleteDialogOpen(open ? tryout.id : null)}
											title="Hapus Tryout"
											description={`Apakah Anda yakin ingin menghapus tryout "${tryout.title}"? Tindakan ini tidak dapat dibatalkan.`}
											isPending={isDeleting}
											onConfirm={() => handleDelete(tryout.id)}
										/>
									</AdminTableCell>
								</AdminTableRow>
							))}
						</AdminTableBody>
					</AdminTable>

					{data && pageInfo?.totalCount !== undefined && (
						<AdminTablePagination
							onPrevious={handlePrevious}
							onNext={handleNext}
							hasPrevious={!!pageInfo?.hasPreviousPage}
							hasNext={!!pageInfo?.hasNextPage}
							totalCount={pageInfo?.totalCount}
						/>
					)}
				</AdminTableRoot>
			</AdminPageContent>
		</AdminPageRoot>
	);
}
