import { useMutation } from "@tanstack/react-query";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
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
				toast.success("Produk berhasil dihapus");
				onSuccess();
				onOpenChange(false);
			},
			onError: (err) => {
				toast.error(getErrorMessage(err));
			},
		}),
	);

	return (
		<AdminDeleteConfirm
			open={open}
			onOpenChange={onOpenChange}
			title="Hapus produk?"
			description="Produk ini disembunyikan dari daftar aktif dan dapat dipulihkan kembali."
			onConfirm={async () => {
				await deleteMutation.mutateAsync({ productId });
			}}
		/>
	);
}
