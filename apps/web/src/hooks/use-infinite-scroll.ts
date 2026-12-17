import type { QuestionType, SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useCallback, useRef } from "react";
import { orpc } from "@/lib/orpc";

const initialPageParam = (): string | undefined => undefined;

export function useInfiniteQuestions({
	search,
	category,
	type,
	excludeIds,
	threshold = 200,
}: {
	search?: string;
	category?: SubjectCategory;
	type?: QuestionType;
	excludeIds?: number[];
	threshold?: number;
}) {
	const scrollRef = useRef<HTMLDivElement>(null);

	const { data, isPending, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery(
		orpc.admin.tryout.questions.list.infiniteOptions({
			input: (pageParam) => ({
				after: pageParam,
				limit: 20,
				search: search || undefined,
				category,
				type,
				excludeIds: excludeIds && excludeIds.length > 0 ? excludeIds : undefined,
			}),
			getNextPageParam: (lastPage) => (lastPage.pageInfo.hasNextPage ? lastPage.pageInfo.endCursor : undefined),
			initialPageParam: initialPageParam(),
		}),
	);

	const questions = data?.pages.flatMap((page) => page.items) ?? [];

	const handleScroll = useCallback(() => {
		const el = scrollRef.current;
		if (!el || isFetchingNextPage || !hasNextPage) return;
		if (el.scrollHeight - el.scrollTop - el.clientHeight < threshold) {
			void fetchNextPage();
		}
	}, [isFetchingNextPage, hasNextPage, fetchNextPage, threshold]);

	return { questions, isPending, isFetchingNextPage, scrollRef, handleScroll };
}
