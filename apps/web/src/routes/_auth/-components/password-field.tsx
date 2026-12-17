import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { useState } from "react";
import type { ComponentProps } from "react";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { AuthFieldErrors } from "./auth-form-field";

interface PasswordFieldProps extends Omit<
	ComponentProps<typeof InputGroupInput>,
	"id" | "name" | "value" | "onChange" | "type"
> {
	name: string;
	label: string;
	value: string;
	onValueChange: (value: string) => void;
	errors: ComponentProps<typeof AuthFieldErrors>["errors"];
}

export function PasswordField({ name, label, value, onValueChange, errors, ...inputProps }: PasswordFieldProps) {
	const [showPassword, setShowPassword] = useState(false);
	const toggleLabel = `${showPassword ? "Sembunyikan" : "Tampilkan"} ${label.toLowerCase()}`;

	return (
		<div className="space-y-2">
			<Label htmlFor={name}>{label}</Label>
			<InputGroup size="lg">
				<InputGroupInput
					id={name}
					name={name}
					type={showPassword ? "text" : "password"}
					autoCapitalize="none"
					autoCorrect="off"
					spellCheck={false}
					value={value}
					onChange={(event) => onValueChange(event.target.value)}
					{...inputProps}
				/>
				<InputGroupAddon align="inline-end">
					<InputGroupButton
						size="icon-xs"
						onMouseDown={(event) => event.preventDefault()}
						onClick={() => setShowPassword((prev) => !prev)}
						aria-pressed={showPassword}
						aria-label={toggleLabel}
					>
						{showPassword ? (
							<EyeSlashIcon className="text-secondary-700" />
						) : (
							<EyeIcon className="text-secondary-700" />
						)}
					</InputGroupButton>
				</InputGroupAddon>
			</InputGroup>
			<AuthFieldErrors errors={errors} />
		</div>
	);
}
