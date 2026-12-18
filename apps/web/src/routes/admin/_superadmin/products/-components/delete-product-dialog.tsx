import { useMutation } from "@tanstack/react-query";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import { toast } from "@/components/ui/toast";
import { orpc } from "@/lib/orpc";

interface DeleteProductDialogProps {
	productId: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => void;
}

export function DeleteProductDialog({ productId, open, onOpenChange, onSuccess }: DeleteProductDialogProps) {
	const deleteMutation = useMutation(
		orpc.admin.products.remove.mutationOptions({
			onSuccess: () => {
				toast.success("Product berhasil dihapus");
				onSuccess();
				onOpenChange(false);
			},
			onError: (err) => {
				toast.error(err.message);
			},
		}),
	);

	return (
		<AdminDeleteConfirm
			open={open}
			onOpenChange={onOpenChange}
			title="Hapus Produk"
			description="Produk akan dihapus secara soft delete dan dapat dipulihkan kembali."
			onConfirm={async () => {
				await deleteMutation.mutateAsync({ productId });
			}}
		/>
	);
}
