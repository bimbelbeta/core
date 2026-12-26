import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import { addDays, addMonths, DatePicker, todayDate, toISODate } from "@/components/ui/date-picker";
import {
	Dialog,
	DialogBody,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useDone } from "@/components/ui/use-done";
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
	onSuccess: () => Promise<void>;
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
	const [isDone, showDone] = useDone();
	const today = todayDate();
	const currentEnd = toISODate(currentPremiumExpiry);
	const extendFrom = currentEnd !== undefined && currentEnd > today ? currentEnd : today;

	const updateMutation = useMutation(
		orpc.admin.users.update.mutationOptions({
			onSuccess: async () => {
				await onSuccess();
				await showDone("Premium diberikan");
				reset();
				onOpenChange(false);
			},
		}),
	);

	const reset = () => {
		setDate(null);
		setPreset(null);
		updateMutation.reset();
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(value) => {
				if (!value) reset();
				onOpenChange(value);
			}}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Berikan premium</DialogTitle>
				</DialogHeader>
				<DialogBody>
					<DialogDescription>
						{userName} ·{" "}
						{currentPremiumExpiry ? `Premium hingga ${formatDateMedium(currentPremiumExpiry)}` : "Belum premium"}
					</DialogDescription>
					<div className="flex flex-col gap-2">
						<Label id="grant-premium-duration">Durasi</Label>
						<ToggleGroup
							variant="card"
							aria-labelledby="grant-premium-duration"
							value={preset}
							onValueChange={(value) => {
								const chosen = PRESETS.find((item) => item.value === value);
								if (!chosen) return;
								setPreset(chosen.value);
								setDate(addMonths(extendFrom, chosen.months));
							}}
							className="grid grid-cols-2 sm:grid-cols-4"
						>
							{PRESETS.map((item) => (
								<ToggleGroupItem key={item.value} value={item.value}>
									<span className="text-sm font-semibold">+{item.label}</span>
									<span className="text-muted-foreground text-xs font-normal group-data-checked/toggle-card:text-white/80">
										{formatDateMedium(localDateFromISO(addMonths(extendFrom, item.months)))}
									</span>
								</ToggleGroupItem>
							))}
						</ToggleGroup>
					</div>
					<div className="flex flex-col gap-2">
						<Label htmlFor="grant-premium-date">Berakhir pada</Label>
						<DatePicker
							id="grant-premium-date"
							placeholder="Pilih tanggal"
							min={addDays(today, 1)}
							value={date}
							onValueChange={(selected) => {
								setDate(selected);
								setPreset(null);
							}}
						/>
					</div>
				</DialogBody>
				<DialogFooter>
					<ActionError error={updateMutation.error} />
					<DialogClose
						render={
							<Button variant="outline" size="xs">
								Batal
							</Button>
						}
					/>
					<Button
						size="xs"
						isPending={updateMutation.isPending}
						isDone={isDone}
						onClick={() =>
							updateMutation.mutate({
								userId,
								premiumExpiresAt: date ? localDateFromISO(date) : null,
							})
						}
						disabled={!date}
					>
						Berikan premium
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
