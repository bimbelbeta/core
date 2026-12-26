import { CheckIcon } from "@phosphor-icons/react";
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
	isDone,
	checkClassName,
	position,
	compact,
}: {
	isPending: boolean;
	isDone: boolean;
	checkClassName: string;
	position: "start" | "end";
	compact: boolean;
}) {
	const isOpen = isPending || isDone;
	const openWidthClass = compact ? "w-3.5" : "w-4";
	const closedOffsetClass = position === "end" ? "-ml-2 -translate-x-2" : "-mr-2 translate-x-2";

	return (
		<span
			aria-hidden="true"
			className={cn(
				"inline-flex shrink-0 items-center justify-center overflow-hidden transition-[width,margin,opacity,translate]",
				spinnerEaseClass,
				isOpen ? [openWidthClass, "m-0 translate-x-0 opacity-100"] : ["w-0 opacity-0", closedOffsetClass],
			)}
		>
			<ButtonIconSlot isPending={isPending} isDone={isDone} checkClassName={checkClassName} compact={compact} />
		</span>
	);
}

function ButtonIconSlot({
	icon,
	isPending,
	isDone,
	checkClassName,
	compact,
}: {
	icon?: ReactNode;
	isPending: boolean;
	isDone: boolean;
	checkClassName: string;
	compact: boolean;
}) {
	const sizeClass = compact ? "size-3.5" : "size-4";
	const isSpinning = isPending && !isDone;

	return (
		<span className="grid shrink-0 place-items-center">
			{icon && (
				<span className={cn(iconSwapLayerClass, (isPending || isDone) && "-translate-y-1 opacity-0")}>{icon}</span>
			)}
			<span
				aria-hidden="true"
				className={cn(iconSwapLayerClass, isSpinning ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0")}
			>
				<Spinner className={cn(sizeClass, !isSpinning && "animate-none", "motion-reduce:animate-none")} />
			</span>
			<span
				aria-hidden="true"
				className={cn(
					"col-start-1 row-start-1 inline-flex transition-[opacity,scale] duration-200 ease-(--ease-out) motion-reduce:transition-none",
					isDone ? "scale-100 opacity-100" : "scale-50 opacity-0",
				)}
			>
				<CheckIcon weight="bold" className={cn(sizeClass, checkClassName)} />
			</span>
		</span>
	);
}

function Button({
	className,
	variant,
	size,
	isPending = false,
	isDone = false,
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
		/** Swaps the icon or spinner for a check. Drive it with `useDone`. */
		isDone?: boolean;
		pendingText?: ReactNode;
		icon?: ReactNode;
		iconPosition?: "start" | "end";
	}) {
	const compactSpinner = size === "xs" || size === "icon-xs";
	const isSolid = !variant || variant === "default" || variant === "destructive" || variant === "warning";
	const checkClassName = isSolid ? "group-disabled/button:text-green-800" : "text-green-800";
	const iconOnly = isIconOnlySize(size);
	const indicator = icon ? (
		<ButtonIconSlot
			icon={icon}
			isPending={isPending}
			isDone={isDone}
			checkClassName={checkClassName}
			compact={compactSpinner}
		/>
	) : (
		<ButtonSpinner
			isPending={isPending}
			isDone={isDone}
			checkClassName={checkClassName}
			position={iconPosition}
			compact={compactSpinner}
		/>
	);

	return (
		<ButtonPrimitive
			data-slot="button"
			aria-busy={(isPending && !isDone) || undefined}
			className={cn("group/button", buttonVariants({ variant, size, className }))}
			{...props}
			render={render}
			disabled={disabled || isPending}
		>
			{render ? (
				children
			) : iconOnly ? (
				<ButtonIconSlot
					icon={children}
					isPending={isPending}
					isDone={isDone}
					checkClassName={checkClassName}
					compact={compactSpinner}
				/>
			) : (
				<>
					{iconPosition === "start" && indicator}
					{isPending && !isDone && pendingText !== undefined ? pendingText : children}
					{iconPosition === "end" && indicator}
				</>
			)}
		</ButtonPrimitive>
	);
}

export { Button };
