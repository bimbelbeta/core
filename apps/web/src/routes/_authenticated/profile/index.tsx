import { createFileRoute } from "@tanstack/react-router";
import { createMeta } from "@/lib/seo-utils";
import { AccountInfoCard } from "./-components/account-info-card";
import { ProfileHeader } from "./-components/profile-header";
import { ProfileStats } from "./-components/profile-stats";
import { SecurityCard } from "./-components/security-card";

export const Route = createFileRoute("/_authenticated/profile/")({
	head: () => ({
		meta: createMeta({
			title: "Profil",
			description: "Lihat dan kelola informasi akun Bimbel Beta kamu.",
			noIndex: true,
		}),
	}),
	component: ProfilePage,
});

function ProfilePage() {
	return (
		<div className="flex flex-col gap-3.5 md:gap-5">
			<ProfileHeader />
			<ProfileStats />
			<div className="grid grid-cols-1 items-start gap-3.5 md:grid-cols-5 md:gap-4">
				<AccountInfoCard className="md:col-span-3" />
				<SecurityCard className="md:col-span-2" />
			</div>
		</div>
	);
}
