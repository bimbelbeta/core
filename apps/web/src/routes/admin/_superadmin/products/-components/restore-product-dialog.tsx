import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { orpc } from "@/lib/orpc";

interface RestoreProductDialogProps {
	productId: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => void;
}

export function RestoreProductDialog({ productId, open, onOpenChange, onSuccess }: RestoreProductDialogProps) {
	const restoreMutation = useMutation(
		orpc.admin.products.restore.mutationOptions({
			onSuccess: () => {
				toast.success("Product berhasil dipulihkan");
				onSuccess();
				onOpenChange(false);
			},
			onError: (err) => {
				toast.error(err.message);
			},
		}),
	);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent size="xs">
				<DialogHeader>
					<DialogTitle>Restore Product</DialogTitle>
				</DialogHeader>
				<DialogBody>
					<DialogDescription>
						Product ini akan dipulihkan dan akan muncul kembali di daftar product aktif.
					</DialogDescription>
				</DialogBody>
				<DialogFooter>
					<Button size="xs" variant="outline" onClick={() => onOpenChange(false)}>
						Batal
					</Button>
					<Button
						size="xs"
						isPending={restoreMutation.isPending}
						icon={<ArrowCounterClockwiseIcon className="size-3.5" />}
						variant="outline"
						onClick={() => restoreMutation.mutate({ productId })}
					>
						Restore
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
