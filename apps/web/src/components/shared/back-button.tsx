import { ArrowLeftIcon } from "@phosphor-icons/react";
import { createLink } from "@tanstack/react-router";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { navButtonClassName } from "./nav-button-styles";

function BackButtonAnchor({
	className,
	appearance = "solid",
	children: _children,
	...props
}: ComponentProps<"a"> & { appearance?: "solid" | "outline" }) {
	return (
		<a {...props} className={cn(navButtonClassName(appearance), className)}>
			<ArrowLeftIcon size={20} weight="bold" />
			Kembali
		</a>
	);
}

export const BackButton = createLink(BackButtonAnchor);
