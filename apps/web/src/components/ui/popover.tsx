import {
	Popover as PopoverPrimitive,
	PopoverContent as PopoverContentPrimitive,
	PopoverTrigger as PopoverTriggerPrimitive,
} from "@ui-sdk/react/popover";
import type * as React from "react";

import { cn } from "@/lib/utils";

function Popover(props: React.ComponentProps<typeof PopoverPrimitive>) {
	return <PopoverPrimitive {...props} />;
}

function PopoverTrigger(props: React.ComponentProps<typeof PopoverTriggerPrimitive>) {
	return <PopoverTriggerPrimitive {...props} />;
}

function PopoverContent({
	className,
	align = "center",
	sideOffset = 4,
	variant = "default",
	...props
}: Omit<React.ComponentProps<typeof PopoverContentPrimitive>, "className"> & {
	className?: string;
	variant?: "default" | "flush";
}) {
	return (
		<PopoverContentPrimitive
			align={align}
			sideOffset={sideOffset}
			className={cn(
				"bg-popover text-popover-foreground w-72 origin-(--transform-origin) rounded-md border p-4 shadow-md outline-hidden transition-[opacity,scale] duration-150 ease-(--ease-out) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none",
				variant === "flush" && "w-auto p-0",
				className,
			)}
			{...props}
		/>
	);
}

export { Popover, PopoverContent, PopoverTrigger };
