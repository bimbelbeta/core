import { CheckCircleIcon, ProhibitIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { AdminPageContent, AdminPageHeader, AdminPageRoot } from "@/components/admin/admin-page";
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
import { AdminTablePagination } from "@/components/admin/admin-table-pagination";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { FilterMenu } from "@/components/ui/filter-menu";
import { SearchInput } from "@/components/ui/search-input";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { Typography } from "@/components/ui/typography";
import { useNow } from "@/hooks/use-now";
import { formatDateMedium } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
import { cn } from "@/lib/utils";
import { useReferralsList } from "../-hooks/use-referrals-list";
import { formatDate, REFERRAL_STATUS_FILTERS, referralStatus } from "../-utils";
import { CreateReferralDialog } from "./create-referral-dialog";

export function ReferralListPage() {
	const now = useNow(60_000);
	const {
		data,
		isLoading,
		isPlaceholderData,
		isLoadingError,
		error,
		refetch,
		pageInfo,
		search,
		status,
		handleNext,
		handlePrevious,
		handleReset,
		handleSearch,
		handleStatusChange,
		handleToggleStatus,
	} = useReferralsList();

	const hasFilters = Boolean(search || status !== undefined);

	return (
		<AdminPageRoot>
			<AdminPageHeader actions={<CreateReferralDialog onSuccess={() => refetch()} />}>
				<Typography variant="title">Kode referal</Typography>
			</AdminPageHeader>

			<AdminPageContent>
				<SearchInput
					value={search ?? ""}
					onChange={handleSearch}
					placeholder="Cari kode referal..."
					onReset={hasFilters ? handleReset : undefined}
					filters={
						<FilterMenu
							fields={[
								{
									key: "status",
									label: "Status",
									value: status ?? "all",
									onValueChange: handleStatusChange,
									options: REFERRAL_STATUS_FILTERS.map(({ value, status }) => ({
										value,
										label: <AdminStatusLabel status={status} />,
									})),
								},
							]}
						/>
					}
				/>

				<AdminTableRoot>
					<AdminTable className="table-fixed">
						<AdminTableHeader>
							<AdminTableHead className="w-17/50 lg:w-9/25">Kode</AdminTableHead>
							<AdminTableHead className="w-7/25 lg:w-7/50">Status</AdminTableHead>
							<AdminTableHead className="w-23/100 text-right lg:w-7/50">Dipakai</AdminTableHead>
							<AdminTableHead className="hidden w-11/100 text-right lg:table-cell">Durasi</AdminTableHead>
							<AdminTableHead className="hidden w-19/100 text-right lg:table-cell">Diperbarui</AdminTableHead>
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
							emptyMessage={hasFilters ? "Tidak ada kode yang cocok dengan filter ini" : "Belum ada kode referal"}
							onResetFilters={hasFilters ? handleReset : undefined}
							columns={6}
						>
							{data?.items.map((item) => {
								return (
									<AdminTableRow key={item.id}>
										<AdminTableCell>
											<TableRowStack
												title={
													<Link
														to="/admin/referrals/$codeId"
														params={{ codeId: item.id }}
														className={cn(tableRowLinkClass, "font-mono tracking-wide")}
													>
														{item.code}
													</Link>
												}
												subtitle={
													<span className="truncate">
														{item.validUntil ? `Berlaku hingga ${formatDate(item.validUntil)}` : "Tanpa batas waktu"}
													</span>
												}
											/>
										</AdminTableCell>
										<AdminTableCell>
											<AdminStatusLabel status={referralStatus(item, now)} />
										</AdminTableCell>
										<AdminTableCell className="text-right">
											<span className="tabular-nums">
												{formatCount(item.usageCount)}
												{item.maxUsages !== null ? ` / ${item.maxUsages}` : " / ∞"}
											</span>
										</AdminTableCell>
										<AdminTableCell className="hidden text-right lg:table-cell">
											<span className="tabular-nums">{item.premiumDays} hari</span>
										</AdminTableCell>
										<AdminTableCell variant="muted" className="hidden text-right whitespace-nowrap lg:table-cell">
											{formatDateMedium(new Date(item.updatedAt))}
										</AdminTableCell>
										<AdminTableCell className="relative z-10 text-right">
											<AdminRowActions label={`Aksi untuk ${item.code}`}>
												<DropdownMenuItem onSelect={() => handleToggleStatus(item.id, !item.status)}>
													{item.status ? (
														<>
															<ProhibitIcon className="size-4" /> Nonaktifkan
														</>
													) : (
														<>
															<CheckCircleIcon className="size-4" /> Aktifkan
														</>
													)}
												</DropdownMenuItem>
											</AdminRowActions>
										</AdminTableCell>
									</AdminTableRow>
								);
							})}
						</AdminTableBody>
					</AdminTable>

					<AdminTablePagination pageInfo={pageInfo} onPrevious={handlePrevious} onNext={handleNext} />
				</AdminTableRoot>
			</AdminPageContent>
		</AdminPageRoot>
	);
}
