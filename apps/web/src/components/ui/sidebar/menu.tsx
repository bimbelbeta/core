import { renderElement } from "@ui-sdk/react/primitive";
import type { PartProps } from "@ui-sdk/react/primitive";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useSidebar } from "./shared";

function SidebarMenu({ className, ...props }: ComponentProps<"ul">) {
	return (
		<ul
			data-slot="sidebar-menu"
			data-sidebar="menu"
			className={cn("flex w-full min-w-0 flex-col gap-0.5", className)}
			{...props}
		/>
	);
}

function SidebarMenuItem({ className, ...props }: ComponentProps<"li">) {
	return (
		<li
			data-slot="sidebar-menu-item"
			data-sidebar="menu-item"
			className={cn("group/menu-item relative", className)}
			{...props}
		/>
	);
}

const sidebarMenuButtonVariants = cva(
	"peer/menu-button ring-sidebar-ring hover:bg-sidebar-accent hover:text-sidebar-accent-foreground active:bg-sidebar-accent active:text-sidebar-accent-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground data-open:hover:bg-sidebar-accent data-open:hover:text-sidebar-accent-foreground flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm outline-hidden transition-[width,background-color,color] duration-200 ease-(--ease-drawer) group-has-data-[sidebar=menu-action]/menu-item:pr-8 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)---spacing(6))] focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[active=true]:font-medium [&>span:last-child]:shrink-0 [&>span:last-child]:whitespace-nowrap [&>svg]:size-[18px] [&>svg]:shrink-0",
	{
		variants: {
			variant: {
				default:
					"text-foreground hover:bg-sidebar-accent data-[active=true]:text-foreground gap-2.5 px-2.5 font-normal data-[active=true]:bg-neutral-200/70 data-[active=true]:font-normal",
				destructive:
					"text-destructive hover:bg-destructive/10 hover:text-destructive active:text-destructive gap-2.5 px-2.5 font-normal",
				outline:
					"bg-background hover:bg-sidebar-accent hover:text-sidebar-accent-foreground shadow-[0_0_0_1px_hsl(var(--sidebar-border))] hover:shadow-[0_0_0_1px_hsl(var(--sidebar-accent))]",
			},
			size: {
				default: "text-meta h-8",
				sm: "h-7 text-xs",
				lg: "h-auto gap-2.5 px-2.5 py-2 text-sm",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);

function SidebarMenuButton({
	render,
	isActive = false,
	variant = "default",
	size = "default",
	tooltip,
	className,
	...props
}: Omit<PartProps<"button">, "className"> & {
	className?: string;
	isActive?: boolean;
	tooltip?: string | ComponentProps<typeof TooltipContent>;
} & VariantProps<typeof sidebarMenuButtonVariants>) {
	const { isMobile, state } = useSidebar();

	const button = renderElement(
		"button",
		{
			"data-slot": "sidebar-menu-button",
			"data-sidebar": "menu-button",
			"data-size": size,
			"data-active": isActive,
			className: cn(sidebarMenuButtonVariants({ variant, size }), className),
			...props,
		},
		render,
	);

	if (!tooltip) {
		return button;
	}

	const tooltipProps = typeof tooltip === "string" ? { children: tooltip } : tooltip;

	return (
		<Tooltip disabled={state !== "collapsed" || isMobile}>
			<TooltipTrigger render={button} />
			<TooltipContent side="right" align="center" {...tooltipProps} />
		</Tooltip>
	);
}

export { SidebarMenu, SidebarMenuButton, SidebarMenuItem };
