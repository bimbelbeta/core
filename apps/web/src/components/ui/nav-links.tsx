import {
	NavigationMenu,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
} from "@ui-sdk/react/navigation-menu";
import type { ReactElement } from "react";
import { useLayoutEffect, useRef } from "react";
import { buttonVariants } from "@/components/ui/button-variants";

type NavLink = { key: string; label: string; current: boolean; render: ReactElement };

const linkClassName = buttonVariants({ size: "xl", variant: "ghost" });

function NavLinks({ label, links }: { label: string; links: NavLink[] }) {
	const listRef = useRef<HTMLUListElement>(null);
	const indicatorRef = useRef<HTMLDivElement>(null);
	const activeIndex = links.findIndex((link) => link.current);

	useLayoutEffect(() => {
		const list = listRef.current;
		const indicator = indicatorRef.current;
		if (!list || !indicator) return;

		const measure = () => {
			const item = list.children[activeIndex];
			if (!(item instanceof HTMLElement)) {
				indicator.removeAttribute("data-visible");
				return;
			}
			const left = item.offsetLeft;
			const right = list.offsetWidth - item.offsetLeft - item.offsetWidth;
			indicator.style.setProperty("--active-item-left", `${left}px`);
			indicator.style.setProperty("--active-item-right", `${right}px`);
			indicator.setAttribute("data-visible", "");
		};

		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(list);
		return () => observer.disconnect();
	}, [activeIndex]);

	return (
		<NavigationMenu aria-label={label} className="relative">
			<NavigationMenuList ref={listRef} className="flex items-center gap-2">
				{links.map((link) => (
					<NavigationMenuItem key={link.key}>
						<NavigationMenuLink current={link.current} render={link.render} className={linkClassName}>
							{link.label}
						</NavigationMenuLink>
					</NavigationMenuItem>
				))}
			</NavigationMenuList>
			<div
				ref={indicatorRef}
				aria-hidden="true"
				className="bg-primary pointer-events-none absolute inset-0 flex items-center gap-2 opacity-0 transition-[clip-path,opacity] duration-250 ease-(--ease-out) [clip-path:inset(0_var(--active-item-right)_0_var(--active-item-left)_round_var(--radius-md))] data-visible:opacity-100 motion-reduce:transition-none"
			>
				{links.map((link) => (
					<span key={link.key} className={buttonVariants({ size: "xl", variant: "ghost", className: "text-white" })}>
						{link.label}
					</span>
				))}
			</div>
		</NavigationMenu>
	);
}

export { NavLinks };
