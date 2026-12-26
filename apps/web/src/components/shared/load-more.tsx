import type { ReactNode } from "react";
import { ErrorState } from "./error-state";

interface LoadMoreProps {
	query: {
		error: Error | null;
		hasNextPage: boolean;
		isFetching: boolean;
		isFetchingNextPage: boolean;
		isFetchNextPageError: boolean;
		fetchNextPage: () => void;
	};
	errorTitle: string;
	/** Shown while the next page loads. */
	children: ReactNode;
}

/** Goes after an infinite list and loads its next page when the end of the list comes near. */
export function LoadMore({ query, errorTitle, children }: LoadMoreProps) {
	const { error, hasNextPage, isFetching, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = query;

	const observeEnd = (element: HTMLDivElement | null) => {
		if (!element) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry?.isIntersecting) fetchNextPage();
			},
			{ rootMargin: "400px", scrollMargin: "400px" },
		);
		observer.observe(element);
		return () => observer.disconnect();
	};

	if (isFetchingNextPage) return children;
	if (isFetchNextPageError) return <ErrorState title={errorTitle} error={error} onRetry={fetchNextPage} />;
	if (!hasNextPage || isFetching) return null;
	return <div ref={observeEnd} />;
}
