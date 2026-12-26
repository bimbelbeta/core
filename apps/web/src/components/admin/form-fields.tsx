import { useRef } from "react";
import type { ComponentProps, ReactNode } from "react";
import { AdminFieldRow } from "@/components/admin/admin-page";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useFieldContext, useFormContext } from "@/lib/form-context";

interface RowProps {
	label: string;
	hint?: ReactNode;
	optional?: boolean;
}

type ControlProps<T> = Omit<T, "id" | "value" | "defaultValue" | "onChange" | "onBlur" | "children">;

function FieldRow({ label, hint, optional, children }: RowProps & { children: ReactNode }) {
	const field = useFieldContext();
	const errors = field.state.meta.isTouched ? field.state.meta.errors : [];
	return (
		<AdminFieldRow label={label} hint={hint} optional={optional} name={field.name} invalid={errors.length > 0}>
			<div className="flex flex-col gap-1.5">
				{children}
				<FieldError errors={errors} />
			</div>
		</AdminFieldRow>
	);
}

export function TextField({ label, hint, optional, ...props }: RowProps & ControlProps<ComponentProps<typeof Input>>) {
	const field = useFieldContext<string>();
	return (
		<FieldRow label={label} hint={hint} optional={optional}>
			<Input
				id={field.name}
				value={field.state.value}
				onBlur={field.handleBlur}
				onChange={(event) => field.handleChange(event.target.value)}
				{...props}
			/>
		</FieldRow>
	);
}

export function NumberField({
	label,
	hint,
	optional,
	...props
}: RowProps & Omit<ControlProps<ComponentProps<typeof NumberInput>>, "onValueChange">) {
	const field = useFieldContext<number | null>();
	return (
		<FieldRow label={label} hint={hint} optional={optional}>
			<NumberInput
				value={field.state.value}
				onBlur={field.handleBlur}
				onValueChange={(value) => field.handleChange(value)}
				{...props}
			/>
		</FieldRow>
	);
}

export function TextareaField({
	label,
	hint,
	optional,
	...props
}: RowProps & ControlProps<ComponentProps<typeof Textarea>>) {
	const field = useFieldContext<string>();
	return (
		<FieldRow label={label} hint={hint} optional={optional}>
			<Textarea
				id={field.name}
				value={field.state.value}
				onBlur={field.handleBlur}
				onChange={(event) => field.handleChange(event.target.value)}
				{...props}
			/>
		</FieldRow>
	);
}

export function CheckboxField({ label, hint, optional }: RowProps) {
	const field = useFieldContext<boolean>();
	return (
		<FieldRow label={label} hint={hint} optional={optional}>
			<div className="flex h-9 items-center">
				<Checkbox
					id={field.name}
					checked={field.state.value}
					onCheckedChange={(checked) => field.handleChange(checked === true)}
				/>
			</div>
		</FieldRow>
	);
}

export function SwitchField({ label, hint, optional }: RowProps) {
	const field = useFieldContext<boolean>();
	return (
		<FieldRow label={label} hint={hint} optional={optional}>
			<div className="flex h-9 items-center">
				<Switch id={field.name} checked={field.state.value} onCheckedChange={field.handleChange} />
			</div>
		</FieldRow>
	);
}

export function SelectField({
	label,
	hint,
	optional,
	options,
	placeholder,
	disabled,
}: RowProps & {
	options: readonly { value: string; label: string; description?: string }[];
	placeholder?: string;
	disabled?: boolean;
}) {
	const field = useFieldContext<string>();
	return (
		<FieldRow label={label} hint={hint} optional={optional}>
			<Select value={field.state.value} onValueChange={field.handleChange} disabled={disabled}>
				<SelectTrigger id={field.name} className="w-full">
					<SelectValue placeholder={placeholder} />
				</SelectTrigger>
				<SelectContent>
					{options.map((option) => (
						<SelectItem key={option.value} value={option.value} description={option.description}>
							{option.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</FieldRow>
	);
}

/** Submits the app form it sits in. When a field is invalid, focus moves to the first one, which scrolls it into view. */
export function Form(props: Omit<ComponentProps<"form">, "ref" | "onSubmit" | "action">) {
	const form = useFormContext();
	const formRef = useRef<HTMLFormElement>(null);

	const submit = async () => {
		await form.handleSubmit();
		if (form.state.isValid) return;
		requestAnimationFrame(() => {
			formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
		});
	};

	return (
		<form
			{...props}
			ref={formRef}
			action={() => {
				void submit();
			}}
		/>
	);
}

export function SubmitButton({
	children,
	...props
}: Omit<ComponentProps<typeof Button>, "type" | "isPending" | "disabled">) {
	const form = useFormContext();
	return (
		<form.Subscribe selector={(state) => state.isSubmitting}>
			{(isSubmitting) => (
				<Button size="xs" type="submit" isPending={isSubmitting} {...props}>
					{children}
				</Button>
			)}
		</form.Subscribe>
	);
}
