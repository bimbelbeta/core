import { SubjectCategorySchema, TryoutStatusSchema } from "@bimbelbeta/contract/common/enums";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "@/components/ui/toast";
import { useListSearch } from "@/hooks/use-list-search";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

export function useTryoutsList() {
	const navigate = useNavigate({ from: "/admin/tryouts/" });
	const { after, before, limit = 10, search, category, status, sort } = useSearch({ from: "/admin/tryouts/" });

	const { data, isLoading, isLoadingError, error, refetch } = useQuery(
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
		}),
	);

	const pageInfo = data?.pageInfo;

	const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
	const [deleteDialogOpen, setDeleteDialogOpen] = useState<number | null>(null);

	const deleteMutation = useMutation(
		orpc.admin.tryout.remove.mutationOptions({
			onSuccess: () => {
				toast.success("Tryout berhasil dihapus");
				setDeleteDialogOpen(null);
				void refetch();
			},
			onError: (err) => {
				toast.error(getErrorMessage(err));
			},
		}),
	);

	const { setFilter, reset, handleNext, handlePrevious } = useListSearch(
		navigate,
		{ search, category, status, sort },
		limit,
		pageInfo,
	);

	const handleSearch = (value: string) => setFilter("search", value);
	const handleCategoryChange = (value: string) =>
		setFilter("category", SubjectCategorySchema.allows(value) ? value : undefined);
	const handleStatusChange = (value: string) =>
		setFilter("status", TryoutStatusSchema.allows(value) ? value : undefined);
	const handleSortChange = (value: string) => setFilter("sort", value === "terlama" ? value : undefined);

	const handleDelete = async (id: number) => {
		await deleteMutation.mutateAsync({ id });
	};

	return {
		category,
		status,
		sort,
		searchInput: search ?? "",
		isAddDialogOpen,
		setIsAddDialogOpen,
		deleteDialogOpen,
		setDeleteDialogOpen,
		data,
		isLoading,
		isLoadingError,
		error,
		refetch,
		pageInfo,
		handleSearch,
		handleCategoryChange,
		handleStatusChange,
		handleSortChange,
		handleReset: reset,
		handleNext,
		handlePrevious,
		handleDelete,
	};
}
