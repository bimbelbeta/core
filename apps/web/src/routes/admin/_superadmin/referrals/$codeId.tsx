import { PaginationInputSchema } from "@bimbelbeta/contract/common/pagination";
import { createFileRoute } from "@tanstack/react-router";
import { type } from "arktype";
import { ReferralDetailPage } from "./-components/referral-detail-page";

export const Route = createFileRoute("/admin/_superadmin/referrals/$codeId")({
	staticData: {
		breadcrumb: "Detail kode referal",
		breadcrumbParent: { label: "Kode referal", to: "/admin/referrals" },
	},
	validateSearch: type({ "...": PaginationInputSchema, "user?": "string" }),
	component: ReferralDetailPage,
});
