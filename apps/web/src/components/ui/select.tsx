import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";
import {
	Select as SelectPrimitive,
	SelectContent as SelectContentPrimitive,
	SelectEmpty,
	SelectInput,
	SelectItem as SelectItemPrimitive,
	SelectItemIndicator,
	SelectList,
	SelectTrigger as SelectTriggerPrimitive,
	SelectValue as SelectValuePrimitive,
} from "@ui-sdk/react/select";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { popupSurface, searchSegment } from "./surfaces";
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
			presentation="auto"
		>
			{children}
		</SelectPrimitive>
	);
}

function SelectValue(props: ComponentProps<typeof SelectValuePrimitive>) {
	return <SelectValuePrimitive className="block min-w-0 truncate" {...props} />;
}

function SelectTrigger({
	className,
	size = "default",
	variant = "default",
	children,
	...props
}: WithClassName<ComponentProps<typeof SelectTriggerPrimitive>> & {
	size?: "sm" | "default" | "lg";
	/** `segment` sits inside a search bar's `filters`. */
	variant?: "default" | "segment";
	children?: ReactNode;
}) {
	return (
		<SelectTriggerPrimitive
			data-slot="select-trigger"
			data-size={size}
			className={cn(
				"data-placeholder:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground flex items-center gap-2 text-sm outline-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				variant === "segment"
					? searchSegment
					: "border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 w-fit min-w-0 justify-between rounded-md border bg-white px-3 py-2 whitespace-nowrap transition-[color,box-shadow] duration-150 ease-(--ease-out) focus-visible:ring-[3px] data-disabled:cursor-not-allowed data-[size=default]:h-9 data-[size=lg]:h-10 data-[size=sm]:h-8",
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
	search,
	children,
	...props
}: WithClassName<ComponentProps<typeof SelectContentPrimitive>> & {
	/** Adds a search field above the options. */
	search?: { placeholder: string; empty: string };
	children?: ReactNode;
}) {
	return (
		<SelectContentPrimitive
			keepMounted={keepMounted}
			sideOffset={4}
			className={cn(
				popupSurface,
				"max-h-(--available-height) min-w-(--anchor-width) overflow-x-hidden overflow-y-auto overscroll-contain p-1",
				search && "sheet:overflow-hidden flex max-h-[min(var(--available-height),20rem)] flex-col overflow-hidden",
				className,
			)}
			{...props}
		>
			{search ? (
				<>
					<SelectInput
						aria-label={search.placeholder}
						placeholder={search.placeholder}
						className="placeholder:text-muted-foreground mb-1 w-full shrink-0 border-b bg-transparent px-2 py-2 text-base outline-none md:text-sm"
					/>
					<SelectEmpty className="text-muted-foreground text-center text-sm data-empty:px-2 data-empty:py-6">
						{search.empty}
					</SelectEmpty>
					<SelectList className="min-h-0 overflow-y-auto overscroll-contain">{children}</SelectList>
				</>
			) : (
				children
			)}
		</SelectContentPrimitive>
	);
}

function SelectItem({
	className,
	leading,
	description,
	children,
	...props
}: WithClassName<ComponentProps<typeof SelectItemPrimitive<string>>> & {
	/** Optional visual shown before the option label (for example a logo). The trigger stays controlled separately. */
	leading?: ReactNode;
	/** A second line that tells similar options apart. The trigger shows only `children`. */
	description?: string;
	children?: ReactNode;
}) {
	return (
		<SelectItemPrimitive<string>
			label={typeof children === "string" ? children : undefined}
			className={cn(
				"data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg:not([class*='text-'])]:text-muted-foreground in-sheet:py-3 relative flex w-full cursor-(--cursor-interactive) items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
		>
			<span className="absolute right-2 flex size-3.5 items-center justify-center">
				<SelectItemIndicator>
					<CheckIcon className="size-4" />
				</SelectItemIndicator>
			</span>
			{leading}
			{description ? (
				<span className="flex min-w-0 flex-col gap-0.5">
					<span>{children}</span>
					<span className="text-muted-foreground text-xs tabular-nums">{description}</span>
				</span>
			) : (
				children
			)}
		</SelectItemPrimitive>
	);
}

export { Select, SelectContent, SelectItem, SelectTrigger, SelectValue };
