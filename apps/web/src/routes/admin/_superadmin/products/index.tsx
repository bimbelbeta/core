import { PRODUCT_VARIANTS } from "@bimbelbeta/contract/common/enum-values";
import type { ProductVariant } from "@bimbelbeta/contract/common/enum-values";
import { createFileRoute } from "@tanstack/react-router";
import { optionalBoolean, optionalOneOf, optionalString, parsePaginationSearch } from "@/lib/search-params";
import type { PaginationSearch } from "@/lib/search-params";
import { ProductsListPage } from "./-components/products-list-page";

export const Route = createFileRoute("/admin/_superadmin/products/")({
	staticData: { breadcrumb: "Produk" },
	component: ProductsListPage,
	validateSearch: (
		search,
	): PaginationSearch & { search?: string; variant?: ProductVariant; includeDeleted?: boolean } => ({
		...parsePaginationSearch(search),
		search: optionalString(search.search),
		variant: optionalOneOf(PRODUCT_VARIANTS, search.variant),
		includeDeleted: optionalBoolean(search.includeDeleted),
	}),
});
