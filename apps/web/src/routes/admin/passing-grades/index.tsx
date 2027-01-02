import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminPageContent, AdminPageHeader, AdminPageRoot } from "@/components/admin/admin-page";
import {
	AdminDeleteConfirm,
	AdminRowActions,
	AdminRowDeleteItem,
	AdminRowLinkItem,
} from "@/components/admin/admin-row-actions";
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
import { adminTableState } from "@/components/admin/admin-table-state";
import { UniversityLogo } from "@/components/shared/university-logo";
import { Button } from "@/components/ui/button";
import { FilterMenu } from "@/components/ui/filter-menu";
import { SearchInput } from "@/components/ui/search-input";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { Typography } from "@/components/ui/typography";
import { useListSearch } from "@/hooks/use-list-search";
import { formatDateMedium } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import type { PaginationSearchParams } from "@/lib/search-params";
import { parseOptionalBoolean, parseOptionalString, parsePaginationSearch } from "@/lib/search-params";
import { AddUniversityDialog } from "./-components/add-university-dialog";

interface PassingGradesSearchParams extends PaginationSearchParams {
	search?: string;
	isActive?: boolean;
}

export const Route = createFileRoute("/admin/passing-grades/")({
	staticData: { breadcrumb: "Passing grade" },
	component: RouteComponent,
	validateSearch: (rawSearch: Record<string, unknown>): PassingGradesSearchParams => ({
		...parsePaginationSearch(rawSearch),
		search: parseOptionalString(rawSearch.search),
		isActive: parseOptionalBoolean(rawSearch.isActive),
	}),
});

