import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/react/segmented-control";
import { createContext, useContext } from "react";
import type { ComponentProps } from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

const toggleGroupItemVariants = {
	default: cn(
		buttonVariants({ variant: "outline", size: "default" }),
		"border-primary-600 text-primary-600 hover:bg-primary-100 relative z-10 rounded-lg border bg-transparent text-xs font-normal shadow-xs",
		"data-checked:border-primary-500 data-checked:bg-primary-500 data-checked:hover:bg-primary-500/90 data-checked:text-white data-checked:shadow-none",
		"group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:border-transparent group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:bg-transparent group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:hover:bg-transparent",
	),
	card: cn(
		"group/toggle-card hover:bg-muted focus-visible:ring-ring/50 relative z-10 flex cursor-(--cursor-interactive) flex-col items-start gap-0.5 rounded-lg border bg-white px-3 py-2 text-left outline-none focus-visible:ring-[3px] data-disabled:pointer-events-none data-disabled:opacity-50",
		"data-checked:border-primary data-checked:bg-primary data-checked:hover:bg-primary/90 data-checked:text-white",
		"group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:border-transparent group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:bg-transparent group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:hover:bg-transparent",
	),
	brand: cn(
		buttonVariants({ variant: "outline", size: "sm" }),
		"border-secondary-700 text-secondary-1000 hover:bg-secondary-100 relative z-10 rounded-lg px-4 text-xs font-normal",
		"data-checked:border-secondary-700 data-checked:bg-secondary-700 data-checked:hover:bg-secondary-800 data-checked:text-white",
		"group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:border-transparent group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:bg-transparent group-has-[>[data-slot=segmented-control-indicator][data-visible]]/toggle-group:data-checked:hover:bg-transparent",
	),
} as const;

type ToggleGroupVariant = keyof typeof toggleGroupItemVariants;

const toggleGroupIndicatorVariants: Record<ToggleGroupVariant, string> = {
	default: "bg-primary-500 border-primary-500 rounded-lg border shadow-xs",
	card: "bg-primary border-primary rounded-lg border",
	brand: "bg-secondary-700 border-secondary-700 rounded-lg border",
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
								"pointer-events-none absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) z-0 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) transition-[top,left,width,height,opacity] duration-200 ease-(--ease-out) not-data-visible:opacity-0 data-[activation-direction=none]:transition-none motion-reduce:transition-none",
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
