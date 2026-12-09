import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import type { ContentListItem } from "@/components/classes/classes-types";
import { toast } from "@/components/ui/toast";
import { orpc } from "@/lib/orpc";

type DeleteContentDialogProps = {
	item: ContentListItem | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

export function DeleteContentDialog({ item, open, onOpenChange }: DeleteContentDialogProps) {
	const queryClient = useQueryClient();

	const deleteMutation = useMutation(
		orpc.admin.content.remove.mutationOptions({
			onSuccess: (data) => {
				toast.success(data.message);
				queryClient.invalidateQueries({ queryKey: orpc.subject.listContent.key() });
				onOpenChange(false);
			},
			onError: (error) => {
				toast.error(error.message || "Gagal menghapus konten");
			},
		}),
	);

	return (
		<AdminDeleteConfirm
			open={open}
			onOpenChange={onOpenChange}
			title="Hapus Konten?"
			description={`Apakah Anda yakin ingin menghapus konten "${item?.title}"? Tindakan ini tidak dapat dibatalkan.`}
			onConfirm={async () => item && deleteMutation.mutateAsync({ id: item.id })}
		/>
	);
}
