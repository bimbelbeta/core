import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Typography } from "@/components/ui/typography";

type FieldError = string | { message?: string } | undefined;

interface AuthFormFieldProps extends Omit<ComponentProps<typeof Input>, "id" | "name" | "value" | "onChange"> {
	name: string;
	label: string;
	value: string;
	onValueChange: (value: string) => void;
	errors: ReadonlyArray<FieldError>;
}

export function AuthFieldErrors({ errors }: { errors: ReadonlyArray<FieldError> }) {
	return errors.map((error) => {
		const message = typeof error === "string" ? error : error?.message;
		return (
			<Typography key={message} variant="caption" tone="destructive">
				{message}
			</Typography>
		);
	});
}

export function AuthFormField({ name, label, value, onValueChange, errors, ...inputProps }: AuthFormFieldProps) {
	return (
		<div className="space-y-2">
			<Label htmlFor={name}>{label}</Label>
			<Input
				id={name}
				name={name}
				value={value}
				onChange={(event) => onValueChange(event.target.value)}
				{...inputProps}
			/>
			<AuthFieldErrors errors={errors} />
		</div>
	);
}

interface AuthEmailFieldProps {
	name: string;
	value: string;
	onValueChange: (value: string) => void;
	onBlur: () => void;
	errors: ReadonlyArray<FieldError>;
}

export function AuthEmailField({ name, value, onValueChange, onBlur, errors }: AuthEmailFieldProps) {
	return (
		<AuthFormField
			name={name}
			label="Email"
			type="email"
			size="lg"
			placeholder="nama@email.com"
			autoComplete="email"
			autoCapitalize="none"
			spellCheck={false}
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
