import { createFileRoute } from "@tanstack/react-router";
import type { PaginationSearchParams } from "@/lib/search-params";
import { parseOptionalEnum, parseOptionalString, parsePaginationSearch } from "@/lib/search-params";
import { ReferralListPage } from "./-components/referral-list-page";
import { REFERRAL_STATUSES } from "./-utils";
import type { ReferralStatus } from "./-utils";

interface ReferralsSearch extends PaginationSearchParams {
	search?: string;
	status?: ReferralStatus;
}

export const Route = createFileRoute("/admin/_superadmin/referrals/")({
	staticData: { breadcrumb: "Kode referal" },
	component: ReferralListPage,
	validateSearch: (search: Record<string, unknown>): ReferralsSearch => ({
		...parsePaginationSearch(search),
		search: parseOptionalString(search.search),
		status: parseOptionalEnum(REFERRAL_STATUSES, search.status),
	}),
});
