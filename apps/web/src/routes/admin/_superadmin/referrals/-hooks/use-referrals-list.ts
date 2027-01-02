import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { adminTableState } from "@/components/admin/admin-table-state";
import { useListSearch } from "@/hooks/use-list-search";
import { orpc } from "@/lib/orpc";
import { parseOptionalEnum } from "@/lib/search-params";
import { REFERRAL_STATUSES } from "../-utils";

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
			onSuccess: () => queryClient.invalidateQueries({ queryKey: orpc.admin.referral.key() }),
		}),
	);

	const handleSearch = (value: string) => setFilter("search", value);
	const handleStatusChange = (value: string) => setFilter("status", parseOptionalEnum(REFERRAL_STATUSES, value));

	const handleToggleStatus = (codeId: string, status: boolean) => toggleStatusMutation.mutate({ codeId, status });
	const toggleError =
		toggleStatusMutation.error && toggleStatusMutation.variables
			? { codeId: toggleStatusMutation.variables.codeId, error: toggleStatusMutation.error }
			: null;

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
		toggleError,
	};
}
