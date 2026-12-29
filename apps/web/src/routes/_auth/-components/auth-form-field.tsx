import type { ComponentProps } from "react";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type AuthFieldError = string | { message?: string } | undefined;

interface AuthFormFieldProps extends Omit<ComponentProps<typeof Input>, "id" | "name" | "value" | "onChange"> {
	name: string;
	label: string;
	value: string;
	onValueChange: (value: string) => void;
	errors: readonly AuthFieldError[];
}

export function AuthFormField({ name, label, value, onValueChange, errors, ...inputProps }: AuthFormFieldProps) {
	return (
		<Field name={name} invalid={errors.length > 0 ? true : undefined}>
			<FieldLabel>{label}</FieldLabel>
			<Input value={value} onValueChange={(next) => onValueChange(next)} {...inputProps} />
			<FieldError errors={errors} />
		</Field>
	);
}

interface AuthEmailFieldProps {
	name: string;
	value: string;
	onValueChange: (value: string) => void;
	onBlur: () => void;
	errors: readonly AuthFieldError[];
	enterKeyHint?: ComponentProps<typeof Input>["enterKeyHint"];
}

export function AuthEmailField({ name, value, onValueChange, onBlur, errors, enterKeyHint }: AuthEmailFieldProps) {
	return (
		<AuthFormField
			name={name}
			label="Email"
			type="email"
			inputMode="email"
			size="lg"
			placeholder="nama@email.com"
			autoComplete="email"
			autoCapitalize="none"
			spellCheck={false}
			enterKeyHint={enterKeyHint}
			value={value}
			onBlur={() => {
				onValueChange(value.trim());
				onBlur();
			}}
			onValueChange={onValueChange}
			errors={errors}
		/>
	);
}
