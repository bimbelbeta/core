import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { AdminFieldRow } from "@/components/admin/admin-page";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import { DateTimePicker } from "@/components/ui/date-picker";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { modalFormSurface } from "@/components/ui/surfaces";
import { useDone } from "@/components/ui/use-done";
import { orpc } from "@/lib/orpc";

export function CreateReferralDialog({ onSuccess }: { onSuccess: () => Promise<void> }) {
	const [isOpen, setIsOpen] = useState(false);
	const [code, setCode] = useState("");
	const [premiumDays, setPremiumDays] = useState<number | null>(null);
	const [maxUsages, setMaxUsages] = useState<number | null>(null);
	const [validUntil, setValidUntil] = useState<Date | null>(null);
	const [codeError, setCodeError] = useState<string | null>(null);
	const [premiumDaysError, setPremiumDaysError] = useState<string | null>(null);
	const [isDone, showDone] = useDone();

	const createMutation = useMutation(
		orpc.admin.referral.create.mutationOptions({
			onSuccess: async () => {
				await onSuccess();
				await showDone("Kode referal dibuat");
				setIsOpen(false);
				setCode("");
				setPremiumDays(null);
				setMaxUsages(null);
				setValidUntil(null);
				setCodeError(null);
				setPremiumDaysError(null);
			},
		}),
	);

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		const nextPremiumDaysError =
			premiumDays === null || premiumDays < 1 ? "Durasi premium harus lebih dari 0 hari." : null;
		const nextCodeError = code && !/^[A-Z0-9]+$/i.test(code) ? "Kode hanya boleh mengandung huruf dan angka." : null;
		setPremiumDaysError(nextPremiumDaysError);
		setCodeError(nextCodeError);
		if (nextPremiumDaysError || nextCodeError || premiumDays === null) return;
		createMutation.mutate({
			code: code.toUpperCase() || undefined,
			premiumDays: Math.trunc(premiumDays),
			maxUsages: maxUsages === null ? null : Math.trunc(maxUsages),
			validUntil,
		});
	};

	return (
		<>
			<Button size="xs" onClick={() => setIsOpen(true)} id="create-referral-btn">
				Buat kode referal
			</Button>
			<Dialog
				open={isOpen}
				onOpenChange={(nextOpen) => {
					if (!nextOpen) {
						createMutation.reset();
						setCodeError(null);
						setPremiumDaysError(null);
					}
					setIsOpen(nextOpen);
				}}
			>
				<DialogContent size="lg" aria-describedby={undefined}>
					<DialogHeader>
						<DialogTitle>Buat kode referal</DialogTitle>
					</DialogHeader>
					<form onSubmit={handleSubmit} className={modalFormSurface}>
						<DialogBody>
							<AdminFieldRow
								label="Kode"
								htmlFor="ref-code"
								optional
								hint="Kosongkan untuk dibuat otomatis. Hanya huruf dan angka."
								invalid={Boolean(codeError)}
							>
								<div className="flex flex-col gap-1.5">
									<Input
										id="ref-code"
										placeholder="Contoh: PREM30DAYS"
										value={code}
										onChange={(event) => {
											setCode(event.target.value.toUpperCase().replaceAll(/[^A-Z0-9]/g, ""));
											setCodeError(null);
										}}
									/>
									<FieldError errors={codeError ? [codeError] : []} />
								</div>
							</AdminFieldRow>
							<AdminFieldRow label="Durasi premium (hari) *" invalid={Boolean(premiumDaysError)}>
								<div className="flex flex-col gap-1.5">
									<NumberInput
										id="ref-premium-days"
										min={1}
										placeholder="30"
										value={premiumDays}
										onValueChange={(value) => {
											setPremiumDays(value);
											setPremiumDaysError(null);
										}}
										required
									/>
									<FieldError errors={premiumDaysError ? [premiumDaysError] : []} />
								</div>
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
							<ActionError error={createMutation.error} />
							<Button
								size="xs"
								isPending={createMutation.isPending}
								isDone={isDone}
								type="submit"
								id="submit-create-referral-btn"
							>
								Buat kode
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
		</>
	);
}
