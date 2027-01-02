import {
	Popover as PopoverPrimitive,
	PopoverClose as PopoverClosePrimitive,
	PopoverContent as PopoverContentPrimitive,
	PopoverTrigger as PopoverTriggerPrimitive,
} from "@ui-sdk/react/popover";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { popupSurface, searchSegment } from "./surfaces";
import type { WithClassName } from "./surfaces";

function Popover(props: ComponentProps<typeof PopoverPrimitive>) {
	return <PopoverPrimitive presentation="auto" {...props} />;
}

function PopoverTrigger({
	variant = "default",
	className,
	...props
}: WithClassName<ComponentProps<typeof PopoverTriggerPrimitive>> & {
	/** `segment` sits inside a search bar's `filters`. */
	variant?: "default" | "segment";
}) {
	return (
		<PopoverTriggerPrimitive
			className={cn(variant === "segment" && [searchSegment, "[&_svg]:size-4 [&_svg]:shrink-0"], className)}
			{...props}
		/>
	);
}

function PopoverContent({
	className,
	align = "center",
	sideOffset = 4,
	...props
}: Omit<ComponentProps<typeof PopoverContentPrimitive>, "className"> & {
	className?: string;
}) {
	return (
		<PopoverContentPrimitive
			align={align}
			sideOffset={sideOffset}
			className={cn(popupSurface, "w-72 p-4", className)}
			{...props}
		/>
	);
}

function PopoverClose({
	className,
	...props
}: Omit<ComponentProps<typeof PopoverClosePrimitive>, "className"> & { className?: string }) {
	return (
		<PopoverClosePrimitive
			data-slot="popover-close"
			className={cn(
				"hover:text-secondary-700 relative rounded-full transition-[color,scale] duration-150 ease-(--ease-out) active:scale-95 pointer-coarse:before:absolute pointer-coarse:before:-inset-2 pointer-coarse:before:content-['']",
				className,
			)}
			{...props}
		/>
	);
}

export { Popover, PopoverClose, PopoverContent, PopoverTrigger };
