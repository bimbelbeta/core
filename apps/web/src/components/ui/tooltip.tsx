import { Tooltip as TooltipPrimitive, TooltipContent as TooltipContentPrimitive } from "@ui-sdk/react/tooltip";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { popupSurface } from "./surfaces";

function Tooltip({ delay = 300, ...props }: ComponentProps<typeof TooltipPrimitive>) {
	return <TooltipPrimitive delay={delay} {...props} />;
}

function TooltipContent({
	className,
	sideOffset = 4,
	...props
}: Omit<ComponentProps<typeof TooltipContentPrimitive>, "className"> & { className?: string }) {
	return (
		<TooltipContentPrimitive
			sideOffset={sideOffset}
			className={cn(popupSurface, "pointer-events-none overflow-hidden px-3 py-1.5 text-sm", className)}
			{...props}
		/>
	);
}

export { Tooltip, TooltipContent };
export { TooltipTrigger } from "@ui-sdk/react/tooltip";
