import {
	Collapsible as CollapsiblePrimitive,
	CollapsiblePanel,
	CollapsibleTrigger as CollapsibleTriggerPrimitive,
} from "@ui-sdk/react/collapsible";
import type * as React from "react";
import { cn } from "@/lib/utils";

type WithClassName<T> = Omit<T, "className"> & { className?: string };

function Collapsible(props: React.ComponentProps<typeof CollapsiblePrimitive>) {
	return <CollapsiblePrimitive {...props} />;
}

function CollapsibleTrigger(props: React.ComponentProps<typeof CollapsibleTriggerPrimitive>) {
	return <CollapsibleTriggerPrimitive {...props} />;
}

function CollapsibleContent({ className, ...props }: WithClassName<React.ComponentProps<typeof CollapsiblePanel>>) {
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

export { Collapsible, CollapsibleContent, CollapsibleTrigger };
