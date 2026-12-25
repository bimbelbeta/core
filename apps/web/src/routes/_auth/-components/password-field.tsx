import type { ComponentProps } from "react";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "@/components/ui/password-input";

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
	errors: readonly (string | { message?: string } | undefined)[];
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
		<Field name={name} invalid={errors.length > 0 ? true : undefined}>
			<FieldLabel>{label}</FieldLabel>
			<PasswordInput
				name={name}
				value={value}
				onValueChange={(next) => onValueChange(next)}
				autoComplete={autoComplete}
				disabled={disabled}
				readOnly={readOnly}
				required={required}
			>
				<PasswordInputControl autoCapitalize="none" autoCorrect="off" spellCheck={false} {...inputProps} />
				<PasswordInputToggle aria-label={`Tampilkan ${labelLower}`} />
			</PasswordInput>
			<FieldError errors={errors} />
		</Field>
	);
}
