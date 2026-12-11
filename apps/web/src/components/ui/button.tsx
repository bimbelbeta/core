import { Button as ButtonPrimitive } from "@ui-sdk/react/button";
import type { VariantProps } from "class-variance-authority";
import type * as React from "react";

import { buttonVariants } from "@/components/ui/button-variants";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

const layerClassName =
	"col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition-[opacity,transform] duration-200 ease-(--ease-out) motion-reduce:transition-none";

function Button({
	className,
	variant,
	size,
	isPending,
	pendingText,
	disabled,
	render,
	children,
	...props
}: Omit<React.ComponentProps<typeof ButtonPrimitive>, "className" | "children"> &
	VariantProps<typeof buttonVariants> & {
		className?: string;
		children?: React.ReactNode;
		isPending?: boolean;
		pendingText?: React.ReactNode;
	}) {
	return (
		<ButtonPrimitive
			data-slot="button"
			aria-busy={isPending || undefined}
			className={cn("group/button", buttonVariants({ variant, size, className }))}
			{...props}
			render={render}
			disabled={disabled || isPending}
		>
			{render ? (
				children
			) : (
				<span className="grid items-center justify-items-center">
					<span
						className={cn(layerClassName, "group-aria-busy/button:-translate-y-1.5 group-aria-busy/button:opacity-0")}
					>
						{children}
					</span>
					<span
						aria-hidden="true"
						className={cn(
							layerClassName,
							"pointer-events-none translate-y-1.5 opacity-0 group-aria-busy/button:translate-y-0 group-aria-busy/button:opacity-100",
						)}
					>
						<Spinner className="motion-reduce:animate-none" />
						{pendingText}
					</span>
				</span>
			)}
		</ButtonPrimitive>
	);
}

export { Button };
