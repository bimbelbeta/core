import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { CrownIcon, UsersIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import {
	AdminBackButton,
	AdminInfoListSkeleton,
	AdminPageContent,
	AdminPageHeader,
	AdminPageRoot,
	AdminSection,
	AdminTitleSkeleton,
} from "@/components/admin/admin-page";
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
import { ErrorState } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Copyable } from "@/components/ui/copyable";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { Typography } from "@/components/ui/typography";
import { useNow } from "@/hooks/use-now";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";
import { formatDate, formatTimestamp, referralStatus } from "../-utils";

export function ReferralDetailPage() {
	const now = useNow(60_000);
	const { codeId } = useParams({ from: "/admin/_superadmin/referrals/$codeId" });
	const navigate = useNavigate({ from: "/admin/referrals/$codeId" });
	const { data, isLoading, isLoadingError, error, refetch } = useQuery(
		orpc.admin.referral.getUsages.queryOptions({
			input: { codeId, limit: 50 },
		}),
	);
	const handleBack = () => navigate({ to: "/admin/referrals" });

	if (isLoading) {
		return (
			<AdminPageRoot>
				<AdminPageHeader>
					<AdminBackButton onClick={handleBack}>Kembali ke referral</AdminBackButton>
					<AdminTitleSkeleton />
					<div className="flex h-5 items-center">
						<Skeleton className="h-3.5 w-36" />
					</div>
				</AdminPageHeader>
				<AdminPageContent>
					<div className="grid gap-4 md:grid-cols-2">
						<AdminSection title="Informasi kode">
							<AdminInfoListSkeleton labels={["Penggunaan", "Durasi premium", "Berlaku hingga"]} />
						</AdminSection>
						<AdminSection title="Ringkasan">
							<AdminInfoListSkeleton labels={["Total pengguna", "Pengguna premium aktif"]} />
						</AdminSection>
					</div>
					<AdminSection title="Pengguna yang menukarkan kode">
						<AdminTableRoot>
							<AdminTable>
								<AdminTableHeader>
									<AdminTableHead>Nama</AdminTableHead>
									<AdminTableHead>Email</AdminTableHead>
									<AdminTableHead>Status premium</AdminTableHead>
									<AdminTableHead>Premium berakhir</AdminTableHead>
									<AdminTableHead>Ditukar pada</AdminTableHead>
								</AdminTableHeader>
								<AdminTableBody columns={5} isLoading loadingRows={4}>
									{null}
								</AdminTableBody>
							</AdminTable>
						</AdminTableRoot>
					</AdminSection>
				</AdminPageContent>
			</AdminPageRoot>
		);
	}

	if (isLoadingError) {
		return (
			<AdminPageRoot>
				<AdminPageHeader>
					<AdminBackButton onClick={handleBack}>Kembali ke referral</AdminBackButton>
				</AdminPageHeader>
				<AdminPageContent>
					<ErrorState title="Kode referral gagal dimuat" error={error} onRetry={refetch} />
				</AdminPageContent>
			</AdminPageRoot>
		);
	}

	if (!data) {
		return (
			<AdminPageRoot>
				<AdminPageHeader>
					<Typography variant="title">Kode tidak ditemukan</Typography>
				</AdminPageHeader>
			</AdminPageRoot>
		);
	}

	const { referralCode, items } = data;

	return (
		<AdminPageRoot>
			<AdminPageHeader>
				<AdminBackButton onClick={handleBack}>Kembali ke referral</AdminBackButton>
				<div className="flex flex-wrap items-center gap-2">
					<Copyable value={referralCode.code}>
						<Typography variant="title">{referralCode.code}</Typography>
					</Copyable>
					<AdminStatusLabel status={referralStatus(referralCode, now)} />
				</div>
				<Typography variant="body" tone="muted">
					Dibuat {formatDate(referralCode.createdAt)}
				</Typography>
			</AdminPageHeader>

			<AdminPageContent>
				<div className="grid gap-4 md:grid-cols-2">
					<AdminSection title="Informasi kode">
						<Card variant="list">
							<div className="flex justify-between">
								<span className="text-muted-foreground">Penggunaan</span>
								<span className="font-semibold tabular-nums">
									{formatCount(referralCode.usageCount)} /{" "}
									{referralCode.maxUsages === null ? "∞" : formatCount(referralCode.maxUsages)}
								</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Durasi Premium</span>
								<span className="font-semibold">{referralCode.premiumDays} hari</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Berlaku Hingga</span>
								<span className="tabular-nums">{formatTimestamp(referralCode.validUntil)}</span>
							</div>
						</Card>
					</AdminSection>

					<AdminSection title="Ringkasan">
						<Card variant="list">
							<div className="flex justify-between">
								<span className="text-muted-foreground">Total pengguna</span>
								<span className="font-semibold tabular-nums">{items.length}</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Pengguna premium aktif</span>
								<span className="font-semibold tabular-nums">
									{items.filter((user) => hasActivePremium(user.premiumExpiresAt)).length}
								</span>
							</div>
						</Card>
					</AdminSection>
				</div>

				<AdminSection title="Pengguna yang menukarkan kode">
					{items.length === 0 ? (
						<AdminTableRoot>
							<Empty className="min-h-48">
								<EmptyHeader>
									<EmptyMedia variant="icon">
										<UsersIcon />
									</EmptyMedia>
									<EmptyTitle>Belum ada pengguna</EmptyTitle>
									<EmptyDescription>Pengguna yang menukarkan kode referal ini akan tampil di sini.</EmptyDescription>
								</EmptyHeader>
							</Empty>
						</AdminTableRoot>
					) : (
						<AdminTableRoot>
							<AdminTable>
								<AdminTableHeader>
									<AdminTableHead>Nama</AdminTableHead>
									<AdminTableHead>Email</AdminTableHead>
									<AdminTableHead>Status premium</AdminTableHead>
									<AdminTableHead>Premium berakhir</AdminTableHead>
									<AdminTableHead>Ditukar pada</AdminTableHead>
								</AdminTableHeader>
								<AdminTableBody columns={5}>
									{items.map((item) => (
										<AdminTableRow key={item.usageId}>
											<AdminTableCell>
												<Link
													to="/admin/users/$userId"
													params={{ userId: item.userId }}
													className={cn(tableRowLinkClass, "font-medium")}
												>
													{item.userName}
												</Link>
											</AdminTableCell>
											<AdminTableCell variant="muted">{item.userEmail}</AdminTableCell>
											<AdminTableCell>
												{hasActivePremium(item.premiumExpiresAt) ? (
													<Badge variant="outline">
														<CrownIcon className="size-3" weight="fill" />
														Premium
													</Badge>
												) : (
													<Badge variant="secondary">Non-Premium</Badge>
												)}
											</AdminTableCell>
											<AdminTableCell variant="muted">{formatTimestamp(item.premiumExpiresAt)}</AdminTableCell>
											<AdminTableCell variant="muted">{formatTimestamp(item.claimedAt)}</AdminTableCell>
										</AdminTableRow>
									))}
								</AdminTableBody>
							</AdminTable>
						</AdminTableRoot>
					)}
				</AdminSection>
			</AdminPageContent>
		</AdminPageRoot>
	);
}
