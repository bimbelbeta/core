import { PlusIcon } from "@phosphor-icons/react";
import {
	Accordion as AccordionPrimitive,
	AccordionHeader,
	AccordionItem as AccordionItemPrimitive,
	AccordionPanel,
	AccordionTrigger as AccordionTriggerPrimitive,
} from "@ui-sdk/react/accordion";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";
import type { WithClassName } from "./surfaces";

function Accordion<T extends string>(props: ComponentProps<typeof AccordionPrimitive<T>>) {
	return <AccordionPrimitive<T> {...props} />;
}

function AccordionItem({ className, ...props }: WithClassName<ComponentProps<typeof AccordionItemPrimitive>>) {
	return (
		<AccordionItemPrimitive
			className={cn("rounded-default border border-neutral-200 bg-neutral-100", className)}
			{...props}
		/>
	);
}

function AccordionTrigger({
	className,
	children,
	...props
}: WithClassName<ComponentProps<typeof AccordionTriggerPrimitive>> & { children?: ReactNode }) {
	return (
		<AccordionHeader className="flex">
			<AccordionTriggerPrimitive
				className={cn(
					"group focus-visible:border-ring focus-visible:ring-ring/50 flex flex-1 items-start justify-between gap-4 rounded-md p-4 text-left text-sm font-medium outline-none hover:underline focus-visible:ring-[3px] data-disabled:pointer-events-none data-disabled:opacity-50",
					className,
				)}
				{...props}
			>
				{children}
				<PlusIcon className="text-muted-foreground pointer-events-none size-4 shrink-0 translate-y-0.5 transition-transform duration-200 ease-(--ease-out) group-data-open:rotate-45" />
			</AccordionTriggerPrimitive>
		</AccordionHeader>
	);
}

function AccordionContent({
	className,
	children,
	...props
}: WithClassName<ComponentProps<typeof AccordionPanel>> & { children?: ReactNode }) {
	return (
		<AccordionPanel
			className="h-(--accordion-panel-height) overflow-hidden text-sm transition-[height,opacity] duration-200 ease-(--ease-out) data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-none"
			{...props}
		>
			<div className={cn("px-4 pb-4", className)}>{children}</div>
		</AccordionPanel>
	);
}

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger };
