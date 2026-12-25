import { useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc } from "@/lib/orpc";
import { saveStatusMeta } from "@/lib/save-status";

export function useReorderSubtests(tryoutId: number) {
	const queryClient = useQueryClient();
	const { queryKey } = orpc.admin.tryout.find.queryOptions({ input: { id: tryoutId } });

	return useMutation(
		orpc.admin.tryout.subtest.reorder.mutationOptions({
			meta: saveStatusMeta,
			scope: { id: `reorder-subtests-${tryoutId}` },
			onMutate: async ({ subtestIds }) => {
				await queryClient.cancelQueries({ queryKey });
				queryClient.setQueryData(
					queryKey,
					(current) =>
						current && {
							...current,
							subtests: subtestIds.flatMap((id) => current.subtests.find((subtest) => subtest.id === id) ?? []),
						},
				);
			},
			onSettled: () => {
				// While another reorder is queued, a refetch would put the older order back on screen.
				if (queryClient.isMutating({ mutationKey: orpc.admin.tryout.subtest.reorder.mutationKey() }) > 1) return;
				void queryClient.invalidateQueries({ queryKey });
			},
		}),
	);
}