function RouteComponent() {
	const navigate = Route.useNavigate();
	const { after, before, limit = 10, search, isActive } = Route.useSearch();

	const universities = useQuery(
		orpc.admin.university.universities.list.queryOptions({
			input: {
				after,
				before,
				limit,
				search: search ?? undefined,
				isActive,
			},
			placeholderData: keepPreviousData,
		}),
	);

	const queryClient = useQueryClient();
	const { data, isPlaceholderData, refetch } = universities;
	const pageInfo = data?.pageInfo;

	const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
	const [deletingUniversity, setDeletingUniversity] = useState<{
		id: number;
		name: string;
		programCount: number;
	} | null>(null);

	const deleteUniversity = useMutation(
		orpc.admin.university.universities.remove.mutationOptions({
			onSuccess: async () => {
				await queryClient.invalidateQueries({ queryKey: orpc.admin.university.key() });
				setDeletingUniversity(null);
			},
		}),
	);

	const {
		setFilter,
		reset: handleReset,
		handleNext,
		handlePrevious,
	} = useListSearch(navigate, { search, isActive }, limit, isPlaceholderData ? undefined : pageInfo);
	const handleSearch = (value: string) => setFilter("search", value);
	const handleStatusChange = (value: string) => setFilter("isActive", value === "all" ? undefined : value === "true");
	const hasFilters = Boolean(search || isActive !== undefined);

	return (
		<AdminPageRoot>
			<AdminPageHeader
				actions={
					<AddUniversityDialog
						open={isAddDialogOpen}
						onOpenChange={setIsAddDialogOpen}
						onSuccess={async () => {
							await refetch();
						}}
					/>
				}
			>
				<Typography variant="page">Passing grade</Typography>
			</AdminPageHeader>

			<AdminPageContent>
				<SearchInput
					value={search ?? ""}
					onChange={handleSearch}
					placeholder="Cari universitas..."
					onReset={search || isActive !== undefined ? handleReset : undefined}
					filters={
						<FilterMenu
							fields={[
								{
									key: "status",
									label: "Status",
									value: isActive === undefined ? "all" : isActive ? "true" : "false",
									onValueChange: handleStatusChange,
									options: [
										{ value: "true", label: <AdminStatusLabel status="active" /> },
										{ value: "false", label: <AdminStatusLabel status="inactive" /> },
									],
								},
							]}
						/>
					}
				/>

				<AdminTableRoot>
					<AdminTable className="table-fixed">
						<AdminTableHeader>
							<AdminTableHead>Universitas</AdminTableHead>
							<AdminTableHead className="hidden w-1/10 text-right lg:table-cell">Program</AdminTableHead>
							<AdminTableHead className="hidden w-13/100 text-right lg:table-cell">Skor</AdminTableHead>
							<AdminTableHead className="w-1/4 lg:w-13/100">Status</AdminTableHead>
							<AdminTableHead className="hidden w-11/50 text-right lg:table-cell">Diperbarui</AdminTableHead>
							<AdminTableActionsHead />
						</AdminTableHeader>
						<AdminTableBody
							{...adminTableState(universities)}
							columns={6}
							emptyMessage={hasFilters ? "Tidak ada universitas yang cocok dengan filter ini" : "Belum ada universitas"}
							emptyAction={
								!hasFilters && (
									<Button size="xs" onClick={() => setIsAddDialogOpen(true)}>
										Tambah universitas
									</Button>
								)
							}
							onResetFilters={hasFilters ? handleReset : undefined}
						>
							{data?.items.map((uni) => (
								<AdminTableRow key={uni.id}>
									<AdminTableCell>
										<div className="flex min-w-0 items-center gap-3">
											<UniversityLogo logo={uni.logo} />
											<TableRowStack
												title={
													<Link
														to="/admin/passing-grades/$universityId"
														params={{ universityId: uni.id.toString() }}
														className={tableRowLinkClass}
													>
														{uni.name}
													</Link>
												}
												subtitle={
													<span className="truncate">
														{uni.location ?? "Lokasi belum diisi"}
														<span className="tabular-nums lg:hidden"> · {formatCount(uni.programCount)} program</span>
													</span>
												}
											/>
										</div>
									</AdminTableCell>
									<AdminTableCell className="hidden text-right lg:table-cell">
										<span className="tabular-nums">{formatCount(uni.programCount)}</span>
									</AdminTableCell>
									<AdminTableCell className="hidden text-right lg:table-cell">
										<span className="tabular-nums">
											{uni.scoreMin !== null && uni.scoreMax !== null
												? uni.scoreMin === uni.scoreMax
													? `${uni.scoreMin}`
													: `${uni.scoreMin}–${uni.scoreMax}`
												: "—"}
										</span>
									</AdminTableCell>
									<AdminTableCell>
										<AdminStatusLabel status={uni.isActive ? "active" : "inactive"} />
									</AdminTableCell>
									<AdminTableCell variant="muted" className="hidden text-right whitespace-nowrap lg:table-cell">
										{uni.updatedAt ? formatDateMedium(new Date(uni.updatedAt)) : "—"}
									</AdminTableCell>
									<AdminTableActionsCell>
										<AdminRowActions label={`Aksi untuk ${uni.name}`}>
											<AdminRowLinkItem
												render={
													<Link to="/admin/passing-grades/$universityId" params={{ universityId: uni.id.toString() }} />
												}
											>
												Buka universitas
											</AdminRowLinkItem>
											<AdminRowDeleteItem
												onSelect={() =>
													setDeletingUniversity({
														id: uni.id,
														name: uni.name,
														programCount: uni.programCount,
													})
												}
											>
												Hapus universitas
											</AdminRowDeleteItem>
										</AdminRowActions>
									</AdminTableActionsCell>
								</AdminTableRow>
							))}
						</AdminTableBody>
					</AdminTable>

					<AdminTablePagination pageInfo={pageInfo} onPrevious={handlePrevious} onNext={handleNext} />
				</AdminTableRoot>
			</AdminPageContent>

			<AdminDeleteConfirm
				open={deletingUniversity !== null}
				onOpenChange={(open) => {
					if (!open) setDeletingUniversity(null);
				}}
				title={deletingUniversity ? `Hapus “${deletingUniversity.name}”?` : "Hapus universitas?"}
				description={
					deletingUniversity && deletingUniversity.programCount > 0
						? `Menghapus universitas ini juga menghapus ${formatCount(deletingUniversity.programCount)} program studi tertaut dan semua data passing grade tahunannya secara permanen. Tindakan ini tidak dapat dibatalkan.`
						: "Universitas ini akan dihapus secara permanen beserta semua data passing grade yang terkait. Tindakan ini tidak dapat dibatalkan."
				}
				confirmLabel="Hapus universitas"
				onConfirm={async () => {
					if (deletingUniversity) await deleteUniversity.mutateAsync({ id: deletingUniversity.id });
				}}
			/>
		</AdminPageRoot>
	);
}
