import { PRODUCT_VARIANTS } from "@bimbelbeta/contract/common/constants";
import type { ProductVariant } from "@bimbelbeta/contract/common/constants";
import { createFileRoute } from "@tanstack/react-router";
import type { PaginationSearchParams } from "@/lib/search-params";
import {
	parseOptionalBoolean,
	parseOptionalEnum,
	parseOptionalString,
	parsePaginationSearch,
} from "@/lib/search-params";
import { ProductsListPage } from "./-components/products-list-page";

interface ProductsSearchParams extends PaginationSearchParams {
	search?: string;
	variant?: ProductVariant;
	includeDeleted?: boolean;
}

export const Route = createFileRoute("/admin/_superadmin/products/")({
	staticData: { breadcrumb: "Produk" },
	component: ProductsListPage,
	validateSearch: (rawSearch: Record<string, unknown>): ProductsSearchParams => ({
		...parsePaginationSearch(rawSearch),
		search: parseOptionalString(rawSearch.search),
		variant: parseOptionalEnum(PRODUCT_VARIANTS, rawSearch.variant),
		includeDeleted: parseOptionalBoolean(rawSearch.includeDeleted),
	}),
});
