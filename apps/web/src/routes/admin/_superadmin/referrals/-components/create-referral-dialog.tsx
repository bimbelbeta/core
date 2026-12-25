import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { AdminFieldRow } from "@/components/admin/admin-page";
import { Button } from "@/components/ui/button";
import { DateTimePicker } from "@/components/ui/date-picker";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";

export function CreateReferralDialog({ onSuccess }: { onSuccess: () => void }) {
	const [open, setOpen] = useState(false);
	const [code, setCode] = useState("");
	const [premiumDays, setPremiumDays] = useState<number | null>(null);
	const [maxUsages, setMaxUsages] = useState<number | null>(null);
	const [validUntil, setValidUntil] = useState<Date | null>(null);

	const createMutation = useMutation(
		orpc.admin.referral.create.mutationOptions({
			onSuccess: () => {
				toast.success("Kode referal berhasil dibuat.");
				setOpen(false);
				setCode("");
				setPremiumDays(null);
				setMaxUsages(null);
				setValidUntil(null);
				onSuccess();
			},
			onError: (err) => toast.error(getErrorMessage(err)),
		}),
	);

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		if (premiumDays === null || premiumDays < 1) {
			toast.error("Durasi premium harus lebih dari 0 hari.");
			return;
		}
		if (code && !/^[A-Z0-9]+$/i.test(code)) {
			toast.error("Kode hanya boleh mengandung huruf dan angka.");
			return;
		}
		createMutation.mutate({
			code: code.toUpperCase() || undefined,
			premiumDays: Math.trunc(premiumDays),
			maxUsages: maxUsages === null ? null : Math.trunc(maxUsages),
			validUntil,
		});
	};

	return (
		<>
			<Button size="xs" onClick={() => setOpen(true)} id="create-referral-btn">
				Buat kode referal
			</Button>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent size="lg" aria-describedby={undefined}>
					<DialogHeader>
						<DialogTitle>Buat kode referal</DialogTitle>
					</DialogHeader>
					<form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
						<DialogBody>
							<AdminFieldRow
								label="Kode"
								htmlFor="ref-code"
								optional
								hint="Kosongkan untuk dibuat otomatis. Hanya huruf dan angka."
							>
								<Input
									id="ref-code"
									placeholder="Contoh: PREM30DAYS"
									value={code}
									onChange={(event) => setCode(event.target.value.toUpperCase().replaceAll(/[^A-Z0-9]/g, ""))}
								/>
							</AdminFieldRow>
							<AdminFieldRow label="Durasi premium (hari) *">
								<NumberInput
									id="ref-premium-days"
									min={1}
									placeholder="30"
									value={premiumDays}
									onValueChange={setPremiumDays}
									required
								/>
							</AdminFieldRow>
							<AdminFieldRow label="Maks. penggunaan" optional hint="Kosongkan untuk tak terbatas">
								<NumberInput
									id="ref-max-usages"
									min={1}
									placeholder="Tak terbatas"
									value={maxUsages}
									onValueChange={setMaxUsages}
								/>
							</AdminFieldRow>
							<AdminFieldRow
								label="Berlaku hingga"
								htmlFor="ref-valid-until"
								optional
								hint="Kosongkan untuk tanpa batas waktu"
							>
								<DateTimePicker id="ref-valid-until" value={validUntil} onValueChange={setValidUntil} />
							</AdminFieldRow>
						</DialogBody>
						<DialogFooter>
							<Button size="xs" isPending={createMutation.isPending} type="submit" id="submit-create-referral-btn">
								Buat kode
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
		</>
	);
}
