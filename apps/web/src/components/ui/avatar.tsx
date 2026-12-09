import {
	Avatar as AvatarPrimitive,
	AvatarFallback as AvatarFallbackPrimitive,
	AvatarImage as AvatarImagePrimitive,
} from "@ui-sdk/react/avatar";
import type * as React from "react";

import { cn } from "@/lib/utils";

type WithClassName<T> = Omit<T, "className"> & { className?: string };

function Avatar({ className, ...props }: WithClassName<React.ComponentProps<typeof AvatarPrimitive>>) {
	return (
		<AvatarPrimitive className={cn("relative flex size-8 shrink-0 overflow-hidden rounded-md", className)} {...props} />
	);
}

function AvatarImage({ className, ...props }: WithClassName<React.ComponentProps<typeof AvatarImagePrimitive>>) {
	return <AvatarImagePrimitive className={cn("aspect-square size-full", className)} {...props} />;
}

function AvatarFallback({ className, ...props }: WithClassName<React.ComponentProps<typeof AvatarFallbackPrimitive>>) {
	return (
		<AvatarFallbackPrimitive
			className={cn(
				"bg-muted text-foreground/70 text-meta flex size-full items-center justify-center rounded-[inherit] font-medium",
				className,
			)}
			{...props}
		/>
	);
}

export { Avatar, AvatarFallback, AvatarImage };
