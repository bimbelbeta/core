import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { CreditCardIcon } from "@phosphor-icons/react";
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
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { formatDateTime } from "@/lib/format-date";
import { useUserDetail } from "../-hooks/use-user-detail";
import { EditRoleDialog } from "./edit-role-dialog";
import { GrantCreditsDialog } from "./grant-credits-dialog";
import { GrantPremiumDialog } from "./grant-premium-dialog";

export function UserDetailPage() {
	const { data, isLoading, isLoadingError, error, refetch } = useUserDetail();
	const navigate = useNavigate({ from: "/admin/users/$userId" });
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
								labels={["Role", "Email Verified", "Tryout Credits", "Premium Status", "Dibuat", "Diupdate"]}
							/>
						</AdminSection>
						<AdminSection title="Riwayat kredit">
							<AdminTableRoot>
								<AdminTable>
									<AdminTableHeader>
										<AdminTableHead>Tanggal</AdminTableHead>
										<AdminTableHead>Jumlah</AdminTableHead>
										<AdminTableHead>Saldo Setelah</AdminTableHead>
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
					<Typography variant="title">User tidak ditemukan</Typography>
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
							onSuccess={() => refetch()}
						/>
						<GrantCreditsDialog
							userId={user.id}
							userName={user.name}
							currentCredits={user.tryoutCredits ?? 0}
							open={isGrantCreditsDialogOpen}
							onOpenChange={setIsGrantCreditsDialogOpen}
							onSuccess={() => refetch()}
						/>
						<GrantPremiumDialog
							userId={user.id}
							userName={user.name}
							currentPremiumExpiry={user.premiumExpiresAt}
							open={isGrantPremiumDialogOpen}
							onOpenChange={setIsGrantPremiumDialogOpen}
							onSuccess={() => refetch()}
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
							<div className="flex justify-between">
								<span className="text-muted-foreground">Role</span>
								<Badge variant="outline">{user.role}</Badge>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Email Verified</span>
								<Badge variant={user.emailVerified ? "default" : "secondary"}>
									{user.emailVerified ? "Verified" : "Not Verified"}
								</Badge>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Tryout Credits</span>
								<span className="font-semibold tabular-nums">{user.tryoutCredits} credits</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Premium Status</span>
								<Badge variant={hasActivePremium(user.premiumExpiresAt) ? "default" : "secondary"}>
									{hasActivePremium(user.premiumExpiresAt) ? "Premium" : "Non-Premium"}
								</Badge>
							</div>
							{user.premiumExpiresAt && (
								<div className="flex justify-between">
									<span className="text-muted-foreground">Premium Expired</span>
									<span className="font-semibold">{formatDateTime(user.premiumExpiresAt)}</span>
								</div>
							)}
							<div className="flex justify-between">
								<span className="text-muted-foreground">Dibuat</span>
								<span className="tabular-nums">{user.createdAt ? formatDateTime(user.createdAt) : "-"}</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Diupdate</span>
								<span className="tabular-nums">{user.updatedAt ? formatDateTime(user.updatedAt) : "-"}</span>
							</div>
						</Card>
					</AdminSection>

					<AdminSection title="Riwayat kredit">
						{creditHistory.length === 0 ? (
							<Empty className="min-h-48">
								<EmptyHeader>
									<EmptyMedia variant="icon">
										<CreditCardIcon />
									</EmptyMedia>
									<EmptyTitle>Belum ada transaksi kredit</EmptyTitle>
									<EmptyDescription>Kredit pembelian dan pemakaian tryout akan tampil di sini.</EmptyDescription>
								</EmptyHeader>
							</Empty>
						) : (
							<AdminTableRoot>
								<AdminTable>
									<AdminTableHeader>
										<AdminTableHead>Tanggal</AdminTableHead>
										<AdminTableHead>Jumlah</AdminTableHead>
										<AdminTableHead>Saldo Setelah</AdminTableHead>
										<AdminTableHead>Catatan</AdminTableHead>
									</AdminTableHeader>
									<AdminTableBody columns={4}>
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
						)}
					</AdminSection>
				</div>
			</AdminPageContent>
		</AdminPageRoot>
	);
}
