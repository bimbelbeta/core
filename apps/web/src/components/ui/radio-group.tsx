import { Radio, RadioGroup as RadioGroupPrimitive, RadioIndicator } from "@ui-sdk/react/radio";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import type { WithClassName } from "./surfaces";

function RadioGroup<T extends string>({
	className,
	...props
}: WithClassName<ComponentProps<typeof RadioGroupPrimitive<T>>>) {
	return (
		<RadioGroupPrimitive<T>
			data-slot="radio-group"
			className={cn("relative flex flex-col gap-2", className)}
			{...props}
		/>
	);
}

export { Radio, RadioGroup, RadioIndicator };
