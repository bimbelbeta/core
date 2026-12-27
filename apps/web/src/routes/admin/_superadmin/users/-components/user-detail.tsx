import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { CreditCardIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { AdminInfoListSkeleton, AdminSection } from "@/components/admin/admin-page";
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
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { roleConfig } from "../-utils";

export function UserDetail({ userId }: { userId: string }) {
	const { data, isPending, isLoadingError, error, refetch } = useQuery(
		orpc.admin.users.find.queryOptions({ input: { userId } }),
	);

	if (isPending) {
		return (
			<div className="lg:grid-cols-split grid gap-4">
				<AdminSection title="Informasi pengguna">
					<AdminInfoListSkeleton labels={["Role", "Email", "Kredit tryout", "Premium", "Terdaftar", "Diperbarui"]} />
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
		);
	}

	if (isLoadingError) return <ErrorState title="Data pengguna gagal dimuat" error={error} onRetry={refetch} />;

	if (!data) return null;

	const { user, creditHistory } = data;

	return (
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
							<span className="font-semibold tabular-nums">{formatDateTime(user.premiumExpiresAt)}</span>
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
									<AdminTableCell className="max-w-xs break-words whitespace-normal">{tx.note || "-"}</AdminTableCell>
								</AdminTableRow>
							))}
						</AdminTableBody>
					</AdminTable>
				</AdminTableRoot>
			</AdminSection>
		</div>
	);
}
