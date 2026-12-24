import { createFileRoute } from "@tanstack/react-router";
import { ReferralDetailPage } from "./-components/referral-detail-page";

export const Route = createFileRoute("/admin/_superadmin/referrals/$codeId")({
	staticData: {
		breadcrumb: "Detail kode referal",
		breadcrumbParent: { label: "Kode referal", to: "/admin/referrals" },
	},
	component: ReferralDetailPage,
});
