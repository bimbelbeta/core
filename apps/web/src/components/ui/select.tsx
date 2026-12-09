import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";
import {
	Select as SelectPrimitive,
	SelectContent as SelectContentPrimitive,
	SelectItem as SelectItemPrimitive,
	SelectItemIndicator,
	SelectTrigger as SelectTriggerPrimitive,
	SelectValue as SelectValuePrimitive,
} from "@ui-sdk/react/select";
import type * as React from "react";
import { cn } from "@/lib/utils";

type WithClassName<T> = Omit<T, "className"> & { className?: string };

function Select({
	value,
	onValueChange,
	disabled,
	children,
}: {
	value?: string | null;
	onValueChange?: (value: string) => void;
	disabled?: boolean;
	children?: React.ReactNode;
}) {
	return (
		<SelectPrimitive<string>
			value={value ?? null}
			onValueChange={(next) => {
				if (typeof next === "string") onValueChange?.(next);
			}}
			disabled={disabled}
		>
			{children}
		</SelectPrimitive>
	);
}

function SelectValue(props: React.ComponentProps<typeof SelectValuePrimitive>) {
	return <SelectValuePrimitive className="flex items-center gap-2 truncate" {...props} />;
}

function SelectTrigger({
	className,
	size = "default",
	children,
	...props
}: WithClassName<React.ComponentProps<typeof SelectTriggerPrimitive>> & {
	size?: "sm" | "default";
	children?: React.ReactNode;
}) {
	return (
		<SelectTriggerPrimitive
			data-size={size}
			className={cn(
				"border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground flex w-fit min-w-0 items-center justify-between gap-2 rounded-md border bg-white px-3 py-2 text-sm whitespace-nowrap transition-[color,box-shadow] outline-none focus-visible:ring-[3px] data-disabled:cursor-not-allowed data-disabled:opacity-50 data-[size=default]:h-9 data-[size=sm]:h-8 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
		>
			{children}
			<CaretDownIcon className="size-4 opacity-50" />
		</SelectTriggerPrimitive>
	);
}

function SelectContent({
	className,
	keepMounted = true,
	...props
}: WithClassName<React.ComponentProps<typeof SelectContentPrimitive>>) {
	return (
		<SelectContentPrimitive
			keepMounted={keepMounted}
			sideOffset={4}
			className={cn(
				"bg-popover text-popover-foreground max-h-(--available-height) min-w-(--anchor-width) origin-(--transform-origin) overflow-x-hidden overflow-y-auto overscroll-contain rounded-md border p-1 shadow-md transition-[opacity,scale] duration-150 ease-(--ease-out) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none",
				className,
			)}
			{...props}
		/>
	);
}

function SelectItem({
	className,
	children,
	...props
}: WithClassName<React.ComponentProps<typeof SelectItemPrimitive<string>>> & { children?: React.ReactNode }) {
	return (
		<SelectItemPrimitive<string>
			className={cn(
				"data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg:not([class*='text-'])]:text-muted-foreground relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
		>
			<span className="absolute right-2 flex size-3.5 items-center justify-center">
				<SelectItemIndicator>
					<CheckIcon className="size-4" />
				</SelectItemIndicator>
			</span>
			{children}
		</SelectItemPrimitive>
	);
}

export { Select, SelectContent, SelectItem, SelectTrigger, SelectValue };
