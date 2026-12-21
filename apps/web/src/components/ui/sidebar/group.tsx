import { renderElement } from "@ui-sdk/react/primitive";
import type { PartProps } from "@ui-sdk/react/primitive";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

function SidebarGroup({ className, ...props }: ComponentProps<"div">) {
	return (
		<div
			data-slot="sidebar-group"
			data-sidebar="group"
			className={cn("relative flex w-full min-w-0 flex-col px-3 py-1", className)}
			{...props}
		/>
	);
}

function SidebarGroupLabel({
	className,
	render,
	...props
}: Omit<PartProps<"div">, "className"> & { className?: string }) {
	return renderElement(
		"div",
		{
			"data-slot": "sidebar-group-label",
			"data-sidebar": "group-label",
			className: cn(
				"text-muted-foreground ring-sidebar-ring flex h-6 shrink-0 items-center rounded-md px-2.5 text-xs font-medium outline-hidden transition-[margin,opacity] duration-200 ease-(--ease-out) focus-visible:ring-2 [&>svg]:size-[18px] [&>svg]:shrink-0",
				"group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0",
				className,
			),
			...props,
		},
		render,
	);
}

export { SidebarGroup, SidebarGroupLabel };
