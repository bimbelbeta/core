import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { adminTableState } from "@/components/admin/admin-table-state";
import { useListSearch } from "@/hooks/use-list-search";
import { orpc } from "@/lib/orpc";
import { isProductVariant } from "../-utils";

export function useProductsList() {
	const navigate = useNavigate({ from: "/admin/products/" });
	const {
		after,
		before,
		limit = 10,
		search,
		variant,
		includeDeleted,
	} = useSearch({ from: "/admin/_superadmin/products/" });
	const [deleteProductId, setDeleteProductId] = useState<string | null>(null);
	const [restoreProductId, setRestoreProductId] = useState<string | null>(null);

	const query = useQuery(
		orpc.admin.products.list.queryOptions({
			input: {
				after,
				before,
				limit,
				search: search ?? undefined,
				variant,
				includeDeleted,
			},
			placeholderData: keepPreviousData,
		}),
	);

	const { data, isPlaceholderData, refetch } = query;
	const pageInfo = data?.pageInfo;
	const { setFilter, reset, handleNext, handlePrevious } = useListSearch(
		navigate,
		{ search, variant, includeDeleted },
		limit,
		isPlaceholderData ? undefined : pageInfo,
	);

	const handleSearch = (value: string) => setFilter("search", value);
	const handleVariantChange = (value: string) => setFilter("variant", isProductVariant(value) ? value : undefined);
	const handleIncludeDeletedChange = (value: string) =>
		setFilter("includeDeleted", value === "true" ? true : undefined);

	return {
		data,
		tableState: adminTableState(query),
		refetch,
		pageInfo,
		searchInput: search ?? "",
		variant,
		includeDeleted,
		deleteProductId,
		setDeleteProductId,
		restoreProductId,
		setRestoreProductId,
		handleSearch,
		handleVariantChange,
		handleIncludeDeletedChange,
		handleReset: reset,
		handleNext,
		handlePrevious,
	};
}
