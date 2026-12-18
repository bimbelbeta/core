import { PopoverContent as PopoverContentPrimitive } from "@ui-sdk/react/popover";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { popupSurface } from "./surfaces";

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

export { PopoverContent };
export { Popover, PopoverTrigger } from "@ui-sdk/react/popover";
