import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { UsersIcon } from "@phosphor-icons/react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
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
import { AdminTablePagination } from "@/components/admin/admin-table-pagination";
import { ErrorState } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Copyable } from "@/components/ui/copyable";
import { Skeleton } from "@/components/ui/skeleton";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { Typography } from "@/components/ui/typography";
import { useNow } from "@/hooks/use-now";
import { usePaginationNavigation } from "@/hooks/use-pagination-navigation";
import { formatCount } from "@/lib/formatter";
import { openInDialog } from "@/lib/open-in-dialog";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";
import { formatDate, formatTimestamp, referralStatus } from "../-utils";
import { UserDetailDialog } from "../../users/-components/user-detail-dialog";

export function ReferralDetailPage() {
	const now = useNow(60_000);
	const { codeId } = useParams({ from: "/admin/_superadmin/referrals/$codeId" });
	const { after, before, limit = 10, user: openUserId } = useSearch({ from: "/admin/_superadmin/referrals/$codeId" });
	const navigate = useNavigate({ from: "/admin/referrals/$codeId" });
	const { data, isLoading, isPlaceholderData, isLoadingError, error, refetch } = useQuery(
		orpc.admin.referral.getUsages.queryOptions({
			input: { codeId, limit, after, before },
			placeholderData: keepPreviousData,
		}),
	);
	const { handleNext, handlePrevious } = usePaginationNavigation(
		navigate,
		isPlaceholderData ? undefined : data?.pageInfo,
		{ limit },
	);
	const handleBack = () => navigate({ to: "/admin/referrals" });

	if (isLoading) {
		return (
			<AdminPageRoot>
				<AdminPageHeader>
					<AdminBackButton onClick={handleBack}>Kembali ke kode referal</AdminBackButton>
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
					<AdminBackButton onClick={handleBack}>Kembali ke kode referal</AdminBackButton>
				</AdminPageHeader>
				<AdminPageContent>
					<ErrorState title="Kode referal gagal dimuat" error={error} onRetry={refetch} />
				</AdminPageContent>
			</AdminPageRoot>
		);
	}

	if (!data) {
		return (
			<AdminPageRoot>
				<AdminPageHeader>
					<Typography variant="page">Kode tidak ditemukan</Typography>
				</AdminPageHeader>
			</AdminPageRoot>
		);
	}

	const { referralCode, activePremiumCount, items, pageInfo } = data;

	return (
		<AdminPageRoot>
			<AdminPageHeader>
				<AdminBackButton onClick={handleBack}>Kembali ke kode referal</AdminBackButton>
				<div className="flex flex-wrap items-center gap-2">
					<Copyable value={referralCode.code}>
						<Typography variant="page">{referralCode.code}</Typography>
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
							<div className="flex justify-between gap-3">
								<span className="text-muted-foreground min-w-0">Penggunaan</span>
								<span className="shrink-0 font-semibold tabular-nums">
									{formatCount(referralCode.usageCount)} /{" "}
									{referralCode.maxUsages === null ? "∞" : formatCount(referralCode.maxUsages)}
								</span>
							</div>
							<div className="flex justify-between gap-3">
								<span className="text-muted-foreground min-w-0">Durasi premium</span>
								<span className="shrink-0 font-semibold tabular-nums">
									{formatCount(referralCode.premiumDays)} hari
								</span>
							</div>
							<div className="flex justify-between gap-3">
								<span className="text-muted-foreground min-w-0">Berlaku hingga</span>
								<span className="shrink-0 text-right tabular-nums">{formatTimestamp(referralCode.validUntil)}</span>
							</div>
						</Card>
					</AdminSection>

					<AdminSection title="Ringkasan">
						<Card variant="list">
							<div className="flex justify-between gap-3">
								<span className="text-muted-foreground min-w-0">Total pengguna</span>
								<span className="shrink-0 font-semibold tabular-nums">{formatCount(referralCode.usageCount)}</span>
							</div>
							<div className="flex justify-between gap-3">
								<span className="text-muted-foreground min-w-0">Pengguna premium aktif</span>
								<span className="shrink-0 font-semibold tabular-nums">{formatCount(activePremiumCount)}</span>
							</div>
						</Card>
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
							<AdminTableBody
								columns={5}
								isPlaceholderData={isPlaceholderData}
								isEmpty={items.length === 0}
								emptyIcon={<UsersIcon />}
								emptyMessage="Belum ada pengguna"
								emptyDescription="Pengguna yang menukarkan kode referal ini akan tampil di sini."
							>
								{items.map((item) => (
									<AdminTableRow key={item.usageId}>
										<AdminTableCell className="min-w-40">
											<Link
												to="/admin/users/$userId"
												params={{ userId: item.userId }}
												onClick={(event) =>
													openInDialog(
														event,
														() =>
															void navigate({
																search: (previous) => ({ ...previous, user: item.userId }),
																resetScroll: false,
															}),
													)
												}
												className={cn(tableRowLinkClass, "font-medium")}
											>
												{item.userName}
											</Link>
										</AdminTableCell>
										<AdminTableCell variant="muted" className="max-w-64 wrap-anywhere">
											{item.userEmail}
										</AdminTableCell>
										<AdminTableCell>
											{hasActivePremium(item.premiumExpiresAt) ? (
												<Badge variant="outline">Premium</Badge>
											) : (
												<Badge variant="secondary">Non-premium</Badge>
											)}
										</AdminTableCell>
										<AdminTableCell variant="muted" className="whitespace-nowrap">
											{formatTimestamp(item.premiumExpiresAt)}
										</AdminTableCell>
										<AdminTableCell variant="muted" className="whitespace-nowrap">
											{formatTimestamp(item.claimedAt)}
										</AdminTableCell>
									</AdminTableRow>
								))}
							</AdminTableBody>
						</AdminTable>
						<AdminTablePagination pageInfo={pageInfo} onPrevious={handlePrevious} onNext={handleNext} />
					</AdminTableRoot>
				</AdminSection>
				<UserDetailDialog
					openId={openUserId}
					clear={(ignoreBlocker) =>
						navigate({
							search: (previous) => ({ ...previous, user: undefined }),
							replace: true,
							resetScroll: false,
							ignoreBlocker,
						})
					}
				/>
			</AdminPageContent>
		</AdminPageRoot>
	);
}
