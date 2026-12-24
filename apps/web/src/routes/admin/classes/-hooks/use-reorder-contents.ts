import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ContentListItem } from "@/components/classes/classes-types";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

export function useReorderContents(subjectId: number) {
	const queryClient = useQueryClient();

	const reorderMutation = useMutation(
		orpc.admin.content.reorder.mutationOptions({
			onSuccess: (data) => {
				toast.success(data.message);
				void queryClient.invalidateQueries({ queryKey: orpc.subject.listContent.key() });
			},
			onError: (error) => {
				toast.error(getErrorMessage(error));
			},
		}),
	);

	return (items: ContentListItem[]) => {
		if (items.length === 0) return;

		reorderMutation.mutate({
			subjectId,
			items: items.map((item, index) => ({ id: item.id, order: index + 1 })),
		});
	};
}
