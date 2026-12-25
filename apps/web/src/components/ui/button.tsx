import { Button as ButtonPrimitive } from "@ui-sdk/react/button";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps, ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button-variants";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

const spinnerEaseClass = "duration-180 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none";

const iconSwapLayerClass =
	"col-start-1 row-start-1 inline-flex items-center justify-center transition-[opacity,translate] duration-180 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none";

function isIconOnlySize(size: VariantProps<typeof buttonVariants>["size"]) {
	return typeof size === "string" && size.startsWith("icon");
}

function ButtonSpinner({
	isPending,
	position,
	compact,
}: {
	isPending: boolean;
	position: "start" | "end";
	compact: boolean;
}) {
	const sizeClass = compact ? "size-3.5" : "size-4";
	const openWidthClass = compact ? "w-3.5" : "w-4";
	const closedOffsetClass = position === "end" ? "-ml-2 -translate-x-2" : "-mr-2 translate-x-2";

	return (
		<span
			aria-hidden="true"
			className={cn(
				"inline-flex shrink-0 items-center justify-center overflow-hidden transition-[width,margin,opacity,translate]",
				spinnerEaseClass,
				isPending ? [openWidthClass, "m-0 translate-x-0 opacity-100"] : ["w-0 opacity-0", closedOffsetClass],
			)}
		>
			<Spinner className={cn(sizeClass, "shrink-0", !isPending && "animate-none", "motion-reduce:animate-none")} />
		</span>
	);
}

function ButtonIconSlot({ icon, isPending, compact }: { icon: ReactNode; isPending: boolean; compact: boolean }) {
	const sizeClass = compact ? "size-3.5" : "size-4";

	return (
		<span className="grid shrink-0 place-items-center">
			<span className={cn(iconSwapLayerClass, isPending && "-translate-y-1 opacity-0")}>{icon}</span>
			<span
				aria-hidden="true"
				className={cn(iconSwapLayerClass, isPending ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0")}
			>
				<Spinner className={cn(sizeClass, !isPending && "animate-none", "motion-reduce:animate-none")} />
			</span>
		</span>
	);
}

function Button({
	className,
	variant,
	size,
	isPending = false,
	pendingText,
	icon,
	iconPosition = "start",
	disabled,
	render,
	children,
	...props
}: Omit<ComponentProps<typeof ButtonPrimitive>, "className" | "children"> &
	VariantProps<typeof buttonVariants> & {
		className?: string;
		children?: ReactNode;
		isPending?: boolean;
		pendingText?: ReactNode;
		icon?: ReactNode;
		iconPosition?: "start" | "end";
	}) {
	const compactSpinner = size === "xs" || size === "icon-xs";
	const iconOnly = isIconOnlySize(size);
	const indicator = icon ? (
		<ButtonIconSlot icon={icon} isPending={isPending} compact={compactSpinner} />
	) : (
		<ButtonSpinner isPending={isPending} position={iconPosition} compact={compactSpinner} />
	);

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
			) : iconOnly ? (
				<ButtonIconSlot icon={children} isPending={isPending} compact={compactSpinner} />
			) : (
				<>
					{iconPosition === "start" && indicator}
					{isPending && pendingText !== undefined ? pendingText : children}
					{iconPosition === "end" && indicator}
				</>
			)}
		</ButtonPrimitive>
	);
}

export { Button };
