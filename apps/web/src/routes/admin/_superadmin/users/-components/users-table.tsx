import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { PencilSimpleIcon, PlusIcon, StarIcon } from "@phosphor-icons/react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminRowActions, AdminRowLinkItem } from "@/components/admin/admin-row-actions";
import { AdminChip, AdminMeta, AdminStatus } from "@/components/admin/admin-status";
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
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useNow } from "@/hooks/use-now";
import { formatDateMedium, formatDateTime } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";
import { useUsersList } from "../-hooks/use-users-list";
import { formatPremiumExpiry, roleConfig } from "../-utils";
import { EditRoleDialog } from "./edit-role-dialog";
import { GrantCreditsDialog } from "./grant-credits-dialog";
import { GrantPremiumDialog } from "./grant-premium-dialog";

export function UsersTable() {
	const now = useNow(60_000);
	const queryClient = useQueryClient();
	const refreshUsers = () => queryClient.invalidateQueries({ queryKey: orpc.admin.users.key() });
	const { data, tableState, searchInput, role, isPremium, handleReset, handleNext, handlePrevious } = useUsersList();
	const hasFilters = Boolean(searchInput || role || isPremium !== undefined);
	const pageInfo = data?.pageInfo;
	const [editRoleUserId, setEditRoleUserId] = useState<string | null>(null);
	const [grantCreditsUserId, setGrantCreditsUserId] = useState<string | null>(null);
	const [grantPremiumUserId, setGrantPremiumUserId] = useState<string | null>(null);

	const editRoleUser = data?.items.find((user) => user.id === editRoleUserId) ?? null;
	const grantCreditsUser = data?.items.find((user) => user.id === grantCreditsUserId) ?? null;
	const grantPremiumUser = data?.items.find((user) => user.id === grantPremiumUserId) ?? null;

	return (
		<AdminTableRoot>
			<AdminTable className="table-fixed">
				<AdminTableHeader>
					<AdminTableHead>Nama</AdminTableHead>
					<AdminTableHead className="w-29/100 lg:w-17/100">Role</AdminTableHead>
					<AdminTableHead className="hidden w-11/100 text-right lg:table-cell">Kredit</AdminTableHead>
					<AdminTableHead className="hidden w-1/5 text-right lg:table-cell">Terdaftar</AdminTableHead>
					<AdminTableActionsHead />
				</AdminTableHeader>
				<AdminTableBody
					{...tableState}
					emptyMessage="Tidak ada pengguna yang cocok"
					onResetFilters={hasFilters ? handleReset : undefined}
					columns={5}
				>
					{data?.items.map((user) => {
						const roleInfo = roleConfig[user.role];
						const premiumDate = user.premiumExpiresAt ? new Date(user.premiumExpiresAt) : null;
						const isPremiumExpired = !hasActivePremium(premiumDate, new Date(now));
						const registeredDate = new Date(user.createdAt);

						return (
							<AdminTableRow key={user.id}>
								<AdminTableCell>
									<TableRowStack
										title={
											<Link to="/admin/users/$userId" params={{ userId: user.id }} className={tableRowLinkClass}>
												{user.name}
											</Link>
										}
										subtitle={
											<>
												<span className="truncate">{user.email}</span>
												{premiumDate && (
													<Tooltip>
														<TooltipTrigger
															render={
																<button
																	type="button"
																	aria-label={`Status premium berakhir ${formatPremiumExpiry(premiumDate)}`}
																	className="relative z-10 inline-flex shrink-0"
																/>
															}
														>
															<AdminStatus tone="positive">
																<span className={cn(isPremiumExpired && "line-through decoration-1")}>Premium</span>
															</AdminStatus>
														</TooltipTrigger>
														<TooltipContent>
															{`Berakhir ${formatPremiumExpiry(premiumDate)} · ${formatDateTime(premiumDate)}`}
														</TooltipContent>
													</Tooltip>
												)}
											</>
										}
									/>
								</AdminTableCell>

								<AdminTableCell>
									{roleInfo.tone === "neutral" ? (
										<AdminMeta>{roleInfo.label}</AdminMeta>
									) : (
										<AdminChip tone="accent">{roleInfo.label}</AdminChip>
									)}
								</AdminTableCell>

								<AdminTableCell className="hidden text-right lg:table-cell">
									<span className={cn("tabular-nums", !user.tryoutCredits && "text-muted-foreground")}>
										{user.tryoutCredits ? formatCount(user.tryoutCredits) : "—"}
									</span>
								</AdminTableCell>

								<AdminTableCell variant="muted" className="hidden text-right whitespace-nowrap lg:table-cell">
									<Tooltip>
										<TooltipTrigger
											render={
												<button
													type="button"
													aria-label={`Terdaftar ${formatDateTime(registeredDate)}`}
													className="relative z-10"
												/>
											}
										>
											{formatDateMedium(registeredDate)}
										</TooltipTrigger>
										<TooltipContent>{formatDateTime(registeredDate)}</TooltipContent>
									</Tooltip>
								</AdminTableCell>

								<AdminTableActionsCell>
									<AdminRowActions label={`Aksi untuk ${user.name}`}>
										<AdminRowLinkItem render={<Link to="/admin/users/$userId" params={{ userId: user.id }} />}>
											Buka pengguna
										</AdminRowLinkItem>
										<DropdownMenuItem onSelect={() => setEditRoleUserId(user.id)}>
											<PencilSimpleIcon className="size-4" /> Ubah role
										</DropdownMenuItem>
										<DropdownMenuItem onSelect={() => setGrantCreditsUserId(user.id)}>
											<PlusIcon className="size-4" /> Tambah kredit
										</DropdownMenuItem>
										<DropdownMenuItem onSelect={() => setGrantPremiumUserId(user.id)}>
											<StarIcon className="size-4" /> Beri premium
										</DropdownMenuItem>
									</AdminRowActions>
								</AdminTableActionsCell>
							</AdminTableRow>
						);
					})}
				</AdminTableBody>
			</AdminTable>

			{editRoleUser && (
				<EditRoleDialog
					key={editRoleUser.id}
					userId={editRoleUser.id}
					userName={editRoleUser.name}
					currentRole={editRoleUser.role}
					open
					onOpenChange={(open) => {
						if (!open) setEditRoleUserId(null);
					}}
					onSuccess={refreshUsers}
				/>
			)}
			{grantCreditsUser && (
				<GrantCreditsDialog
					key={grantCreditsUser.id}
					userId={grantCreditsUser.id}
					userName={grantCreditsUser.name}
					currentCredits={grantCreditsUser.tryoutCredits}
					open
					onOpenChange={(open) => {
						if (!open) setGrantCreditsUserId(null);
					}}
					onSuccess={refreshUsers}
				/>
			)}
			{grantPremiumUser && (
				<GrantPremiumDialog
					key={grantPremiumUser.id}
					userId={grantPremiumUser.id}
					userName={grantPremiumUser.name}
					currentPremiumExpiry={grantPremiumUser.premiumExpiresAt}
					open
					onOpenChange={(open) => {
						if (!open) setGrantPremiumUserId(null);
					}}
					onSuccess={refreshUsers}
				/>
			)}

			<AdminTablePagination pageInfo={pageInfo} onPrevious={handlePrevious} onNext={handleNext} />
		</AdminTableRoot>
	);
}
