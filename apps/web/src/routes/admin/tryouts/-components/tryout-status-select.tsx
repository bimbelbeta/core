import { TRYOUT_STATUSES, TryoutStatusSchema } from "@bimbelbeta/contract/common/enums";
import type { TryoutStatus as TryoutStatusValue } from "@bimbelbeta/contract/common/enums";
import { AdminStatusLabel } from "@/components/admin/admin-status";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface TryoutStatusSelectProps {
	id: string;
	value: TryoutStatusValue;
	onChange: (value: TryoutStatusValue) => void;
}

export function TryoutStatusSelect({ id, value, onChange }: TryoutStatusSelectProps) {
	return (
		<Select value={value} onValueChange={(nextStatus) => onChange(TryoutStatusSchema.assert(nextStatus))}>
			<SelectTrigger id={id} className="w-full">
				<SelectValue placeholder="Pilih status">
					<AdminStatusLabel status={value} />
				</SelectValue>
			</SelectTrigger>
			<SelectContent>
				{TRYOUT_STATUSES.map((status) => (
					<SelectItem key={status} value={status}>
						<AdminStatusLabel status={status} />
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
