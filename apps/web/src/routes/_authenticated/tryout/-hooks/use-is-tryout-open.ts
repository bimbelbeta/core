import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/lib/orpc";

export function useIsTryoutOpen(tryoutId: number | undefined) {
	const tryoutsQuery = useQuery({
		...orpc.tryout.list.queryOptions({ input: { limit: 100 } }),
		enabled: tryoutId !== undefined,
		retry: false,
		meta: { skipErrorToast: true },
	});
	return tryoutsQuery.data?.items.find((item) => item.id === tryoutId)?.isOpen;
}
