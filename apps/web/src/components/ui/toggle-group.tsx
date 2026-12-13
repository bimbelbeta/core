import { SegmentedControl, SegmentedControlItem } from "@ui-sdk/react/segmented-control";
import type * as React from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

const checkedClassName =
	"data-checked:border-primary-500 data-checked:bg-primary-500 data-checked:hover:bg-primary-500/90 data-checked:text-white";

const toggleGroupItemVariants = {
	default: cn(
		buttonVariants({ variant: "outline", size: "default" }),
		"border-primary-600 text-primary-600 hover:bg-primary-100 rounded-lg border bg-transparent text-xs font-normal shadow-xs",
		checkedClassName,
	),
	card: cn(
		"group/toggle-card hover:bg-muted focus-visible:ring-ring/50 flex cursor-(--cursor-interactive) flex-col items-start gap-0.5 rounded-lg border bg-white px-3 py-2 text-left outline-none focus-visible:ring-[3px] data-disabled:pointer-events-none data-disabled:opacity-50",
		"data-checked:border-primary data-checked:bg-primary data-checked:hover:bg-primary/90 data-checked:text-white",
	),
	brand: cn(
		buttonVariants({ variant: "outline", size: "sm" }),
		"border-secondary-700 text-secondary-1000 hover:bg-secondary-100 rounded-lg px-4 text-xs font-normal",
		"data-checked:border-secondary-700 data-checked:bg-secondary-700 data-checked:hover:bg-secondary-800 data-checked:text-white",
	),
} as const;

function ToggleGroup<T extends string>({ className, ...props }: React.ComponentProps<typeof SegmentedControl<T>>) {
	return (
		<SegmentedControl<T> data-slot="toggle-group" className={cn("flex items-center gap-2.5", className)} {...props} />
	);
}

function ToggleGroupItem({
	className,
	variant = "default",
	...props
}: React.ComponentProps<typeof SegmentedControlItem> & { variant?: keyof typeof toggleGroupItemVariants }) {
	return (
		<SegmentedControlItem
			data-slot="toggle-group-item"
			className={cn(toggleGroupItemVariants[variant], className)}
			{...props}
		/>
	);
}

export { ToggleGroup, ToggleGroupItem };
