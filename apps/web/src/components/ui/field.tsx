import {
	Field as FieldPrimitive,
	FieldDescription as FieldDescriptionPrimitive,
	FieldError as FieldErrorPrimitive,
	FieldLabel as FieldLabelPrimitive,
} from "@ui-sdk/react/field";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import type { WithClassName } from "./surfaces";

const fieldVariants = {
	stack: "space-y-2",
	row: "grid min-w-0 gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:items-start md:gap-8",
} as const;

function Field({
	className,
	variant = "stack",
	...props
}: WithClassName<ComponentProps<typeof FieldPrimitive>> & { variant?: keyof typeof fieldVariants }) {
	return <FieldPrimitive data-slot="field" className={cn(fieldVariants[variant], className)} {...props} />;
}

function FieldLabel({ className, ...props }: WithClassName<ComponentProps<typeof FieldLabelPrimitive>>) {
	return (
		<FieldLabelPrimitive
			data-slot="field-label"
			className={cn(
				"flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50",
				className,
			)}
			{...props}
		/>
	);
}

function FieldDescription({ className, ...props }: WithClassName<ComponentProps<typeof FieldDescriptionPrimitive>>) {
	return (
		<FieldDescriptionPrimitive
			data-slot="field-description"
			className={cn("text-muted-foreground text-xs leading-normal font-normal", className)}
			{...props}
		/>
	);
}

function FieldError({
	className,
	errors,
	...props
}: Omit<WithClassName<ComponentProps<typeof FieldErrorPrimitive>>, "match" | "children"> & {
	errors: readonly unknown[];
}) {
	const messages = [
		...new Set(
			errors.flatMap((error) => {
				if (typeof error === "string") return error ? [error] : [];
				if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") {
					return error.message ? [error.message] : [];
				}
				return [];
			}),
		),
	];
	if (messages.length === 0) return null;
	return (
		<FieldErrorPrimitive
			match
			role="alert"
			data-slot="field-error"
			className={cn("text-destructive text-xs", className)}
			{...props}
		>
			{messages.length === 1 ? (
				messages[0]
			) : (
				<ul className="ml-4 flex list-disc flex-col gap-1">
					{messages.map((message) => (
						<li key={message}>{message}</li>
					))}
				</ul>
			)}
		</FieldErrorPrimitive>
	);
}

export { Field, FieldDescription, FieldError, FieldLabel };
