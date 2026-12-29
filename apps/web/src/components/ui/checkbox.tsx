import { Check, Minus } from "@phosphor-icons/react";
import { Checkbox as CheckboxPrimitive, CheckboxGroup, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const checkboxVariants = {
	default: "size-4 rounded-xs border",
	lg: "size-6 rounded-md border-2",
} as const;

function Checkbox({
	className,
	variant = "default",
	...props
}: Omit<ComponentProps<typeof CheckboxPrimitive>, "className" | "children"> & {
	className?: string;
	variant?: keyof typeof checkboxVariants;
}) {
	const iconClassName = variant === "lg" ? "size-4" : "size-3.5";

	return (
		<CheckboxPrimitive
			data-slot="checkbox"
			className={cn(
				"peer border-input data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 flex shrink-0 items-center justify-center transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-(--ease-out) outline-none focus-visible:ring-[3px] active:scale-95 data-disabled:cursor-not-allowed data-disabled:opacity-50",
				checkboxVariants[variant],
				className,
			)}
			{...props}
		>
			<CheckboxIndicator className="flex items-center justify-center text-current transition-[opacity,scale] duration-150 ease-(--ease-out) data-ending-style:scale-90 data-ending-style:opacity-0 data-starting-style:scale-90 data-starting-style:opacity-0 motion-reduce:transition-none">
				{(state) =>
					state.indeterminate ? <Minus weight="bold" className={iconClassName} /> : <Check className={iconClassName} />
				}
			</CheckboxIndicator>
		</CheckboxPrimitive>
	);
}

export { Checkbox, CheckboxGroup };
