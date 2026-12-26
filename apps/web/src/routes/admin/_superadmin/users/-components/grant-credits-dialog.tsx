import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { AdminFieldRow } from "@/components/admin/admin-page";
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
import { NumberInput } from "@/components/ui/number-input";
import { useDone } from "@/components/ui/use-done";
import { orpc } from "@/lib/orpc";

interface GrantCreditsDialogProps {
	userId: string;
	userName: string;
	currentCredits: number | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => Promise<void>;
}

export function GrantCreditsDialog({
	userId,
	userName,
	currentCredits,
	open,
	onOpenChange,
	onSuccess,
}: GrantCreditsDialogProps) {
	const [amount, setAmount] = useState<number | null>(1);
	const [isDone, showDone] = useDone();

	const adjustCreditsMutation = useMutation(
		orpc.admin.credit.adjust.mutationOptions({
			onSuccess: async () => {
				await onSuccess();
				await showDone("Kredit ditambahkan");
				setAmount(1);
				onOpenChange(false);
			},
		}),
	);

	return (
		<Dialog
			open={open}
			onOpenChange={(value) => {
				if (!value) {
					setAmount(1);
					adjustCreditsMutation.reset();
				}
				onOpenChange(value);
			}}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Tambah kredit</DialogTitle>
				</DialogHeader>
				<DialogBody>
					<DialogDescription>Tambahkan kredit tryout untuk "{userName}".</DialogDescription>
					<AdminFieldRow label="Jumlah kredit" hint={`Saldo saat ini ${currentCredits ?? 0} kredit`}>
						<NumberInput min={1} value={amount} onValueChange={setAmount} showControls />
					</AdminFieldRow>
				</DialogBody>
				<DialogFooter>
					<ActionError error={adjustCreditsMutation.error} />
					<Button
						size="xs"
						isPending={adjustCreditsMutation.isPending}
						isDone={isDone}
						onClick={() => amount !== null && adjustCreditsMutation.mutate({ userId, amount })}
						disabled={amount === null || amount < 1}
					>
						Tambah kredit
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
