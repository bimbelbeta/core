import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

const initialPageParam = (): string | undefined => undefined;

export function subjectContentsOptions(subjectId: number, search: string) {
	return orpc.subject.listContent.infiniteOptions({
		input: (pageParam) => ({
			subjectId,
			search: search || undefined,
			limit: 20,
			after: pageParam,
		}),
		initialPageParam: initialPageParam(),
		getNextPageParam: (lastPage) =>
			lastPage.pageInfo.hasNextPage ? (lastPage.pageInfo.endCursor ?? undefined) : undefined,
	});
}

export function useSubjectContents() {
	const { subjectId: rawSubjectId } = useParams({ from: "/admin/classes/$subjectId/" });
	const subjectId = parseRouteParamToNumber(rawSubjectId);
	const { q: query = "" } = useSearch({ from: "/admin/classes/$subjectId/" });
	const navigate = useNavigate({ from: "/admin/classes/$subjectId/" });

	const handleSearchUpdate = (updates: { q?: string }) => {
		const newQ = updates.q !== undefined ? updates.q : query;
		void navigate({
			search: newQ ? { q: newQ } : {},
		});
	};

	const contents = useInfiniteQuery(subjectContentsOptions(subjectId, query));

	return { subjectId, searchQuery: query, updateSearch: handleSearchUpdate, contents };
}
