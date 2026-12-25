import { renderElement } from "@ui-sdk/react/primitive";
import type { PartProps } from "@ui-sdk/react/primitive";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const containerVariants = cva("mx-auto flex w-full max-w-4xl flex-col px-3 md:px-8", {
	variants: {
		variant: {
			default: "gap-4 py-6 md:py-8",
			page: "gap-6 pt-24 pb-12 md:pt-30 md:pb-16",
			flush: "gap-6 py-0",
			sheet:
				"min-h-dvh gap-6 border-x border-neutral-200 bg-white pt-28 pb-12 md:mt-20 md:min-h-[calc(100dvh-5rem)] md:rounded-t-xl md:border-t md:pt-8",
		},
	},
	defaultVariants: {
		variant: "default",
	},
});

export const Container = ({
	className,
	variant,
	render,
	children,
}: Pick<PartProps<"div">, "render"> & {
	className?: string;
	children?: React.ReactNode;
} & VariantProps<typeof containerVariants>) =>
	renderElement("div", { className: cn(containerVariants({ variant }), className), children }, render);
