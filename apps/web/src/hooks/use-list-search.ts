import { usePaginationNavigation } from "@/hooks/use-pagination-navigation";
import { withoutSearchKey } from "@/lib/tanstack-router-utils";

type PageInfo = Parameters<typeof usePaginationNavigation>[1];
type NavigateFn = Parameters<typeof usePaginationNavigation>[0];

export function listSearchParams(filters: Record<string, unknown>, limit: number): Record<string, unknown> {
	return {
		...Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined && value !== "")),
		limit,
	};
}

export function useListSearch<F extends Record<string, unknown>>(
	navigate: NavigateFn,
	filters: F,
	limit: number,
	pageInfo: PageInfo,
) {
	const baseParams = listSearchParams(filters, limit);

	const setFilter = <K extends keyof F & string>(key: K, value: F[K] | undefined) => {
		const rest = withoutSearchKey(baseParams, key);
		navigate({ search: value === undefined || value === "" ? rest : { ...rest, [key]: value } });
	};

	const reset = () => navigate({ search: { limit } });

	const { handleNext, handlePrevious } = usePaginationNavigation(navigate, pageInfo, baseParams);

	return { setFilter, reset, handleNext, handlePrevious };
}
