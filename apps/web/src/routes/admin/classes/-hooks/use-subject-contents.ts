import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

export function useSubjectContents() {
	const { subjectId: rawSubjectId } = useParams({ from: "/admin/classes/$subjectId/" });
	const subjectId = parseRouteParamToNumber(rawSubjectId);
	const { q = "", after } = useSearch({ from: "/admin/classes/$subjectId/" });
	const navigate = useNavigate({ from: "/admin/classes/$subjectId/" });

	const handleSearchUpdate = (updates: { q?: string; after?: string }) => {
		const newQ = updates.q !== undefined ? updates.q : q;
		const newAfter = updates.q !== undefined && updates.q !== q ? undefined : updates.after;

		navigate({
			search: newQ ? { q: newQ, after: newAfter } : { after: newAfter },
		});
	};

	const contents = useQuery(
		orpc.subject.listContent.queryOptions({
			input: {
				subjectId,
				search: q || undefined,
				limit: 20,
				after,
			},
		}),
	);

	return { subjectId, searchQuery: q, updateSearch: handleSearchUpdate, contents };
}
