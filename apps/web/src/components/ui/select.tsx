import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";
import {
	Select as SelectPrimitive,
	SelectContent as SelectContentPrimitive,
	SelectItem as SelectItemPrimitive,
	SelectItemIndicator,
	SelectTrigger as SelectTriggerPrimitive,
	SelectValue as SelectValuePrimitive,
} from "@ui-sdk/react/select";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { popupSurface } from "./surfaces";
import type { WithClassName } from "./surfaces";

function Select({
	value,
	onValueChange,
	disabled,
	children,
}: {
	value?: string | null;
	onValueChange?: (value: string) => void;
	disabled?: boolean;
	children?: ReactNode;
}) {
	return (
		<SelectPrimitive<string>
			value={value || null}
			onValueChange={(next) => {
				if (typeof next === "string") onValueChange?.(next);
			}}
			disabled={disabled}
			modal={false}
		>
			{children}
		</SelectPrimitive>
	);
}

function SelectValue(props: ComponentProps<typeof SelectValuePrimitive>) {
	return <SelectValuePrimitive className="flex items-center gap-2 truncate" {...props} />;
}

function SelectTrigger({
	className,
	size = "default",
	children,
	...props
}: WithClassName<ComponentProps<typeof SelectTriggerPrimitive>> & {
	size?: "sm" | "default";
	children?: ReactNode;
}) {
	return (
		<SelectTriggerPrimitive
			data-slot="select-trigger"
			data-size={size}
			className={cn(
				"border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground flex w-fit min-w-0 items-center justify-between gap-2 rounded-md border bg-white px-3 py-2 text-sm whitespace-nowrap transition-[color,box-shadow] duration-150 ease-(--ease-out) outline-none focus-visible:ring-[3px] data-disabled:cursor-not-allowed data-disabled:opacity-50 data-[size=default]:h-9 data-[size=sm]:h-8 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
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
}: WithClassName<ComponentProps<typeof SelectContentPrimitive>>) {
	return (
		<SelectContentPrimitive
			keepMounted={keepMounted}
			sideOffset={4}
			className={cn(
				popupSurface,
				"max-h-(--available-height) min-w-(--anchor-width) overflow-x-hidden overflow-y-auto overscroll-contain p-1",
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
}: WithClassName<ComponentProps<typeof SelectItemPrimitive<string>>> & { children?: ReactNode }) {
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
