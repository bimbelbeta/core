import { MinusIcon, PlusIcon } from "@phosphor-icons/react";
import {
	NumberInput as NumberInputPrimitive,
	NumberInputControl as NumberInputControlPrimitive,
	NumberInputDecrement as NumberInputDecrementPrimitive,
	NumberInputGroup as NumberInputGroupPrimitive,
	NumberInputIncrement as NumberInputIncrementPrimitive,
} from "@ui-sdk/react/number-input";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import type { WithClassName } from "./surfaces";

const numberInputSizes = {
	default: "h-9",
	sm: "h-9 sm:h-8",
} as const;

type NumberInputProps = Omit<WithClassName<ComponentProps<typeof NumberInputPrimitive>>, "children"> & {
	id?: string;
	placeholder?: string;
	size?: keyof typeof numberInputSizes;
	showControls?: boolean;
	"aria-label"?: string;
	"aria-invalid"?: boolean | "true" | "false";
};

function NumberInput({
	id,
	placeholder,
	size = "default",
	showControls = false,
	locale = "id-ID",
	className,
	"aria-label": ariaLabel,
	"aria-invalid": ariaInvalid,
	...props
}: NumberInputProps) {
	return (
		<NumberInputPrimitive locale={locale} data-slot="number-input" {...props}>
			<NumberInputGroupPrimitive
				data-slot="number-input-group"
				data-size={size}
				className={cn(
					"border-input dark:bg-input/30 flex w-full min-w-0 items-center rounded-md border bg-white transition-[color,box-shadow] duration-150 ease-(--ease-out)",
					"focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]",
					"has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-destructive/20 dark:has-[[aria-invalid=true]]:ring-destructive/40",
					"data-disabled:pointer-events-none data-disabled:cursor-not-allowed data-disabled:opacity-50",
					numberInputSizes[size],
					className,
				)}
			>
				{showControls && (
					<NumberInputDecrementPrimitive
						aria-label="Kurangi"
						className="text-muted-foreground hover:bg-muted hover:text-foreground flex h-full w-8 shrink-0 items-center justify-center border-r transition-colors outline-none disabled:pointer-events-none disabled:opacity-40"
					>
						<MinusIcon className="size-3.5" />
					</NumberInputDecrementPrimitive>
				)}
				<NumberInputControlPrimitive
					id={id}
					placeholder={placeholder}
					aria-label={ariaLabel}
					aria-invalid={ariaInvalid}
					className={cn(
						"selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground h-full w-full min-w-0 flex-1 bg-transparent px-3 py-1 text-base tabular-nums outline-none disabled:cursor-not-allowed md:text-sm",
						size === "sm" && "px-2.5",
					)}
				/>
				{showControls && (
					<NumberInputIncrementPrimitive
						aria-label="Tambah"
						className="text-muted-foreground hover:bg-muted hover:text-foreground flex h-full w-8 shrink-0 items-center justify-center border-l transition-colors outline-none disabled:pointer-events-none disabled:opacity-40"
					>
						<PlusIcon className="size-3.5" />
					</NumberInputIncrementPrimitive>
				)}
			</NumberInputGroupPrimitive>
		</NumberInputPrimitive>
	);
}

export { NumberInput };
