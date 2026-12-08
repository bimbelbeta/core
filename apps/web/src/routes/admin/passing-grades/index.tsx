import { PaginationInputSchema } from "@bimbelbeta/contract/common/pagination";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type } from "arktype";
import { useState } from "react";
import {
	AdminPageContent,
	AdminPageHeader,
	AdminPageHeaderActions,
	AdminPageHeaderContent,
	AdminPageRoot,
} from "@/components/admin/admin-page";
import { AdminRowActions } from "@/components/admin/admin-row-actions";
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
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { Typography } from "@/components/ui/typography";
import { useListSearch } from "@/hooks/use-list-search";
import { formatDateMedium } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import { AddUniversityDialog } from "./-components/add-university-dialog";

const searchSchema = type({
	"...": PaginationInputSchema,
	"search?": "string",
	"isActive?": "boolean",
});

export const Route = createFileRoute("/admin/passing-grades/")({
	staticData: { breadcrumb: "Passing grade" },
	component: RouteComponent,
	validateSearch: searchSchema,
});

function RouteComponent() {
	const navigate = Route.useNavigate();
	const { after, before, limit = 10, search, isActive } = Route.useSearch();

	const { data, isLoading, refetch } = useQuery(
		orpc.admin.university.universities.list.queryOptions({
			input: {
				after,
				before,
				limit,
				search: search ?? undefined,
				isActive,
			},
		}),
	);

	const pageInfo = data?.pageInfo;

	const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

	const {
		setFilter,
		reset: handleReset,
		handleNext,
		handlePrevious,
	} = useListSearch(navigate, { search, isActive }, limit, pageInfo);
	const handleSearch = (value: string) => setFilter("search", value);
	const handleStatusChange = (value: string) => setFilter("isActive", value === "all" ? undefined : value === "true");

	return (
		<AdminPageRoot>
			<AdminPageHeader>
				<AdminPageHeaderContent>
					<Typography variant="title">Passing grade</Typography>
				</AdminPageHeaderContent>
				<AdminPageHeaderActions>
					<AddUniversityDialog
						open={isAddDialogOpen}
						onOpenChange={setIsAddDialogOpen}
						onSuccess={() => {
							refetch();
						}}
					/>
				</AdminPageHeaderActions>
			</AdminPageHeader>

			<AdminPageContent>
				<AdminTableToolbar
					searchValue={search ?? ""}
					onSearchChange={handleSearch}
					searchPlaceholder="Cari universitas..."
					onReset={search || isActive !== undefined ? handleReset : undefined}
				>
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
				</AdminTableToolbar>

				<AdminTableRoot>
					<AdminTable className="table-fixed">
						<AdminTableHeader>
							<AdminTableHead className="w-9/25">Universitas</AdminTableHead>
							<AdminTableHead className="w-1/10 text-right">Prodi</AdminTableHead>
							<AdminTableHead className="hidden w-13/100 text-right sm:table-cell">Skor</AdminTableHead>
							<AdminTableHead className="w-13/100">Status</AdminTableHead>
							<AdminTableHead className="hidden w-11/50 text-right sm:table-cell">Diperbarui</AdminTableHead>
							<AdminTableHead className="w-3/50 text-right">
								<span className="sr-only">Aksi</span>
							</AdminTableHead>
						</AdminTableHeader>
						<AdminTableBody
							isLoading={isLoading}
							isEmpty={!isLoading && data?.items.length === 0}
							columns={6}
							emptyMessage={
								search ? "Tidak ada universitas yang cocok dengan pencarian ini." : "Belum ada universitas."
							}
							emptyAction={
								search ? (
									<Button variant="outline" size="xs" onClick={handleReset}>
										Hapus filter
									</Button>
								) : undefined
							}
						>
							{data?.items.map((uni) => (
								<AdminTableRow key={uni.id}>
									<AdminTableCell>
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
											subtitle={<span className="truncate">{uni.location ?? "Lokasi belum diisi"}</span>}
										/>
									</AdminTableCell>
									<AdminTableCell className="text-right">
										<span className="tabular-nums">{uni.programCount}</span>
									</AdminTableCell>
									<AdminTableCell className="hidden text-right sm:table-cell">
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
									<AdminTableCell variant="muted" className="hidden text-right whitespace-nowrap sm:table-cell">
										{uni.updatedAt ? formatDateMedium(new Date(uni.updatedAt)) : "—"}
									</AdminTableCell>
									<AdminTableCell className="relative z-10 text-right">
										<AdminRowActions label={`Aksi untuk ${uni.name}`}>
											<DropdownMenuItem asChild>
												<Link to="/admin/passing-grades/$universityId" params={{ universityId: uni.id.toString() }}>
													<ArrowSquareOutIcon className="size-4" /> Buka detail
												</Link>
											</DropdownMenuItem>
										</AdminRowActions>
									</AdminTableCell>
								</AdminTableRow>
							))}
						</AdminTableBody>
					</AdminTable>

					{data && (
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
