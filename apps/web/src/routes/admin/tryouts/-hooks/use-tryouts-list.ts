import { SubjectCategorySchema, TryoutStatusSchema } from "@bimbelbeta/contract/common/enums";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { adminTableState } from "@/components/admin/admin-table-state";
import { useListSearch } from "@/hooks/use-list-search";
import { orpc } from "@/lib/orpc";

export function useTryoutsList() {
	const queryClient = useQueryClient();
	const navigate = useNavigate({ from: "/admin/tryouts/" });
	const {
		after,
		before,
		limit = 10,
		search,
		category,
		status,
		sort,
		create = false,
	} = useSearch({ from: "/admin/tryouts/" });

	const query = useQuery(
		orpc.admin.tryout.list.queryOptions({
			input: {
				after,
				before,
				limit,
				sort,
				search: search ?? undefined,
				category,
				status,
			},
			placeholderData: keepPreviousData,
		}),
	);

	const { data, isPlaceholderData, refetch } = query;
	const pageInfo = data?.pageInfo;

	const [isAddOpen, setIsAddOpen] = useState(false);
	const setIsAddDialogOpen = (open: boolean) => {
		setIsAddOpen(open);
		if (create) void navigate({ search: (previous) => ({ ...previous, create: undefined }), replace: true });
	};
	const [deleteDialogOpen, setDeleteDialogOpen] = useState<number | null>(null);

	const duplicateMutation = useMutation(
		orpc.admin.tryout.duplicate.mutationOptions({
			onSuccess: ({ id }) => {
				void queryClient.invalidateQueries({ queryKey: orpc.admin.tryout.list.key() });
				void navigate({ to: "/admin/tryouts/$tryoutId", params: { tryoutId: id.toString() } });
			},
		}),
	);

	const { setFilter, reset, handleNext, handlePrevious } = useListSearch(
		navigate,
		{ search, category, status, sort },
		limit,
		isPlaceholderData ? undefined : pageInfo,
	);

	const handleSearch = (value: string) => setFilter("search", value);
	const handleCategoryChange = (value: string) =>
		setFilter("category", SubjectCategorySchema.allows(value) ? value : undefined);
	const handleStatusChange = (value: string) =>
		setFilter("status", TryoutStatusSchema.allows(value) ? value : undefined);
	const handleSortChange = (value: string) => setFilter("sort", value === "terlama" ? value : undefined);

	const handleDuplicate = (id: number) => {
		if (!duplicateMutation.isPending) duplicateMutation.mutate({ id });
	};

	return {
		category,
		status,
		sort,
		searchInput: search ?? "",
		isAddDialogOpen: isAddOpen || create,
		setIsAddDialogOpen,
		deleteDialogOpen,
		setDeleteDialogOpen,
		data,
		tableState: adminTableState(query),
		refetch,
		pageInfo,
		handleSearch,
		handleCategoryChange,
		handleStatusChange,
		handleSortChange,
		handleReset: reset,
		handleNext,
		handlePrevious,
		handleDuplicate,
		isDuplicating: duplicateMutation.isPending,
		duplicateError: duplicateMutation.error,
		duplicatedId: duplicateMutation.variables?.id,
	};
}
