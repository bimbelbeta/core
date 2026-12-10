import { QuestionTypeSchema, SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useListSearch } from "@/hooks/use-list-search";
import { orpc } from "@/lib/orpc";

export function useQuestionsSearch() {
	const navigate = useNavigate({ from: "/admin/questions/" });
	const { after, before, limit = 10, search, type, category, tag } = useSearch({ from: "/admin/questions/" });

	const query = useQuery(
		orpc.admin.tryout.questions.list.queryOptions({
			input: { after, before, limit, search, type, category, tag },
		}),
	);

	const { setFilter, reset, handleNext, handlePrevious } = useListSearch(
		navigate,
		{ search, type, category, tag },
		limit,
		query.data?.pageInfo,
	);

	return {
		...query,
		pageInfo: query.data?.pageInfo,
		searchParams: { search, questionType: type, category, tag },
		handleSearch: (value: string) => setFilter("search", value),
		handleTypeChange: (value: string) => setFilter("type", QuestionTypeSchema.allows(value) ? value : undefined),
		handleCategoryChange: (value: string) =>
			setFilter("category", SubjectCategorySchema.allows(value) ? value : undefined),
		handleNext,
		handlePrevious,
		handleReset: reset,
	};
}
