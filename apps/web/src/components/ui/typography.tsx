import type * as React from "react";
import { cn } from "@/lib/utils";
import {
	type TypographyTone,
	typographyTones,
	type TypographyVariant,
	typographyVariants,
	type TypographyWeight,
	typographyWeights,
} from "./typography-variants";

type TypographyProps<T extends React.ElementType> = {
	variant?: TypographyVariant;
	tone?: TypographyTone;
	weight?: TypographyWeight;
	truncate?: boolean;
	as?: T;
} & Omit<React.ComponentPropsWithoutRef<T>, "as" | "variant" | "tone" | "weight" | "truncate">;

function Typography<T extends React.ElementType = "p">({
	variant = "body",
	tone,
	weight,
	truncate,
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
				className,
			)}
			{...props}
		/>
	);
}

export { Typography };
