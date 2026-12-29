import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useState } from "react";
import {
	AdminBackButton,
	AdminPageContent,
	AdminPageHeader,
	AdminPageRoot,
	AdminTitleSkeleton,
} from "@/components/admin/admin-page";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { EditRoleDialog } from "./edit-role-dialog";
import { GrantCreditsDialog } from "./grant-credits-dialog";
import { GrantPremiumDialog } from "./grant-premium-dialog";
import { UserDetail } from "./user-detail";

export function UserDetailPage() {
	const { userId } = useParams({ from: "/admin/_superadmin/users/$userId" });
	const { data, isLoading, isLoadingError, error, refetch } = useQuery(
		orpc.admin.users.find.queryOptions({ input: { userId } }),
	);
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
								Tambah kredit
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
					<UserDetail userId={userId} />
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
					<Typography variant="page">Pengguna tidak ditemukan</Typography>
				</AdminPageHeader>
			</AdminPageRoot>
		);
	}

	const { user } = data;

	return (
		<AdminPageRoot>
			<AdminPageHeader
				actions={
					<>
						<Button variant="outline" size="xs" onClick={() => setIsEditRoleDialogOpen(true)}>
							Ubah role
						</Button>
						<Button variant="outline" size="xs" onClick={() => setIsGrantCreditsDialogOpen(true)}>
							Tambah kredit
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
				<Typography variant="page" className="wrap-anywhere">
					{user.name}
				</Typography>
				<Typography variant="body" tone="muted" className="wrap-anywhere">
					{user.email}
				</Typography>
			</AdminPageHeader>

			<AdminPageContent>
				<UserDetail userId={user.id} />
			</AdminPageContent>
		</AdminPageRoot>
	);
}
