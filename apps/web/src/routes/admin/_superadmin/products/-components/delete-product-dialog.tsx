import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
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
			isPending={deleteMutation.isPending}
			onConfirm={() => deleteMutation.mutate({ productId })}
		/>
	);
}
