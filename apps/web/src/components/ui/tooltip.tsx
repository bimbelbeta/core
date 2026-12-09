import {
	Tooltip as TooltipPrimitive,
	TooltipContent as TooltipContentPrimitive,
	TooltipTrigger as TooltipTriggerPrimitive,
} from "@ui-sdk/react/tooltip";
import type * as React from "react";

import { cn } from "@/lib/utils";

function Tooltip({ delay = 300, ...props }: React.ComponentProps<typeof TooltipPrimitive>) {
	return <TooltipPrimitive delay={delay} {...props} />;
}

function TooltipTrigger(props: React.ComponentProps<typeof TooltipTriggerPrimitive>) {
	return <TooltipTriggerPrimitive {...props} />;
}

function TooltipContent({
	className,
	sideOffset = 4,
	...props
}: Omit<React.ComponentProps<typeof TooltipContentPrimitive>, "className"> & { className?: string }) {
	return (
		<TooltipContentPrimitive
			sideOffset={sideOffset}
			className={cn(
				"bg-popover text-popover-foreground origin-(--transform-origin) overflow-hidden rounded-md border px-3 py-1.5 text-sm shadow-md transition-[opacity,scale] duration-150 ease-(--ease-out) data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none",
				className,
			)}
			{...props}
		/>
	);
}

export { Tooltip, TooltipContent, TooltipTrigger };
