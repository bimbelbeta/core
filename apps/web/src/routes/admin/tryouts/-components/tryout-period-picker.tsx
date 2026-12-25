import { DatePicker } from "@/components/ui/date-picker";

export interface TryoutPeriod {
	startsAt: string | null;
	endsAt: string | null;
}

export function TryoutPeriodPicker({
	value: { startsAt, endsAt },
	onChange,
}: {
	value: TryoutPeriod;
	onChange: (value: TryoutPeriod) => void;
}) {
	return (
		<div className="grid gap-2 sm:grid-cols-2">
			<DatePicker
				label="Tanggal mulai"
				placeholder="Mulai"
				value={startsAt}
				onValueChange={(nextStart) => {
					const isPastEnd = nextStart !== null && endsAt !== null && nextStart > endsAt;
					onChange({ startsAt: nextStart, endsAt: isPastEnd ? null : endsAt });
				}}
			/>
			<DatePicker
				label="Tanggal selesai"
				placeholder="Selesai"
				min={startsAt ?? undefined}
				value={endsAt}
				onValueChange={(nextEnd) => onChange({ startsAt, endsAt: nextEnd })}
			/>
		</div>
	);
}
