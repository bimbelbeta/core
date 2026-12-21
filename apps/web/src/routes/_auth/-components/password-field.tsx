import type { ComponentProps } from "react";
import { Label } from "@/components/ui/label";
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "@/components/ui/password-input";
import { AuthFieldErrors } from "./auth-form-field";

interface PasswordFieldProps extends Omit<
	ComponentProps<typeof PasswordInputControl>,
	"id" | "name" | "value" | "onChange" | "type" | "autoComplete" | "disabled" | "readOnly" | "required"
> {
	name: string;
	label: string;
	value: string;
	onValueChange: (value: string) => void;
	autoComplete?: ComponentProps<typeof PasswordInput>["autoComplete"];
	disabled?: boolean;
	readOnly?: boolean;
	required?: boolean;
	errors: ComponentProps<typeof AuthFieldErrors>["errors"];
}

export function PasswordField({
	name,
	label,
	value,
	onValueChange,
	autoComplete,
	disabled,
	readOnly,
	required,
	errors,
	...inputProps
}: PasswordFieldProps) {
	const labelLower = label.toLowerCase();

	return (
		<div className="space-y-2">
			<Label htmlFor={name}>{label}</Label>
			<PasswordInput
				name={name}
				value={value}
				onValueChange={(next) => onValueChange(next)}
				autoComplete={autoComplete}
				disabled={disabled}
				readOnly={readOnly}
				required={required}
			>
				<PasswordInputControl id={name} autoCapitalize="none" autoCorrect="off" spellCheck={false} {...inputProps} />
				<PasswordInputToggle aria-label={`Tampilkan ${labelLower}`} />
			</PasswordInput>
			<AuthFieldErrors errors={errors} />
		</div>
	);
}
