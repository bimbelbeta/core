import { createFileRoute } from "@tanstack/react-router";
import { optionalOneOf, optionalString, parsePaginationSearch } from "@/lib/search-params";
import type { PaginationSearch } from "@/lib/search-params";
import { ReferralListPage } from "./-components/referral-list-page";
import { REFERRAL_STATUSES } from "./-utils";
import type { ReferralStatus } from "./-utils";

export const Route = createFileRoute("/admin/_superadmin/referrals/")({
	staticData: { breadcrumb: "Kode referal" },
	component: ReferralListPage,
	validateSearch: (search): PaginationSearch & { search?: string; status?: ReferralStatus } => ({
		...parsePaginationSearch(search),
		search: optionalString(search.search),
		status: optionalOneOf(REFERRAL_STATUSES, search.status),
	}),
});
