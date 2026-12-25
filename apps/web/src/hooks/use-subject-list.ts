import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/lib/orpc";

export function useSubjectListQuery(activeFilter: SubjectCategory | "all", searchQuery: string) {
	return useQuery({
		...orpc.subject.list.queryOptions({
			input: {
				category: activeFilter === "all" ? undefined : activeFilter,
				search: searchQuery || undefined,
				limit: 100,
			},
		}),
		placeholderData: (previousData) => previousData,
		staleTime: 1000 * 60 * 5,
	});
}

export function buildSubjectSearchUpdates(
	current: { q?: string; category?: SubjectCategory },
	updates: { q?: string; category?: SubjectCategory },
) {
	return {
		q: "q" in updates ? updates.q || undefined : current.q || undefined,
		category: "category" in updates ? updates.category : current.category,
	};
}
