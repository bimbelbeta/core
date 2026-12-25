interface ListQuery {
	data: { items: unknown[] } | undefined;
	isLoading: boolean;
	isPlaceholderData: boolean;
	isLoadingError: boolean;
	error: Error | null;
	refetch: () => void;
}

/** Maps a list query to the loading, error and empty props of `AdminTableBody`. */
export function adminTableState({ data, isLoading, isPlaceholderData, isLoadingError, error, refetch }: ListQuery) {
	return {
		isLoading,
		isPlaceholderData,
		isError: isLoadingError,
		error,
		onRetry: refetch,
		isEmpty: !isLoading && data?.items.length === 0,
	};
}
