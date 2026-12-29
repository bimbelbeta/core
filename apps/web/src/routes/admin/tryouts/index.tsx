import { SUBJECT_CATEGORIES, TRYOUT_STATUSES } from "@bimbelbeta/contract/common/enum-values";
import type { SubjectCategory, TryoutStatus } from "@bimbelbeta/contract/common/enum-values";
import { createFileRoute } from "@tanstack/react-router";
import { optionalBoolean, optionalOneOf, optionalString, parsePaginationSearch } from "@/lib/search-params";
import type { PaginationSearch } from "@/lib/search-params";
import { TryoutsListPage } from "./-components/tryouts-list-page";

const TRYOUT_SORT_OPTIONS = ["terbaru", "terlama"] as const;
type TryoutSortOption = (typeof TRYOUT_SORT_OPTIONS)[number];

export const Route = createFileRoute("/admin/tryouts/")({
	staticData: { breadcrumb: "Tryout" },
	component: TryoutsListPage,
	validateSearch: (
		search,
	): PaginationSearch & {
		search?: string;
		category?: SubjectCategory;
		status?: TryoutStatus;
		create?: boolean;
		sort?: TryoutSortOption;
	} => ({
		...parsePaginationSearch(search),
		search: optionalString(search.search),
		category: optionalOneOf(SUBJECT_CATEGORIES, search.category),
		status: optionalOneOf(TRYOUT_STATUSES, search.status),
		/** Opens the page with the create dialog showing. */
		create: optionalBoolean(search.create),
		sort: optionalOneOf(TRYOUT_SORT_OPTIONS, search.sort),
	}),
});
