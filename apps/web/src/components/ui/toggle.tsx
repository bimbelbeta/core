import { Toggle as TogglePrimitive } from "@ui-sdk/react/toggle";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";
import type { WithClassName } from "./surfaces";

const togglePressedVariants: Partial<Record<NonNullable<VariantProps<typeof buttonVariants>["variant"]>, string>> = {
	warning: "data-pressed:bg-yellow-600 data-pressed:ring-2 data-pressed:ring-yellow-300 data-pressed:ring-offset-1",
};

function Toggle({
	className,
	variant = "default",
	size = "default",
	...props
}: WithClassName<ComponentProps<typeof TogglePrimitive>> & VariantProps<typeof buttonVariants>) {
	return (
		<TogglePrimitive
			data-slot="toggle"
			className={cn(
				buttonVariants({ variant, size }),
				"aria-busy:cursor-wait aria-busy:opacity-70",
				variant ? togglePressedVariants[variant] : undefined,
				className,
			)}
			{...props}
		/>
	);
}

export { Toggle };
