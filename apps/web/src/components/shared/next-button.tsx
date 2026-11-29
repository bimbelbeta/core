import { ArrowRightIcon } from "@phosphor-icons/react";
import { createLink } from "@tanstack/react-router";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "../ui/button";

function NextButtonAnchor({ className, children: _children, ...props }: ComponentProps<"a">) {
	return (
		<a
			{...props}
			className={cn(buttonVariants({ size: "sm" }), "gap-2 px-3.5 py-2 text-xs text-white shadow-xs", className)}
		>
			Selanjutnya
			<ArrowRightIcon size={20} weight="bold" />
		</a>
	);
}

export const NextButton = createLink(NextButtonAnchor);
