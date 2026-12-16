import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/lib/orpc";

export const RANKING_PAGE_SIZE = 10;

export function useRankingOverview(tryoutId: number) {
	return useQuery({
		...orpc.tryout.ranking.queryOptions({ input: { id: tryoutId, limit: RANKING_PAGE_SIZE } }),
		retry: false,
		meta: { skipErrorToast: true },
	});
}
