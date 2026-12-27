import type { PageInfo as ContractPageInfo } from "@bimbelbeta/contract/common/pagination";

type PageInfo =
	Partial<Pick<ContractPageInfo, "endCursor" | "startCursor" | "hasNextPage" | "hasPreviousPage">> | null | undefined;

type NavigateFn = (opts: { search: Record<string, unknown>; resetScroll?: boolean }) => Promise<void>;

/**
 * Returns handleNext/handlePrevious cursor-based pagination handlers.
 * Pass baseParams containing all active filter/search/limit params (without after/before),
 * and no pageInfo while the shown page is a placeholder: its cursors belong to the previous list.
 */
export function usePaginationNavigation(navigate: NavigateFn, pageInfo: PageInfo, baseParams: Record<string, unknown>) {
	const handleNext = () => {
		if (!pageInfo?.endCursor) return;
		void navigate({ search: { after: pageInfo.endCursor, ...baseParams }, resetScroll: false });
	};

	const handlePrevious = () => {
		if (!pageInfo?.startCursor) return;
		void navigate({ search: { before: pageInfo.startCursor, ...baseParams }, resetScroll: false });
	};

	return { handleNext, handlePrevious };
}
