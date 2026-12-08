import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Typography } from "@/components/ui/typography";

interface AuthFormFieldProps extends Omit<ComponentProps<typeof Input>, "id" | "name" | "value" | "onChange"> {
	name: string;
	label: string;
	value: string;
	onValueChange: (value: string) => void;
	errors: ReadonlyArray<{ message?: string } | undefined>;
}

export function AuthFormField({ name, label, value, onValueChange, errors, ...inputProps }: AuthFormFieldProps) {
	return (
		<div className="space-y-2">
			<Label htmlFor={name}>{label}</Label>
			<Input id={name} name={name} value={value} onChange={(e) => onValueChange(e.target.value)} {...inputProps} />
			{errors.map((error) => (
				<Typography key={error?.message} variant="caption" tone="destructive">
					{error?.message}
				</Typography>
			))}
		</div>
	);
}
