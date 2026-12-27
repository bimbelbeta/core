import { Switch as SwitchPrimitive, SwitchThumb } from "@ui-sdk/react/switch";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

function Switch({
	className,
	...props
}: Omit<ComponentProps<typeof SwitchPrimitive>, "className" | "children"> & { className?: string }) {
	return (
		<SwitchPrimitive
			className={cn(
				"peer bg-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 data-checked:bg-primary inline-flex h-6 w-11 shrink-0 cursor-(--cursor-interactive) items-center rounded-full border-2 border-transparent transition-colors focus-visible:ring-[3px] focus-visible:outline-none data-disabled:cursor-not-allowed data-disabled:opacity-50",
				className,
			)}
			{...props}
		>
			<SwitchThumb className="bg-background pointer-events-none block size-5 rounded-full ring-0 transition-transform duration-150 ease-(--ease-out) data-checked:translate-x-5 data-unchecked:translate-x-0 motion-reduce:transition-none" />
		</SwitchPrimitive>
	);
}

export { Switch };
