import {
	Stepper as StepperPrimitive,
	StepperIndicator as StepperIndicatorPrimitive,
	StepperItem as StepperItemPrimitive,
	StepperList as StepperListPrimitive,
	StepperPanel as StepperPanelPrimitive,
	StepperTitle as StepperTitlePrimitive,
	StepperTrigger as StepperTriggerPrimitive,
} from "@ui-sdk/react/stepper";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import type { WithClassName } from "./surfaces";

function Stepper<T extends string = string>({
	className,
	...props
}: Omit<ComponentProps<typeof StepperPrimitive<T>>, "className"> & { className?: string }) {
	return <StepperPrimitive<T> data-slot="stepper" className={cn("flex flex-col", className)} {...props} />;
}

function StepperList({ className, ...props }: WithClassName<ComponentProps<typeof StepperListPrimitive>>) {
	return <StepperListPrimitive data-slot="stepper-list" className={cn("flex gap-1.5", className)} {...props} />;
}

function StepperItem({ className, ...props }: WithClassName<ComponentProps<typeof StepperItemPrimitive>>) {
	return <StepperItemPrimitive data-slot="stepper-item" className={cn("min-w-0 flex-1", className)} {...props} />;
}

function StepperTrigger({ className, ...props }: WithClassName<ComponentProps<typeof StepperTriggerPrimitive>>) {
	return (
		<StepperTriggerPrimitive
			data-slot="stepper-trigger"
			className={cn(
				"group block w-full cursor-(--cursor-interactive) py-1 text-left outline-none data-disabled:cursor-default",
				className,
			)}
			{...props}
		/>
	);
}

function StepperIndicator({ className, ...props }: WithClassName<ComponentProps<typeof StepperIndicatorPrimitive>>) {
	return (
		<StepperIndicatorPrimitive
			data-slot="stepper-indicator"
			className={cn(
				"bg-primary-1000/10 group-data-complete:bg-primary group-data-current:bg-primary group-focus-visible:ring-ring/50 block h-1 w-full rounded-full transition-colors duration-150 ease-(--ease-out) group-focus-visible:ring-2",
				className,
			)}
			{...props}
		/>
	);
}

function StepperTitle({ className, ...props }: WithClassName<ComponentProps<typeof StepperTitlePrimitive>>) {
	return <StepperTitlePrimitive data-slot="stepper-title" className={className} {...props} />;
}

function StepperPanel({ className, ...props }: WithClassName<ComponentProps<typeof StepperPanelPrimitive>>) {
	return <StepperPanelPrimitive data-slot="stepper-panel" className={className} {...props} />;
}

export { Stepper, StepperIndicator, StepperItem, StepperList, StepperPanel, StepperTitle, StepperTrigger };
