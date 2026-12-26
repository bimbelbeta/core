import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { SubjectListItem } from "@/components/classes/classes-types";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";
import { saveStatusMeta } from "@/lib/save-status";

export function useReorderSubjects() {
	const queryClient = useQueryClient();
	const listQueryKey = orpc.subject.list.queryKey({
		input: {
			category: undefined,
			search: undefined,
			limit: 100,
		},
	});

	const reorderMutation = useMutation(
		orpc.admin.subject.reorder.mutationOptions({
			meta: saveStatusMeta,
			scope: { id: "reorder-subjects" },
			onMutate: ({ items }) => {
				queryClient.setQueryData(listQueryKey, (current) => {
					if (!current) return current;
					const itemById = new Map(current.items.map((item) => [item.id, item]));
					const reordered = items.flatMap(({ id, order }) => {
						const item = itemById.get(id);
						return item ? [{ ...item, order }] : [];
					});
					return { ...current, items: reordered };
				});
			},
			onError: (error) => {
				toast.error(`Urutan kelas gagal disimpan: ${getErrorMessage(error)}`);
			},
			onSettled: () => {
				if (queryClient.isMutating({ mutationKey: orpc.admin.subject.reorder.mutationKey() }) > 1) return;
				return queryClient.invalidateQueries({ queryKey: orpc.subject.list.key() });
			},
		}),
	);

	return (items: SubjectListItem[]) => {
		if (items.length === 0) return;

		reorderMutation.mutate({
			items: items.map((item, index) => ({ id: item.id, order: index + 1 })),
		});
	};
}
