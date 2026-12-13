import { Tabs as TabsPrimitive, TabsList as TabsListPrimitive, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import type * as React from "react";

import { cn } from "@/lib/utils";
import type { WithClassName } from "./surfaces";

function Tabs<T extends string>({ className, ...props }: WithClassName<React.ComponentProps<typeof TabsPrimitive<T>>>) {
	return <TabsPrimitive<T> className={cn("flex flex-col gap-2", className)} {...props} />;
}

type TabsVariant = "underline" | "pill";

const tabsListVariants: Record<TabsVariant, string> = {
	underline: "border-border gap-2 border-b sm:gap-5",
	pill: "mb-1.5 gap-3 pb-0.5",
};

const tabsTriggerVariants: Record<TabsVariant, string> = {
	underline: cn(
		"text-muted-foreground hover:text-foreground -mb-px rounded-none border-b-[3px] border-transparent pt-1 pb-1.5 text-sm font-normal",
		"data-selected:border-primary data-selected:text-foreground data-selected:font-medium",
	),
	pill: cn(
		"border-primary-200 text-primary-400 hover:border-primary-300 rounded-lg border bg-white px-4 py-2 text-xs font-medium shadow-xs",
		"data-selected:border-primary-300 data-selected:bg-primary-300 data-selected:text-white",
	),
};

function TabsList({
	className,
	variant = "underline",
	...props
}: WithClassName<React.ComponentProps<typeof TabsListPrimitive>> & { variant?: TabsVariant }) {
	return (
		<TabsListPrimitive
			className={cn(
				"flex w-full [scrollbar-width:none] overflow-x-auto [&::-webkit-scrollbar]:hidden",
				tabsListVariants[variant],
				"sm:data-[orientation=vertical]:w-36 sm:data-[orientation=vertical]:shrink-0 sm:data-[orientation=vertical]:flex-col sm:data-[orientation=vertical]:gap-0 sm:data-[orientation=vertical]:overflow-visible sm:data-[orientation=vertical]:border-b-0 sm:data-[orientation=vertical]:border-l",
				className,
			)}
			{...props}
		/>
	);
}

function TabsTrigger({
	className,
	variant = "underline",
	...props
}: WithClassName<React.ComponentProps<typeof TabsTab>> & { variant?: TabsVariant }) {
	return (
		<TabsTab
			className={cn(
				"group/tab focus-visible:ring-ring/50 inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors outline-none focus-visible:ring-2 data-disabled:pointer-events-none data-disabled:opacity-50",
				tabsTriggerVariants[variant],
				"sm:data-[orientation=vertical]:mb-0 sm:data-[orientation=vertical]:-ml-px sm:data-[orientation=vertical]:justify-start sm:data-[orientation=vertical]:border-b-0 sm:data-[orientation=vertical]:border-l-2 sm:data-[orientation=vertical]:py-2 sm:data-[orientation=vertical]:pr-3 sm:data-[orientation=vertical]:pl-3",
				"[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
		/>
	);
}

function TabsContent({ className, ...props }: WithClassName<React.ComponentProps<typeof TabsPanel>>) {
	return <TabsPanel className={cn("flex-1 outline-none", className)} {...props} />;
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
