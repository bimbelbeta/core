import {
	NavigationMenu,
	NavigationMenuIndicator,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
} from "@ui-sdk/react/navigation-menu";
import type * as React from "react";
import { buttonVariants } from "@/components/ui/button-variants";

type NavLink = { key: string; label: string; current: boolean; render: React.ReactElement };

const linkClassName = buttonVariants({ size: "xl", variant: "ghost" });

function NavLinks({ label, links }: { label: string; links: NavLink[] }) {
	return (
		<NavigationMenu aria-label={label} className="relative">
			<NavigationMenuList className="flex items-center gap-2">
				{links.map((link) => (
					<NavigationMenuItem key={link.key}>
						<NavigationMenuLink current={link.current} render={link.render} className={linkClassName}>
							{link.label}
						</NavigationMenuLink>
					</NavigationMenuItem>
				))}
			</NavigationMenuList>
			<NavigationMenuIndicator className="bg-primary pointer-events-none absolute inset-0 flex items-center gap-2 opacity-0 transition-[clip-path,opacity] duration-250 ease-(--ease-out) [clip-path:inset(0_var(--active-item-right)_0_var(--active-item-left)_round_var(--radius-md))] data-visible:opacity-100 motion-reduce:transition-none">
				{links.map((link) => (
					<span key={link.key} className={buttonVariants({ size: "xl", variant: "ghost", className: "text-white" })}>
						{link.label}
					</span>
				))}
			</NavigationMenuIndicator>
		</NavigationMenu>
	);
}

export { NavLinks };
