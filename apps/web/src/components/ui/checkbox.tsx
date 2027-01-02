import { Check, Minus } from "@phosphor-icons/react";
import { Checkbox as CheckboxPrimitive, CheckboxGroup, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const checkboxVariants = {
	default: "size-4 rounded-xs border",
	lg: "size-6 rounded-md border-2",
} as const;

const checkboxTones = {
	default:
		"border-input data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground",
	correct:
		"border-input data-checked:border-green-800 data-checked:bg-green-800 data-checked:text-white data-disabled:opacity-100",
	incorrect:
		"border-input data-checked:border-red-800 data-checked:bg-red-800 data-checked:text-white data-disabled:opacity-100",
	missed: "border-dashed border-green-800/60 bg-green-100/40 data-disabled:opacity-100",
} as const;

function Checkbox({
	className,
	variant = "default",
	tone = "default",
	...props
}: Omit<ComponentProps<typeof CheckboxPrimitive>, "className" | "children"> & {
	className?: string;
	variant?: keyof typeof checkboxVariants;
	tone?: keyof typeof checkboxTones;
}) {
	const iconClassName = variant === "lg" ? "size-4" : "size-3.5";

	return (
		<CheckboxPrimitive
			data-slot="checkbox"
			className={cn(
				"peer focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 flex shrink-0 items-center justify-center transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-(--ease-out) outline-none focus-visible:ring-[3px] active:scale-95 data-disabled:cursor-not-allowed data-disabled:opacity-50",
				checkboxVariants[variant],
				checkboxTones[tone],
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
