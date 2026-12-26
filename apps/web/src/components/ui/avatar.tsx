import {
	Avatar as AvatarPrimitive,
	AvatarFallback as AvatarFallbackPrimitive,
	AvatarImage as AvatarImagePrimitive,
} from "@ui-sdk/react/avatar";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import type { WithClassName } from "./surfaces";

const avatarVariants = {
	default: "size-10",
	profile: "bg-secondary-800 size-24 border-3 border-white text-3xl font-bold text-white",
	logo: "size-10 rounded-md",
} as const;

const avatarFallbackVariants = {
	default: "bg-muted",
	profile: "bg-secondary-800 text-white",
	logo: "bg-muted text-muted-foreground rounded-md",
} as const;

function Avatar({
	className,
	variant = "default",
	...props
}: WithClassName<ComponentProps<typeof AvatarPrimitive>> & { variant?: keyof typeof avatarVariants }) {
	return (
		<AvatarPrimitive
			data-slot="avatar"
			className={cn("relative flex shrink-0 overflow-hidden rounded-full", avatarVariants[variant], className)}
			{...props}
		/>
	);
}

function AvatarImage({ className, ...props }: WithClassName<ComponentProps<typeof AvatarImagePrimitive>>) {
	return (
		<AvatarImagePrimitive
			data-slot="avatar-image"
			className={cn("aspect-square size-full object-cover", className)}
			{...props}
		/>
	);
}

function AvatarFallback({
	className,
	variant = "default",
	...props
}: WithClassName<ComponentProps<typeof AvatarFallbackPrimitive>> & {
	variant?: keyof typeof avatarFallbackVariants;
}) {
	return (
		<AvatarFallbackPrimitive
			data-slot="avatar-fallback"
			className={cn(
				"flex size-full items-center justify-center rounded-full",
				avatarFallbackVariants[variant],
				className,
			)}
			{...props}
		/>
	);
}

export { Avatar, AvatarFallback, AvatarImage };
