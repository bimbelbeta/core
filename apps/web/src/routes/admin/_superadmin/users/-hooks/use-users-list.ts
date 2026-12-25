import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { adminTableState } from "@/components/admin/admin-table-state";
import { useListSearch } from "@/hooks/use-list-search";
import { orpc } from "@/lib/orpc";
import { isValidRole } from "../-utils";

export function useUsersList() {
	const navigate = useNavigate({ from: "/admin/users/" });
	const { after, before, limit = 10, search, role, isPremium } = useSearch({ from: "/admin/_superadmin/users/" });

	const query = useQuery(
		orpc.admin.users.list.queryOptions({
			input: { after, before, limit, search, role, isPremium },
			placeholderData: keepPreviousData,
		}),
	);

	const { setFilter, reset, handleNext, handlePrevious } = useListSearch(
		navigate,
		{ search, role, isPremium },
		limit,
		query.isPlaceholderData ? undefined : query.data?.pageInfo,
	);

	return {
		data: query.data,
		tableState: adminTableState(query),
		searchInput: search ?? "",
		role,
		isPremium,
		handleSearch: (value: string) => setFilter("search", value),
		handleRoleChange: (value: string) => setFilter("role", isValidRole(value) ? value : undefined),
		handlePremiumChange: (value: string) => setFilter("isPremium", value === "all" ? undefined : value === "true"),
		handleReset: reset,
		handleNext,
		handlePrevious,
	};
}
