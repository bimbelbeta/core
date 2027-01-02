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

interface TryoutsSearch extends PaginationSearchParams {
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
	validateSearch: (search: Record<string, unknown>): TryoutsSearch => ({
		...parsePaginationSearch(search),
		search: parseOptionalString(search.search),
		category: parseOptionalEnum(SUBJECT_CATEGORIES, search.category),
		status: parseOptionalEnum(TRYOUT_STATUSES, search.status),
		create: parseOptionalBoolean(search.create),
		sort: parseOptionalEnum(TRYOUT_SORTS, search.sort),
	}),
});
