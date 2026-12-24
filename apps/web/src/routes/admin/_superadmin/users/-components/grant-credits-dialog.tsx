import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { AdminFieldRow } from "@/components/admin/admin-page";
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
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

interface GrantCreditsDialogProps {
	userId: string;
	userName: string;
	currentCredits: number | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => void;
}

export function GrantCreditsDialog({
	userId,
	userName,
	currentCredits,
	open,
	onOpenChange,
	onSuccess,
}: GrantCreditsDialogProps) {
	const [amount, setAmount] = useState(1);

	const adjustCreditsMutation = useMutation(
		orpc.admin.credit.adjust.mutationOptions({
			onSuccess: () => {
				toast.success("Kredit berhasil ditambahkan");
				setAmount(1);
				onSuccess();
				onOpenChange(false);
			},
			onError: (err) => {
				toast.error(getErrorMessage(err));
			},
		}),
	);

	return (
		<Dialog
			open={open}
			onOpenChange={(value) => {
				if (!value) setAmount(1);
				onOpenChange(value);
			}}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Tambah kredit</DialogTitle>
				</DialogHeader>
				<DialogBody>
					<DialogDescription>Tambahkan kredit tryout untuk "{userName}".</DialogDescription>
					<AdminFieldRow
						label="Jumlah kredit"
						htmlFor="grant-credits"
						hint={`Saldo saat ini ${currentCredits ?? 0} kredit`}
					>
						<Input
							id="grant-credits"
							type="number"
							min={1}
							value={amount}
							onChange={(event) => setAmount(event.target.valueAsNumber)}
						/>
					</AdminFieldRow>
				</DialogBody>
				<DialogFooter>
					<Button
						size="xs"
						isPending={adjustCreditsMutation.isPending}
						onClick={() => adjustCreditsMutation.mutate({ userId, amount })}
						disabled={!amount || amount < 1}
					>
						Tambah kredit
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
