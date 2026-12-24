import { skipToken, useQuery } from "@tanstack/react-query";
import { orpc } from "@/lib/orpc";

export const RANKING_PAGE_SIZE = 10;

export function useRankingOverview(tryoutId: number | undefined) {
	return useQuery(
		orpc.tryout.ranking.queryOptions({
			input: tryoutId === undefined ? skipToken : { id: tryoutId, limit: RANKING_PAGE_SIZE },
		}),
	);
}
