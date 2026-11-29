import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { ContentListItem } from "@/components/classes/classes-types";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle className="text-base">Hapus Konten?</AlertDialogTitle>
					<AlertDialogDescription>
						Apakah Anda yakin ingin menghapus konten "{item?.title}"? Tindakan ini tidak dapat dibatalkan.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel size="xs">Batal</AlertDialogCancel>
					<AlertDialogAction
						size="xs"
						isPending={deleteMutation.isPending}
						onClick={() => {
							if (item) {
								deleteMutation.mutate({ id: item.id });
							}
						}}
						disabled={deleteMutation.isPending}
					>
						Hapus
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
