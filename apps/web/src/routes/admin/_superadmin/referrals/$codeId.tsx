import { createFileRoute } from "@tanstack/react-router";
import { optionalString, parsePaginationSearch } from "@/lib/search-params";
import type { PaginationSearch } from "@/lib/search-params";
import { ReferralDetailPage } from "./-components/referral-detail-page";

export const Route = createFileRoute("/admin/_superadmin/referrals/$codeId")({
	staticData: {
		breadcrumb: "Detail kode referal",
		breadcrumbParent: { label: "Kode referal", to: "/admin/referrals" },
	},
	validateSearch: (search): PaginationSearch & { user?: string } => ({
		...parsePaginationSearch(search),
		user: optionalString(search.user),
	}),
	component: ReferralDetailPage,
});
