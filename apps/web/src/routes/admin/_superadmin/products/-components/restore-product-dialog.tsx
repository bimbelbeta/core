import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { ActionError } from "@/components/ui/action-error";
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
import { useDone } from "@/components/ui/use-done";
import { orpc } from "@/lib/orpc";

interface RestoreProductDialogProps {
	productId: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => Promise<void>;
}

export function RestoreProductDialog({ productId, open, onOpenChange, onSuccess }: RestoreProductDialogProps) {
	const [isDone, showDone] = useDone();
	const restoreMutation = useMutation(
		orpc.admin.products.restore.mutationOptions({
			onSuccess: async () => {
				await onSuccess();
				await showDone("Produk dipulihkan");
				onOpenChange(false);
			},
		}),
	);

	const handleOpenChange = (nextOpen: boolean) => {
		if (!nextOpen) restoreMutation.reset();
		onOpenChange(nextOpen);
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent size="xs">
				<DialogHeader>
					<DialogTitle>Pulihkan produk</DialogTitle>
				</DialogHeader>
				<DialogBody>
					<DialogDescription>Produk ini akan muncul kembali di daftar produk aktif.</DialogDescription>
				</DialogBody>
				<DialogFooter>
					<ActionError error={restoreMutation.error} />
					<Button size="xs" variant="outline" onClick={() => handleOpenChange(false)}>
						Batal
					</Button>
					<Button
						size="xs"
						isPending={restoreMutation.isPending}
						isDone={isDone}
						icon={<ArrowCounterClockwiseIcon className="size-3.5" />}
						variant="outline"
						onClick={() => restoreMutation.mutate({ productId })}
					>
						Pulihkan
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
