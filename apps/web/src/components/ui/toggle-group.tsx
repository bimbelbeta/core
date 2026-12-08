import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";
import type * as React from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

const toggleGroupItemClassName = cn(
	buttonVariants({ variant: "outline", size: "xs" }),
	"data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:hover:bg-primary/90 data-[state=on]:text-white",
);

const ARROW_STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
const TO_FIRST = ["Home", "PageUp"];
const TO_LAST = ["End", "PageDown"];

function ToggleGroup({
	className,
	onKeyDownCapture,
	...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Root>) {
	return (
		<ToggleGroupPrimitive.Root
			data-slot="toggle-group"
			className={cn("flex items-center gap-2", className)}
			onKeyDownCapture={(event) => {
				onKeyDownCapture?.(event);
				const item = event.target;
				if (props.type !== "single" || event.defaultPrevented) return;
				if (!(item instanceof HTMLElement) || item.getAttribute("role") !== "radio") return;
				if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
				const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]:not([data-disabled])')];
				const current = items.indexOf(item);
				const step = ARROW_STEP[event.key];
				const first = TO_FIRST.includes(event.key);
				const last = TO_LAST.includes(event.key);
				if (current === -1 || (!step && !first && !last)) return;
				event.preventDefault();
				const next = first ? 0 : last ? items.length - 1 : (current + step + items.length) % items.length;
				if (next === current) return;
				items[next].focus();
				if (items[next].getAttribute("data-state") !== "on") items[next].click();
			}}
			{...props}
		/>
	);
}

function ToggleGroupItem({ className, ...props }: React.ComponentProps<typeof ToggleGroupPrimitive.Item>) {
	return (
		<ToggleGroupPrimitive.Item
			data-slot="toggle-group-item"
			className={cn(toggleGroupItemClassName, className)}
			{...props}
		/>
	);
}

export { ToggleGroup, ToggleGroupItem };
