import { type TryoutStatus as TryoutStatusValue, TryoutStatusSchema } from "@bimbelbeta/contract/common/enums";
import { TryoutStatus } from "@/components/admin/tryout-status";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TRYOUT_STATUS_BADGE } from "@/lib/schemas";

interface TryoutStatusSelectProps {
	id: string;
	value: TryoutStatusValue;
	onChange: (value: TryoutStatusValue) => void;
}

export function TryoutStatusSelect({ id, value, onChange }: TryoutStatusSelectProps) {
	return (
		<Select value={value} onValueChange={(val) => onChange(TryoutStatusSchema.assert(val))}>
			<SelectTrigger id={id} className="w-full">
				<SelectValue placeholder="Pilih status">
					<TryoutStatus status={value} />
				</SelectValue>
			</SelectTrigger>
			<SelectContent>
				{Object.keys(TRYOUT_STATUS_BADGE).map((statusKey) => (
					<SelectItem key={statusKey} value={statusKey}>
						<TryoutStatus status={TryoutStatusSchema.assert(statusKey)} />
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
