import { Tooltip as TooltipPrimitive, TooltipContent as TooltipContentPrimitive } from "@ui-sdk/react/tooltip";
import type * as React from "react";

import { cn } from "@/lib/utils";
import { popupSurface } from "./surfaces";

function Tooltip({ delay = 300, ...props }: React.ComponentProps<typeof TooltipPrimitive>) {
	return <TooltipPrimitive delay={delay} {...props} />;
}

function TooltipContent({
	className,
	sideOffset = 4,
	...props
}: Omit<React.ComponentProps<typeof TooltipContentPrimitive>, "className"> & { className?: string }) {
	return (
		<TooltipContentPrimitive
			sideOffset={sideOffset}
			className={cn(popupSurface, "overflow-hidden px-3 py-1.5 text-sm", className)}
			{...props}
		/>
	);
}

export { Tooltip, TooltipContent };
export { TooltipTrigger } from "@ui-sdk/react/tooltip";
