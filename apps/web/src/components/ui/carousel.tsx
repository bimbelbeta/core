import {
	Carousel as CarouselPrimitive,
	CarouselContent as CarouselContentPrimitive,
	CarouselIndicator as CarouselIndicatorPrimitive,
	CarouselIndicatorGroup as CarouselIndicatorGroupPrimitive,
	CarouselItem as CarouselItemPrimitive,
	CarouselNext as CarouselNextPrimitive,
	CarouselPlayToggle,
	CarouselPrevious as CarouselPreviousPrimitive,
	CarouselViewport as CarouselViewportPrimitive,
} from "@ui-sdk/react/carousel";
import type { ComponentProps } from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";
import type { WithClassName } from "./surfaces";

function Carousel({ className, ...props }: WithClassName<ComponentProps<typeof CarouselPrimitive>>) {
	return <CarouselPrimitive data-slot="carousel" className={cn("relative w-full lg:px-14", className)} {...props} />;
}

function CarouselViewport({ className, ...props }: WithClassName<ComponentProps<typeof CarouselViewportPrimitive>>) {
	return (
		<CarouselViewportPrimitive
			data-slot="carousel-viewport"
			className={cn("[scrollbar-width:none] overflow-hidden py-1 [&::-webkit-scrollbar]:hidden", className)}
			{...props}
		/>
	);
}

function CarouselContent({ className, ...props }: WithClassName<ComponentProps<typeof CarouselContentPrimitive>>) {
	return (
		<CarouselContentPrimitive
			data-slot="carousel-content"
			className={cn("flex items-center gap-4 lg:gap-6", className)}
			{...props}
		/>
	);
}

function CarouselItem({ className, ...props }: WithClassName<ComponentProps<typeof CarouselItemPrimitive>>) {
	return <CarouselItemPrimitive data-slot="carousel-item" className={cn("shrink-0", className)} {...props} />;
}

function CarouselPrevious({ className, ...props }: WithClassName<ComponentProps<typeof CarouselPreviousPrimitive>>) {
	return (
		<CarouselPreviousPrimitive
			data-slot="carousel-previous"
			className={cn(buttonVariants({ variant: "auth", size: "icon" }), className)}
			{...props}
		/>
	);
}

function CarouselNext({ className, ...props }: WithClassName<ComponentProps<typeof CarouselNextPrimitive>>) {
	return (
		<CarouselNextPrimitive
			data-slot="carousel-next"
			className={cn(buttonVariants({ variant: "auth", size: "icon" }), className)}
			{...props}
		/>
	);
}

function CarouselIndicatorGroup({
	className,
	...props
}: WithClassName<ComponentProps<typeof CarouselIndicatorGroupPrimitive>>) {
	return (
		<CarouselIndicatorGroupPrimitive
			data-slot="carousel-indicator-group"
			className={cn("flex items-center gap-2", className)}
			{...props}
		/>
	);
}

function CarouselIndicator({ className, ...props }: WithClassName<ComponentProps<typeof CarouselIndicatorPrimitive>>) {
	return (
		<CarouselIndicatorPrimitive
			data-slot="carousel-indicator"
			className={cn(
				"bg-primary-200 hover:bg-primary-300 data-selected:bg-secondary-700 h-2 w-2 rounded-full transition-all duration-200 ease-(--ease-out) data-selected:w-6 motion-reduce:transition-none",
				className,
			)}
			{...props}
		/>
	);
}

export {
	Carousel,
	CarouselContent,
	CarouselIndicator,
	CarouselIndicatorGroup,
	CarouselItem,
	CarouselNext,
	CarouselPlayToggle,
	CarouselPrevious,
	CarouselViewport,
};
