import { SUBJECT_CATEGORIES, TRYOUT_STATUSES } from "@bimbelbeta/contract/common/constants";
import type { SubjectCategory, TryoutStatus } from "@bimbelbeta/contract/common/constants";
import { createFileRoute } from "@tanstack/react-router";
import type { PaginationSearchParams } from "@/lib/search-params";
import {
	parseOptionalBoolean,
	parseOptionalEnum,
	parseOptionalString,
	parsePaginationSearch,
} from "@/lib/search-params";
import { TryoutsListPage } from "./-components/tryouts-list-page";

const TRYOUT_SORTS = ["terbaru", "terlama"] as const;
type TryoutSort = (typeof TRYOUT_SORTS)[number];

interface TryoutsSearchParams extends PaginationSearchParams {
	search?: string;
	category?: SubjectCategory;
	status?: TryoutStatus;
	/** Opens the page with the create dialog showing. */
	create?: boolean;
	sort?: TryoutSort;
}

export const Route = createFileRoute("/admin/tryouts/")({
	staticData: { breadcrumb: "Tryout" },
	component: TryoutsListPage,
	validateSearch: (rawSearch: Record<string, unknown>): TryoutsSearchParams => ({
		...parsePaginationSearch(rawSearch),
		search: parseOptionalString(rawSearch.search),
		category: parseOptionalEnum(SUBJECT_CATEGORIES, rawSearch.category),
		status: parseOptionalEnum(TRYOUT_STATUSES, rawSearch.status),
		create: parseOptionalBoolean(rawSearch.create),
		sort: parseOptionalEnum(TRYOUT_SORTS, rawSearch.sort),
	}),
});
