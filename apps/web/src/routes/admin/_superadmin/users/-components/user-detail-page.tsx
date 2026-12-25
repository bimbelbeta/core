import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { CreditCardIcon } from "@phosphor-icons/react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
	AdminBackButton,
	AdminInfoListSkeleton,
	AdminPageContent,
	AdminPageHeader,
	AdminPageRoot,
	AdminSection,
	AdminTitleSkeleton,
} from "@/components/admin/admin-page";
import {
	AdminTable,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { ErrorState } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatDateTime } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { useUserDetail } from "../-hooks/use-user-detail";
import { roleConfig } from "../-utils";
import { EditRoleDialog } from "./edit-role-dialog";
import { GrantCreditsDialog } from "./grant-credits-dialog";
import { GrantPremiumDialog } from "./grant-premium-dialog";

export function UserDetailPage() {
	const { data, isLoading, isLoadingError, error, refetch } = useUserDetail();
	const navigate = useNavigate({ from: "/admin/users/$userId" });
	const queryClient = useQueryClient();
	const refreshUsers = () => queryClient.invalidateQueries({ queryKey: orpc.admin.users.key() });
	const handleBack = () => navigate({ to: "/admin/users" });

	const [isEditRoleDialogOpen, setIsEditRoleDialogOpen] = useState(false);
	const [isGrantCreditsDialogOpen, setIsGrantCreditsDialogOpen] = useState(false);
	const [isGrantPremiumDialogOpen, setIsGrantPremiumDialogOpen] = useState(false);

	if (isLoading) {
		return (
			<AdminPageRoot>
				<AdminPageHeader
					actions={
						<>
							<Button variant="outline" size="xs" disabled>
								Ubah role
							</Button>
							<Button variant="outline" size="xs" disabled>
								Beri kredit
							</Button>
							<Button size="xs" disabled>
								Beri premium
							</Button>
						</>
					}
				>
					<AdminBackButton onClick={handleBack}>Kembali ke pengguna</AdminBackButton>
					<AdminTitleSkeleton />
					<div className="flex h-5 items-center">
						<Skeleton className="h-3.5 w-48" />
					</div>
				</AdminPageHeader>
				<AdminPageContent>
					<div className="lg:grid-cols-split grid gap-4">
						<AdminSection title="Informasi pengguna">
							<AdminInfoListSkeleton
								labels={["Role", "Email", "Kredit tryout", "Premium", "Terdaftar", "Diperbarui"]}
							/>
						</AdminSection>
						<AdminSection title="Riwayat kredit">
							<AdminTableRoot>
								<AdminTable>
									<AdminTableHeader>
										<AdminTableHead>Tanggal</AdminTableHead>
										<AdminTableHead>Jumlah</AdminTableHead>
										<AdminTableHead>Saldo akhir</AdminTableHead>
										<AdminTableHead>Catatan</AdminTableHead>
									</AdminTableHeader>
									<AdminTableBody columns={4} isLoading loadingRows={4}>
										{null}
									</AdminTableBody>
								</AdminTable>
							</AdminTableRoot>
						</AdminSection>
					</div>
				</AdminPageContent>
			</AdminPageRoot>
		);
	}

	if (isLoadingError) {
		return (
			<AdminPageRoot>
				<AdminPageHeader>
					<AdminBackButton onClick={handleBack}>Kembali ke pengguna</AdminBackButton>
				</AdminPageHeader>
				<AdminPageContent>
					<ErrorState title="Data pengguna gagal dimuat" error={error} onRetry={refetch} />
				</AdminPageContent>
			</AdminPageRoot>
		);
	}

	if (!data) {
		return (
			<AdminPageRoot>
				<AdminPageHeader>
					<Typography variant="title">Pengguna tidak ditemukan</Typography>
				</AdminPageHeader>
			</AdminPageRoot>
		);
	}

	const { user, creditHistory } = data;

	return (
		<AdminPageRoot>
			<AdminPageHeader
				actions={
					<>
						<Button variant="outline" size="xs" onClick={() => setIsEditRoleDialogOpen(true)}>
							Ubah role
						</Button>
						<Button variant="outline" size="xs" onClick={() => setIsGrantCreditsDialogOpen(true)}>
							Beri kredit
						</Button>
						<Button size="xs" onClick={() => setIsGrantPremiumDialogOpen(true)}>
							Beri premium
						</Button>
						<EditRoleDialog
							userId={user.id}
							userName={user.name}
							currentRole={user.role}
							open={isEditRoleDialogOpen}
							onOpenChange={setIsEditRoleDialogOpen}
							onSuccess={refreshUsers}
						/>
						<GrantCreditsDialog
							userId={user.id}
							userName={user.name}
							currentCredits={user.tryoutCredits ?? 0}
							open={isGrantCreditsDialogOpen}
							onOpenChange={setIsGrantCreditsDialogOpen}
							onSuccess={refreshUsers}
						/>
						<GrantPremiumDialog
							userId={user.id}
							userName={user.name}
							currentPremiumExpiry={user.premiumExpiresAt}
							open={isGrantPremiumDialogOpen}
							onOpenChange={setIsGrantPremiumDialogOpen}
							onSuccess={refreshUsers}
						/>
					</>
				}
			>
				<AdminBackButton onClick={handleBack}>Kembali ke pengguna</AdminBackButton>
				<Typography variant="title">{user.name}</Typography>
				<Typography variant="body" tone="muted">
					{user.email}
				</Typography>
			</AdminPageHeader>

			<AdminPageContent>
				<div className="lg:grid-cols-split grid gap-4">
					<AdminSection title="Informasi pengguna">
						<Card variant="list">
							<div className="flex items-center justify-between">
								<span className="text-muted-foreground">Role</span>
								<Badge variant="outline">{roleConfig[user.role].label}</Badge>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-muted-foreground">Email</span>
								<Badge variant={user.emailVerified ? "default" : "secondary"}>
									{user.emailVerified ? "Terverifikasi" : "Belum terverifikasi"}
								</Badge>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-muted-foreground">Kredit tryout</span>
								<span className="font-semibold tabular-nums">{formatCount(user.tryoutCredits ?? 0)}</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-muted-foreground">Premium</span>
								<Badge variant={hasActivePremium(user.premiumExpiresAt) ? "default" : "secondary"}>
									{hasActivePremium(user.premiumExpiresAt) ? "Aktif" : "Tidak aktif"}
								</Badge>
							</div>
							{user.premiumExpiresAt && (
								<div className="flex items-center justify-between">
									<span className="text-muted-foreground">Berakhir</span>
									<span className="font-semibold">{formatDateTime(user.premiumExpiresAt)}</span>
								</div>
							)}
							<div className="flex items-center justify-between">
								<span className="text-muted-foreground">Terdaftar</span>
								<span className="tabular-nums">{user.createdAt ? formatDateTime(user.createdAt) : "-"}</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-muted-foreground">Diperbarui</span>
								<span className="tabular-nums">{user.updatedAt ? formatDateTime(user.updatedAt) : "-"}</span>
							</div>
						</Card>
					</AdminSection>

					<AdminSection title="Riwayat kredit">
						<AdminTableRoot>
							<AdminTable>
								<AdminTableHeader>
									<AdminTableHead>Tanggal</AdminTableHead>
									<AdminTableHead>Jumlah</AdminTableHead>
									<AdminTableHead>Saldo akhir</AdminTableHead>
									<AdminTableHead>Catatan</AdminTableHead>
								</AdminTableHeader>
								<AdminTableBody
									columns={4}
									isEmpty={creditHistory.length === 0}
									emptyIcon={<CreditCardIcon />}
									emptyMessage="Belum ada transaksi kredit"
									emptyDescription="Kredit pembelian dan pemakaian tryout akan tampil di sini."
								>
									{creditHistory.map((tx) => (
										<AdminTableRow key={tx.id}>
											<AdminTableCell variant="muted" className="whitespace-nowrap">
												{formatDateTime(tx.createdAt)}
											</AdminTableCell>
											<AdminTableCell>
												<span className={tx.amount < 0 ? "text-destructive font-medium" : "font-medium"}>
													{tx.amount > 0 ? "+" : ""}
													{tx.amount}
												</span>
											</AdminTableCell>
											<AdminTableCell>{tx.balanceAfter}</AdminTableCell>
											<AdminTableCell>{tx.note || "-"}</AdminTableCell>
										</AdminTableRow>
									))}
								</AdminTableBody>
							</AdminTable>
						</AdminTableRoot>
					</AdminSection>
				</div>
			</AdminPageContent>
		</AdminPageRoot>
	);
}
