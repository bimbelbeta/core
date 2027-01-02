import { createFileRoute } from "@tanstack/react-router";
import type { PaginationSearchParams } from "@/lib/search-params";
import { parseOptionalString, parsePaginationSearch } from "@/lib/search-params";
import { ReferralDetailPage } from "./-components/referral-detail-page";

interface ReferralDetailSearch extends PaginationSearchParams {
	user?: string;
}

export const Route = createFileRoute("/admin/_superadmin/referrals/$codeId")({
	staticData: {
		breadcrumb: "Detail kode referal",
		breadcrumbParent: { label: "Kode referal", to: "/admin/referrals" },
	},
	validateSearch: (search: Record<string, unknown>): ReferralDetailSearch => ({
		...parsePaginationSearch(search),
		user: parseOptionalString(search.user),
	}),
	component: ReferralDetailPage,
});
