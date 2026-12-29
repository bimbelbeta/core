import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/react/segmented-control";
import { createContext, useContext } from "react";
import type { ComponentProps } from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

const toggleGroupItemVariants = {
	default: cn(
		buttonVariants({ variant: "choice", size: "sm" }),
		"relative z-10 text-xs",
		"data-checked:border-primary data-checked:bg-primary data-checked:hover:bg-primary/90 data-checked:text-white",
		"group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:border-transparent group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:bg-transparent group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:hover:bg-transparent",
	),
	pill: cn(
		"text-muted-foreground hover:border-secondary-700 focus-visible:ring-ring/50 relative z-10 cursor-(--cursor-interactive) rounded-full border bg-white px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-[color,background-color,border-color,transform] duration-150 ease-(--ease-out) outline-none focus-visible:ring-[3px] active:scale-97 data-disabled:pointer-events-none data-disabled:opacity-50",
		"data-checked:border-secondary-700 data-checked:bg-secondary-100/50 data-checked:text-secondary-800",
		"group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:border-transparent group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:bg-transparent",
	),
	card: cn(
		"group/toggle-card hover:bg-muted focus-visible:ring-ring/50 relative z-10 flex cursor-(--cursor-interactive) flex-col items-start gap-0.5 rounded-lg border bg-white px-3 py-2 text-left transition-[color,background-color,border-color,transform] duration-150 ease-(--ease-out) outline-none focus-visible:ring-[3px] active:scale-[0.98] data-disabled:pointer-events-none data-disabled:opacity-50",
		"data-checked:border-primary data-checked:bg-primary data-checked:hover:bg-primary/90 data-checked:text-white",
		"group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:border-transparent group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:bg-transparent group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:hover:bg-transparent",
	),
} as const;

type ToggleGroupVariant = keyof typeof toggleGroupItemVariants;

const toggleGroupIndicatorVariants: Record<ToggleGroupVariant, string> = {
	default: "bg-primary border-primary rounded-md border",
	pill: "bg-secondary-100/50 border-secondary-700 rounded-full border",
	card: "bg-primary border-primary rounded-lg border",
};

const ToggleGroupVariantContext = createContext<ToggleGroupVariant>("default");

function ToggleGroup<T extends string>({
	className,
	variant = "default",
	children,
	...props
}: ComponentProps<typeof SegmentedControl<T>> & { variant?: ToggleGroupVariant }) {
	return (
		<ToggleGroupVariantContext.Provider value={variant}>
			<SegmentedControl<T>
				data-slot="toggle-group"
				className={cn("group/toggle-group relative isolate flex items-center gap-2.5", className)}
				{...props}
			>
				{(state) => (
					<>
						<SegmentedControlIndicator
							className={cn(
								"pointer-events-none absolute top-0 left-0 z-0 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) translate-x-(--segmented-control-indicator-left) translate-y-(--segmented-control-indicator-top) transition-[translate,width,height,opacity] duration-200 ease-(--ease-out) not-data-visible:opacity-0 data-[activation-direction=none]:transition-none motion-reduce:transition-none",
								toggleGroupIndicatorVariants[variant],
							)}
						/>
						{typeof children === "function" ? children(state) : children}
					</>
				)}
			</SegmentedControl>
		</ToggleGroupVariantContext.Provider>
	);
}

function ToggleGroupItem({
	className,
	variant,
	...props
}: ComponentProps<typeof SegmentedControlItem> & { variant?: ToggleGroupVariant }) {
	const groupVariant = useContext(ToggleGroupVariantContext);
	return (
		<SegmentedControlItem
			data-slot="toggle-group-item"
			className={cn(toggleGroupItemVariants[variant ?? groupVariant], className)}
			{...props}
		/>
	);
}

export { ToggleGroup, ToggleGroupItem };
