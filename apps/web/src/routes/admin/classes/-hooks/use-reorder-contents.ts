import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ContentListItem } from "@/components/classes/classes-types";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";
import { saveStatusMeta } from "@/lib/save-status";
import { subjectContentsOptions } from "./use-subject-contents";

export function useReorderContents(subjectId: number) {
	const queryClient = useQueryClient();

	const reorderMutation = useMutation(
		orpc.admin.content.reorder.mutationOptions({
			meta: saveStatusMeta,
			onMutate: ({ items }) => {
				queryClient.setQueryData(subjectContentsOptions(subjectId, "").queryKey, (current) => {
					if (!current) return current;
					const itemById = new Map(current.pages.flatMap((page) => page.items).map((item) => [item.id, item]));
					const reordered = items.flatMap(({ id, order }) => {
						const item = itemById.get(id);
						return item ? [{ ...item, order }] : [];
					});
					return {
						...current,
						pages: current.pages.map((page) => ({ ...page, items: reordered.splice(0, page.items.length) })),
					};
				});
			},
			onError: (error) => {
				toast.error(`Urutan konten gagal disimpan: ${getErrorMessage(error)}`);
			},
			onSettled: () => queryClient.invalidateQueries({ queryKey: orpc.subject.listContent.key() }),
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
