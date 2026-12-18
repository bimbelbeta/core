import { CollapsiblePanel } from "@ui-sdk/react/collapsible";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import type { WithClassName } from "./surfaces";

function CollapsibleContent({ className, ...props }: WithClassName<ComponentProps<typeof CollapsiblePanel>>) {
	return (
		<CollapsiblePanel
			className={cn(
				"h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-200 ease-(--ease-out) data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-none",
				className,
			)}
			{...props}
		/>
	);
}

export { CollapsibleContent };
export { Collapsible, CollapsibleTrigger } from "@ui-sdk/react/collapsible";
