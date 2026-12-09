import { ArrowRightIcon } from "@phosphor-icons/react";
import { createLink } from "@tanstack/react-router";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { navButtonClassName } from "./nav-button-styles";

function NextButtonAnchor({ className, children: _children, ...props }: ComponentProps<"a">) {
	return (
		<a {...props} className={cn(navButtonClassName("solid"), className)}>
			Selanjutnya
			<ArrowRightIcon size={20} weight="bold" />
		</a>
	);
}

export const NextButton = createLink(NextButtonAnchor);
