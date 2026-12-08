import { SegmentedControl, SegmentedControlItem } from "@ui-sdk/react/segmented-control";
import type * as React from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

const toggleGroupItemClassName = cn(
	buttonVariants({ variant: "outline", size: "xs" }),
	"data-checked:border-primary data-checked:bg-primary data-checked:hover:bg-primary/90 data-checked:text-white",
);

function ToggleGroup<T extends string>({ className, ...props }: React.ComponentProps<typeof SegmentedControl<T>>) {
	return (
		<SegmentedControl<T> data-slot="toggle-group" className={cn("flex items-center gap-2", className)} {...props} />
	);
}

function ToggleGroupItem({ className, ...props }: React.ComponentProps<typeof SegmentedControlItem>) {
	return (
		<SegmentedControlItem
			data-slot="toggle-group-item"
			className={cn(toggleGroupItemClassName, className)}
			{...props}
		/>
	);
}

export { ToggleGroup, ToggleGroupItem };
