import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { AdminFieldRow } from "@/components/admin/admin-page";
import { Button } from "@/components/ui/button";
import { addDays, addMonths, DatePicker, todayDate } from "@/components/ui/date-picker";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatDateMedium, localDateFromISO } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";

const PRESETS = [
	{ value: "1m", label: "1 bulan", months: 1 },
	{ value: "3m", label: "3 bulan", months: 3 },
	{ value: "1y", label: "1 tahun", months: 12 },
	{ value: "3y", label: "3 tahun", months: 36 },
] as const;

type Preset = (typeof PRESETS)[number]["value"];

interface GrantPremiumDialogProps {
	userId: string;
	userName: string;
	currentPremiumExpiry: Date | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSuccess: () => void;
}

export function GrantPremiumDialog({
	userId,
	userName,
	currentPremiumExpiry,
	open,
	onOpenChange,
	onSuccess,
}: GrantPremiumDialogProps) {
	const [date, setDate] = useState<string | null>(null);
	const [preset, setPreset] = useState<Preset | null>(null);

	const reset = () => {
		setDate(null);
		setPreset(null);
	};

	const updateMutation = useMutation(
		orpc.admin.users.update.mutationOptions({
			onSuccess: () => {
				toast.success("Premium berhasil diberikan");
				reset();
				onSuccess();
				onOpenChange(false);
			},
			onError: (err) => {
				toast.error(err.message);
			},
		}),
	);

	return (
		<Dialog
			open={open}
			onOpenChange={(value) => {
				if (!value) reset();
				onOpenChange(value);
			}}
		>
			<DialogContent size="lg">
				<DialogHeader>
					<DialogTitle>Grant Premium</DialogTitle>
					<DialogDescription>Berikan status premium untuk user "{userName}"</DialogDescription>
				</DialogHeader>
				<AdminFieldRow label="Durasi">
					<ToggleGroup
						aria-label="Durasi premium"
						value={preset}
						onValueChange={(value) => {
							const chosen = PRESETS.find((item) => item.value === value);
							if (!chosen) return;
							setPreset(chosen.value);
							setDate(addMonths(todayDate(), chosen.months));
						}}
						className="flex-wrap"
					>
						{PRESETS.map((item) => (
							<ToggleGroupItem key={item.value} value={item.value}>
								{item.label}
							</ToggleGroupItem>
						))}
					</ToggleGroup>
				</AdminFieldRow>
				<AdminFieldRow
					label="Tanggal expired"
					htmlFor="grant-premium-date"
					hint={
						currentPremiumExpiry
							? `Saat ini berakhir ${formatDateMedium(currentPremiumExpiry)}`
							: "User belum berstatus premium"
					}
				>
					<DatePicker
						id="grant-premium-date"
						placeholder="Pilih tanggal"
						min={addDays(todayDate(), 1)}
						value={date}
						onValueChange={(selected) => {
							setDate(selected);
							setPreset(null);
						}}
					/>
				</AdminFieldRow>
				<DialogFooter>
					<Button
						size="xs"
						isPending={updateMutation.isPending}
						onClick={() =>
							updateMutation.mutate({
								userId,
								premiumExpiresAt: date ? localDateFromISO(date) : null,
							})
						}
						disabled={updateMutation.isPending || !date}
					>
						{"Grant Premium"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
