import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Typography } from "@/components/ui/typography";

export function ContentTitleField({
	name,
	value,
	onBlur,
	onChange,
	errors,
}: {
	name: string;
	value: string;
	onBlur: () => void;
	onChange: (value: string) => void;
	errors: ReadonlyArray<{ message?: string } | undefined>;
}) {
	return (
		<div className="space-y-2">
			<Label htmlFor={name}>Judul</Label>
			<Input
				id={name}
				name={name}
				value={value}
				onBlur={onBlur}
				onChange={(e) => onChange(e.target.value)}
				placeholder="Masukkan judul konten"
			/>
			{errors.map((error) => (
				<Typography key={error?.message} tone="destructive">
					{error?.message}
				</Typography>
			))}
		</div>
	);
}
