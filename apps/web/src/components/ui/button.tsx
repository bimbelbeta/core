import { Button as ButtonPrimitive } from "@ui-sdk/react/button";
import type { VariantProps } from "class-variance-authority";
import type * as React from "react";

import { buttonVariants } from "@/components/ui/button-variants";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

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
			className={cn(buttonVariants({ variant, size, className }))}
			{...props}
			render={render}
			disabled={disabled || isPending}
			aria-busy={isPending || undefined}
		>
			{isPending === undefined || render ? (
				children
			) : (
				<span className="grid items-center justify-items-center">
					<span
						className={cn(
							"col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition-[opacity,transform] duration-200 ease-(--ease-out) motion-reduce:transition-none",
							isPending ? "-translate-y-1.5 opacity-0" : "translate-y-0 opacity-100",
						)}
					>
						{children}
					</span>
					<span
						aria-hidden="true"
						className={cn(
							"pointer-events-none col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition-[opacity,transform] duration-200 ease-(--ease-out) motion-reduce:transition-none",
							isPending ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0",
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
