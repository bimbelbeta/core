import { SegmentedControl, SegmentedControlItem } from "@ui-sdk/react/segmented-control";
import type * as React from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

const checkedClassName =
	"data-checked:border-primary data-checked:bg-primary data-checked:hover:bg-primary/90 data-checked:text-white";

const toggleGroupItemVariants = {
	default: cn(buttonVariants({ variant: "outline", size: "xs" }), checkedClassName),
	card: cn(
		"group/toggle-card hover:bg-muted focus-visible:ring-ring/50 flex cursor-(--cursor-interactive) flex-col items-start gap-0.5 rounded-lg border bg-white px-3 py-2 text-left outline-none focus-visible:ring-[3px] data-disabled:pointer-events-none data-disabled:opacity-50",
		checkedClassName,
	),
} as const;

function ToggleGroup<T extends string>({ className, ...props }: React.ComponentProps<typeof SegmentedControl<T>>) {
	return (
		<SegmentedControl<T> data-slot="toggle-group" className={cn("flex items-center gap-2", className)} {...props} />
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
