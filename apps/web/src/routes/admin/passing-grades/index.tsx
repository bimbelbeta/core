import { PaginationInputSchema } from "@bimbelbeta/contract/common/pagination";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type } from "arktype";
import { useState } from "react";
import { AdminPageContent, AdminPageHeader, AdminPageRoot } from "@/components/admin/admin-page";
import { AdminRowActions, AdminRowLinkItem } from "@/components/admin/admin-row-actions";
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
import { AdminTablePagination } from "@/components/admin/admin-table-pagination";
import { FilterMenu } from "@/components/ui/filter-menu";
import { SearchInput } from "@/components/ui/search-input";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { Typography } from "@/components/ui/typography";
import { useListSearch } from "@/hooks/use-list-search";
import { formatDateMedium } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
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

	const { data, isLoading, isPlaceholderData, isLoadingError, error, refetch } = useQuery(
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

	const pageInfo = data?.pageInfo;

	const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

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
						onSuccess={() => {
							void refetch();
						}}
					/>
				}
			>
				<Typography variant="title">Passing grade</Typography>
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
							<AdminTableHead className="w-3/5 lg:w-9/25">Universitas</AdminTableHead>
							<AdminTableHead className="hidden w-1/10 text-right lg:table-cell">Program</AdminTableHead>
							<AdminTableHead className="hidden w-13/100 text-right lg:table-cell">Skor</AdminTableHead>
							<AdminTableHead className="w-1/4 lg:w-13/100">Status</AdminTableHead>
							<AdminTableHead className="hidden w-11/50 text-right lg:table-cell">Diperbarui</AdminTableHead>
							<AdminTableHead className="w-3/20 text-right lg:w-3/50">
								<span className="sr-only">Aksi</span>
							</AdminTableHead>
						</AdminTableHeader>
						<AdminTableBody
							isLoading={isLoading}
							isPlaceholderData={isPlaceholderData}
							isError={isLoadingError}
							error={error}
							onRetry={refetch}
							isEmpty={!isLoading && data?.items.length === 0}
							columns={6}
							emptyMessage={hasFilters ? "Tidak ada universitas yang cocok dengan filter ini" : "Belum ada universitas"}
							onResetFilters={hasFilters ? handleReset : undefined}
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
											subtitle={
												<span className="truncate">
													{uni.location ?? "Lokasi belum diisi"}
													<span className="tabular-nums lg:hidden"> · {formatCount(uni.programCount)} program</span>
												</span>
											}
										/>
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
									<AdminTableCell className="relative z-10 text-right">
										<AdminRowActions label={`Aksi untuk ${uni.name}`}>
											<AdminRowLinkItem
												render={
													<Link to="/admin/passing-grades/$universityId" params={{ universityId: uni.id.toString() }} />
												}
											>
												Buka detail
											</AdminRowLinkItem>
										</AdminRowActions>
									</AdminTableCell>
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
