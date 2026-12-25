import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { adminTableState } from "@/components/admin/admin-table-state";
import { toast } from "@/components/ui/toast";
import { useListSearch } from "@/hooks/use-list-search";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";
import { ReferralStatusSchema } from "../-utils";

export function useReferralsList() {
	const queryClient = useQueryClient();
	const navigate = useNavigate({ from: "/admin/referrals/" });
	const { after, before, limit = 10, search, status } = useSearch({ from: "/admin/_superadmin/referrals/" });

	const query = useQuery(
		orpc.admin.referral.list.queryOptions({
			input: { after, before, limit, search, status },
			placeholderData: keepPreviousData,
		}),
	);

	const { data, isPlaceholderData, refetch } = query;
	const pageInfo = data?.pageInfo;
	const { setFilter, reset, handleNext, handlePrevious } = useListSearch(
		navigate,
		{ search, status },
		limit,
		isPlaceholderData ? undefined : pageInfo,
	);

	const toggleStatusMutation = useMutation(
		orpc.admin.referral.updateStatus.mutationOptions({
			onSuccess: (res) => {
				toast.success(res.message);
				void queryClient.invalidateQueries({ queryKey: orpc.admin.referral.key() });
			},
			onError: (err) => toast.error(getErrorMessage(err)),
		}),
	);

	const handleSearch = (value: string) => setFilter("search", value);
	const handleStatusChange = (value: string) =>
		setFilter("status", ReferralStatusSchema.allows(value) ? value : undefined);

	const handleToggleStatus = (codeId: string, status: boolean) => toggleStatusMutation.mutate({ codeId, status });

	return {
		data,
		tableState: adminTableState(query),
		refetch,
		pageInfo,
		search,
		status,
		handleNext,
		handlePrevious,
		handleReset: reset,
		handleSearch,
		handleStatusChange,
		handleToggleStatus,
	};
}
