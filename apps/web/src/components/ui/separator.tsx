import { Separator as SeparatorPrimitive } from "@ui-sdk/react/separator";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

function Separator({
	className,
	decorative = true,
	...props
}: Omit<ComponentProps<typeof SeparatorPrimitive>, "className"> & { className?: string }) {
	return (
		<SeparatorPrimitive
			decorative={decorative}
			className={cn(
				"bg-border shrink-0 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px",
				className,
			)}
			{...props}
		/>
	);
}

export { Separator };
