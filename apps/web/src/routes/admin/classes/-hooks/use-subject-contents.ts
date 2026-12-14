import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

export function useSubjectContents() {
	const { subjectId: rawSubjectId } = useParams({ from: "/admin/classes/$subjectId/" });
	const subjectId = parseRouteParamToNumber(rawSubjectId);
	const { q: query = "", after } = useSearch({ from: "/admin/classes/$subjectId/" });
	const navigate = useNavigate({ from: "/admin/classes/$subjectId/" });

	const handleSearchUpdate = (updates: { q?: string; after?: string }) => {
		const newQ = updates.q !== undefined ? updates.q : query;
		const newAfter = updates.q !== undefined && updates.q !== query ? undefined : updates.after;

		navigate({
			search: newQ ? { q: newQ, after: newAfter } : { after: newAfter },
		});
	};

	const contents = useQuery(
		orpc.subject.listContent.queryOptions({
			input: {
				subjectId,
				search: query || undefined,
				limit: 20,
				after,
			},
		}),
	);

	return { subjectId, searchQuery: query, updateSearch: handleSearchUpdate, contents };
}
