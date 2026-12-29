import { CheckCircleIcon, ProhibitIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { AdminPageContent, AdminPageHeader, AdminPageRoot } from "@/components/admin/admin-page";
import { AdminRowActions, AdminRowLinkItem } from "@/components/admin/admin-row-actions";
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
		tableState,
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
		toggleError,
	} = useReferralsList();

	const hasFilters = Boolean(search || status !== undefined);

	return (
		<AdminPageRoot>
			<AdminPageHeader
				actions={
					<CreateReferralDialog
						onSuccess={async () => {
							await refetch();
						}}
					/>
				}
			>
				<Typography variant="page">Kode referal</Typography>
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
							<AdminTableHead>Kode</AdminTableHead>
							<AdminTableHead className="w-7/25 lg:w-7/50">Status</AdminTableHead>
							<AdminTableHead className="w-23/100 text-right lg:w-7/50">Dipakai</AdminTableHead>
							<AdminTableHead className="hidden w-11/100 text-right lg:table-cell">Durasi</AdminTableHead>
							<AdminTableHead className="hidden w-19/100 text-right lg:table-cell">Diperbarui</AdminTableHead>
							<AdminTableActionsHead />
						</AdminTableHeader>
						<AdminTableBody
							{...tableState}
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
													toggleError?.codeId === item.id ? (
														<ActionError error={toggleError.error} className="whitespace-normal" />
													) : (
														<span className="min-w-0 truncate">
															{item.validUntil ? `Berlaku hingga ${formatDate(item.validUntil)}` : "Tanpa batas waktu"}
														</span>
													)
												}
											/>
										</AdminTableCell>
										<AdminTableCell>
											<AdminStatusLabel status={referralStatus(item, now)} />
										</AdminTableCell>
										<AdminTableCell className="text-right">
											<span className="tabular-nums">
												{formatCount(item.usageCount)}
												{item.maxUsages !== null ? ` / ${formatCount(item.maxUsages)}` : " / ∞"}
											</span>
										</AdminTableCell>
										<AdminTableCell className="hidden text-right lg:table-cell">
											<span className="tabular-nums">{formatCount(item.premiumDays)} hari</span>
										</AdminTableCell>
										<AdminTableCell variant="muted" className="hidden text-right whitespace-nowrap lg:table-cell">
											{formatDateMedium(new Date(item.updatedAt))}
										</AdminTableCell>
										<AdminTableActionsCell>
											<AdminRowActions label={`Aksi untuk ${item.code}`}>
												<AdminRowLinkItem render={<Link to="/admin/referrals/$codeId" params={{ codeId: item.id }} />}>
													Buka kode
												</AdminRowLinkItem>
												<DropdownMenuItem onSelect={() => handleToggleStatus(item.id, !item.status)}>
													{item.status ? (
														<>
															<ProhibitIcon className="size-4" /> Nonaktifkan kode
														</>
													) : (
														<>
															<CheckCircleIcon className="size-4" /> Aktifkan kode
														</>
													)}
												</DropdownMenuItem>
											</AdminRowActions>
										</AdminTableActionsCell>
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
