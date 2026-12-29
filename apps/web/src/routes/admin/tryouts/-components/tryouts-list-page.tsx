import { TRYOUT_STATUSES } from "@bimbelbeta/contract/common/enums";
import { ArrowsDownUpIcon, CopyIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { AdminPageContent, AdminPageHeader, AdminPageRoot } from "@/components/admin/admin-page";
import { AdminRowActions, AdminRowDeleteItem, AdminRowLinkItem } from "@/components/admin/admin-row-actions";
import { AdminStatusLabel } from "@/components/admin/admin-status";
import {
	AdminTable,
	AdminTableActionsCell,
	AdminTableActionsHead,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { AdminTablePagination } from "@/components/admin/admin-table-pagination";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { FilterMenu } from "@/components/ui/filter-menu";
import { SearchInput } from "@/components/ui/search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { Typography } from "@/components/ui/typography";
import { formatDateMedium } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { useTryoutsList } from "../-hooks/use-tryouts-list";
import { AddTryoutDialog } from "./add-tryout-dialog";
import { DeleteTryoutDialog } from "./delete-tryout-dialog";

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
		tableState,
		refetch,
		pageInfo,
		handleSearch,
		handleCategoryChange,
		handleStatusChange,
		handleSortChange,
		handleReset,
		handleNext,
		handlePrevious,
		handleDuplicate,
		isDuplicating,
		duplicateError,
		duplicatedId,
	} = useTryoutsList();

	const hasFilters = Boolean(searchInput || category || status);

	return (
		<AdminPageRoot>
			<AdminPageHeader
				actions={
					<AddTryoutDialog
						open={isAddDialogOpen}
						onOpenChange={setIsAddDialogOpen}
						onSuccess={async () => {
							await refetch();
						}}
					/>
				}
			>
				<Typography variant="page">Tryout</Typography>
			</AdminPageHeader>

			<AdminPageContent>
				<SearchInput
					value={searchInput}
					onChange={handleSearch}
					placeholder="Cari tryout..."
					onReset={hasFilters ? handleReset : undefined}
					filters={
						<>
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
							<Select value={sort ?? "terbaru"} onValueChange={handleSortChange}>
								<SelectTrigger variant="segment" aria-label="Urutkan tryout">
									<span className="flex min-w-0 items-center gap-2">
										<ArrowsDownUpIcon className="text-foreground shrink-0" />
										<span className="max-sm:hidden">
											<SelectValue />
										</span>
									</span>
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="terbaru">Terbaru</SelectItem>
									<SelectItem value="terlama">Terlama</SelectItem>
								</SelectContent>
							</Select>
						</>
					}
				/>

				<AdminTableRoot>
					<AdminTable className="table-fixed">
						<AdminTableHeader>
							<AdminTableHead>Tryout</AdminTableHead>
							<AdminTableHead className="w-1/4 lg:w-4/25">Status</AdminTableHead>
							<AdminTableHead className="hidden w-21/50 text-right lg:table-cell">Diperbarui</AdminTableHead>
							<AdminTableActionsHead />
						</AdminTableHeader>
						<AdminTableBody
							{...tableState}
							emptyMessage={hasFilters ? "Tidak ada tryout yang cocok dengan filter ini" : "Belum ada tryout"}
							onResetFilters={hasFilters ? handleReset : undefined}
							emptyAction={
								<Button size="xs" onClick={() => setIsAddDialogOpen(true)}>
									Tambah tryout
								</Button>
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
												duplicateError && duplicatedId === tryout.id ? (
													<ActionError error={duplicateError} className="whitespace-normal" />
												) : (
													<span className="tabular-nums">
														<span>{SUBJECT_CATEGORY_LABELS[tryout.category]}</span>
														<span> · {formatCount(tryout.subtestCount)} subtest</span>
														<span> · {formatCount(tryout.attemptCount)} percobaan</span>
													</span>
												)
											}
										/>
									</AdminTableCell>
									<AdminTableCell>
										<AdminStatusLabel status={tryout.status} />
									</AdminTableCell>
									<AdminTableCell variant="muted" className="hidden text-right whitespace-nowrap lg:table-cell">
										{tryout.updatedAt ? formatDateMedium(new Date(tryout.updatedAt)) : "—"}
									</AdminTableCell>
									<AdminTableActionsCell>
										<AdminRowActions label={`Aksi untuk ${tryout.title}`}>
											<AdminRowLinkItem
												render={<Link to="/admin/tryouts/$tryoutId" params={{ tryoutId: tryout.id.toString() }} />}
											>
												Buka tryout
											</AdminRowLinkItem>
											<DropdownMenuItem disabled={isDuplicating} onSelect={() => handleDuplicate(tryout.id)}>
												<CopyIcon className="size-4" /> Duplikat tryout
											</DropdownMenuItem>
											<AdminRowDeleteItem onSelect={() => setDeleteDialogOpen(tryout.id)}>
												Hapus tryout
											</AdminRowDeleteItem>
										</AdminRowActions>
										<DeleteTryoutDialog
											tryout={tryout}
											open={deleteDialogOpen === tryout.id}
											onOpenChange={(open) => setDeleteDialogOpen(open ? tryout.id : null)}
										/>
									</AdminTableActionsCell>
								</AdminTableRow>
							))}
						</AdminTableBody>
					</AdminTable>

					<AdminTablePagination pageInfo={pageInfo} onPrevious={handlePrevious} onNext={handleNext} />
				</AdminTableRoot>
			</AdminPageContent>
		</AdminPageRoot>
	);
}
