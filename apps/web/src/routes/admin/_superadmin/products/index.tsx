import { PRODUCT_VARIANTS } from "@bimbelbeta/contract/common/constants";
import type { ProductVariant } from "@bimbelbeta/contract/common/constants";
import { createFileRoute } from "@tanstack/react-router";
import type { PaginationSearch } from "@/lib/search-params";
import {
	parseOptionalBoolean,
	parseOptionalEnum,
	parseOptionalString,
	parsePaginationSearch,
} from "@/lib/search-params";
import { ProductsListPage } from "./-components/products-list-page";

interface ProductsSearch extends PaginationSearch {
	search?: string;
	variant?: ProductVariant;
	includeDeleted?: boolean;
}

export const Route = createFileRoute("/admin/_superadmin/products/")({
	staticData: { breadcrumb: "Produk" },
	component: ProductsListPage,
	validateSearch: (search: Record<string, unknown>): ProductsSearch => ({
		...parsePaginationSearch(search),
		search: parseOptionalString(search.search),
		variant: parseOptionalEnum(PRODUCT_VARIANTS, search.variant),
		includeDeleted: parseOptionalBoolean(search.includeDeleted),
	}),
});
