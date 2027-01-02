import { XIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { Button } from "../ui/button";
import { Sheet, SheetContent, SheetTitle } from "../ui/sheet";

export interface HeaderNavAction {
	readonly label: string;
	readonly to: "/dashboard" | "/admin" | "/register" | "/login";
}

interface HeaderMobileSheetProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	navSections: readonly { readonly label: string; readonly href: string }[];
	actions: readonly HeaderNavAction[];
}

export default function HeaderMobileSheet({ open, onOpenChange, navSections, actions }: HeaderMobileSheetProps) {
	const closeMenu = () => onOpenChange(false);

	return (
		<Sheet open={open} onOpenChange={onOpenChange} side="right">
			<SheetContent showCloseButton={false} className="flex flex-col">
				<div className="flex items-center justify-between">
					<SheetTitle render={<Link to="/" onClick={closeMenu} />}>
						<span className="text-xl leading-none font-bold">
							<span className="text-secondary-900">Bimbel</span>
							<span className="text-tertiary-1000">Beta</span>
						</span>
					</SheetTitle>
					<Button variant="ghost" size="icon-sm" aria-label="Tutup menu" className="hit-area-1" onClick={closeMenu}>
						<XIcon className="size-6" />
					</Button>
				</div>

				<nav aria-label="Navigasi halaman" className="mt-4 flex flex-col gap-1">
					{navSections.map((item) => (
						<a
							key={item.href}
							href={item.href}
							onClick={closeMenu}
							className="text-secondary-900 hover:bg-muted active:bg-muted transition-press flex min-h-11 items-center rounded-lg px-3 py-2.5 text-base font-medium duration-150 ease-(--ease-out) active:scale-99 motion-reduce:transition-none"
						>
							{item.label}
						</a>
					))}
				</nav>

				<div className="mt-auto flex flex-col gap-2.5 border-t pt-5">
					{actions.map((action, i) => (
						<Button
							key={action.to}
							variant={i === 0 ? "default" : "outline-subtle"}
							size="xl"
							className="w-full"
							render={<Link to={action.to} onClick={closeMenu} />}
						>
							{action.label}
						</Button>
					))}
				</div>
			</SheetContent>
		</Sheet>
	);
}
