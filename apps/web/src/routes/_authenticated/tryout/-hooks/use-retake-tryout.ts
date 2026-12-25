import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { orpc } from "@/lib/orpc";

export function useRetakeTryout() {
	const router = useRouter();
	const queryClient = useQueryClient();

	return useMutation(
		orpc.tryout.start.mutationOptions({
			onSuccess: (attempt) => {
				// The exam page would read the finished attempt from the cache and go straight back to its results.
				queryClient.removeQueries({ queryKey: orpc.tryout.find.key({ input: { id: attempt.tryoutId } }) });
				void queryClient.invalidateQueries({ queryKey: orpc.tryout.key() });
				void router.navigate({ to: "/tryout/$tryoutId", params: { tryoutId: attempt.tryoutId.toString() } });
			},
		}),
	);
}
