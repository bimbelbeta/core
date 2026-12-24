import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

export function useRetakeTryout() {
	const router = useRouter();
	const queryClient = useQueryClient();

	return useMutation(
		orpc.tryout.start.mutationOptions({
			onSuccess: (attempt) => {
				void queryClient.invalidateQueries({ queryKey: orpc.tryout.key() });
				void router.navigate({ to: "/tryout/$tryoutId", params: { tryoutId: attempt.tryoutId.toString() } });
			},
			onError: (error) => {
				toast.error(getErrorMessage(error));
			},
		}),
	);
}
