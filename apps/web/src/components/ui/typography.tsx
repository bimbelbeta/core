import type { ComponentPropsWithoutRef, ElementType } from "react";
import { cn } from "@/lib/utils";
import { typographyTones, typographyVariants, typographyWeights } from "./typography-variants";
import type { TypographyTone, TypographyVariant, TypographyWeight } from "./typography-variants";

type TypographyProps<T extends ElementType> = {
	variant?: TypographyVariant;
	tone?: TypographyTone;
	weight?: TypographyWeight;
	truncate?: boolean;
	clampTwoLines?: boolean;
	tabularNums?: boolean;
	as?: T;
} & Omit<
	ComponentPropsWithoutRef<T>,
	"as" | "variant" | "tone" | "weight" | "truncate" | "clampTwoLines" | "tabularNums"
>;

function Typography<T extends ElementType = "p">({
	variant = "body",
	tone,
	weight,
	truncate,
	clampTwoLines,
	tabularNums,
	as,
	className,
	...props
}: TypographyProps<T>) {
	const config = typographyVariants[variant];
	const Comp = as ?? config.element;

	return (
		<Comp
			data-typography-variant={variant}
			className={cn(
				config.className,
				typographyTones[tone ?? config.tone],
				weight && typographyWeights[weight],
				truncate && "truncate",
				clampTwoLines && "line-clamp-2",
				tabularNums && "tabular-nums",
				className,
			)}
			{...props}
		/>
	);
}

export { Typography };
