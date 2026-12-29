import {
	Progress as ProgressPrimitive,
	ProgressIndicator as ProgressIndicatorPrimitive,
	ProgressLabel as ProgressLabelPrimitive,
	ProgressTrack as ProgressTrackPrimitive,
	ProgressValue as ProgressValuePrimitive,
} from "@ui-sdk/react/progress";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import type { WithClassName } from "./surfaces";

function Progress({ className, ...props }: WithClassName<ComponentProps<typeof ProgressPrimitive>>) {
	return (
		<ProgressPrimitive data-slot="progress" className={cn("flex w-full flex-col gap-1.5", className)} {...props} />
	);
}

const progressTrackVariants = {
	default: "rounded-full",
	timer: "rounded-sm",
} as const;

const progressIndicatorVariants = {
	default: "rounded-full transition-[width] duration-300 ease-(--ease-out) motion-reduce:transition-none",
	timer: "rounded-sm",
} as const;

function ProgressTrack({
	className,
	variant = "default",
	...props
}: WithClassName<ComponentProps<typeof ProgressTrackPrimitive>> & { variant?: keyof typeof progressTrackVariants }) {
	return (
		<ProgressTrackPrimitive
			data-slot="progress-track"
			className={cn("bg-primary-100 relative h-2 w-full overflow-hidden", progressTrackVariants[variant], className)}
			{...props}
		/>
	);
}

function ProgressIndicator({
	className,
	variant = "default",
	...props
}: WithClassName<ComponentProps<typeof ProgressIndicatorPrimitive>> & {
	variant?: keyof typeof progressIndicatorVariants;
}) {
	return (
		<ProgressIndicatorPrimitive
			data-slot="progress-indicator"
			className={cn("bg-secondary-700 absolute inset-y-0 left-0", progressIndicatorVariants[variant], className)}
			{...props}
		/>
	);
}

function ProgressLabel({ className, ...props }: WithClassName<ComponentProps<typeof ProgressLabelPrimitive>>) {
	return (
		<ProgressLabelPrimitive
			data-slot="progress-label"
			className={cn("text-muted-foreground min-w-0 text-xs font-medium", className)}
			{...props}
		/>
	);
}

function ProgressValue({ className, ...props }: WithClassName<ComponentProps<typeof ProgressValuePrimitive>>) {
	return (
		<ProgressValuePrimitive
			data-slot="progress-value"
			className={cn("text-foreground text-xs font-medium tabular-nums", className)}
			{...props}
		/>
	);
}

export { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue };
