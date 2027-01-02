import { QuestionTypeSchema, SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { adminTableState } from "@/components/admin/admin-table-state";
import { useListSearch } from "@/hooks/use-list-search";
import { orpc } from "@/lib/orpc";

export function useQuestionsSearch() {
	const navigate = useNavigate({ from: "/admin/questions/" });
	const { after, before, limit = 10, search, type, category, tag } = useSearch({ from: "/admin/questions/" });

	const query = useQuery(
		orpc.admin.tryout.questions.list.queryOptions({
			input: { after, before, limit, search, type, category, tag },
			placeholderData: keepPreviousData,
		}),
	);

	const { setFilter, reset, handleNext, handlePrevious } = useListSearch(
		navigate,
		{ search, type, category, tag },
		limit,
		query.isPlaceholderData ? undefined : query.data?.pageInfo,
	);

	return {
		data: query.data,
		tableState: adminTableState(query),
		pageInfo: query.data?.pageInfo,
		searchParams: { search, questionType: type, category, tag },
		handleSearch: (value: string) => setFilter("search", value),
		handleTypeChange: (value: string) => setFilter("type", QuestionTypeSchema.allows(value) ? value : undefined),
		handleCategoryChange: (value: string) =>
			setFilter("category", SubjectCategorySchema.allows(value) ? value : undefined),
		handleTagChange: (value: string | undefined) => setFilter("tag", value?.trim() || undefined),
		handleNext,
		handlePrevious,
		handleReset: reset,
	};
}
