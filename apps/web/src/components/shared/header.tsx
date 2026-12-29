import { ROLES } from "@bimbelbeta/contract/common/enum-values";
import { ListIcon, XIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { Sheet, SheetContent, SheetTitle } from "../ui/sheet";

const navSections = [
	{ label: "Fitur", href: "#features" },
	{ label: "Testimoni", href: "#testimoni" },
	{ label: "Harga", href: "#harga" },
	{ label: "FAQ", href: "#faq" },
] as const;

export default function Header() {
	const session = authClient.useSession();
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [scrolled, setScrolled] = useState(false);

	useEffect(() => {
		const update = () => setScrolled(window.scrollY > 8);
		update();
		window.addEventListener("scroll", update, { passive: true });
		return () => window.removeEventListener("scroll", update);
	}, []);

	const user = session.data?.user;
	const isAdmin = user?.role === ROLES.ADMIN || user?.role === ROLES.SUPER_ADMIN;
	const actions = user
		? [
				{ label: "Lanjut belajar", to: "/dashboard" } as const,
				...(isAdmin ? [{ label: "Sini, min!", to: "/admin" } as const] : []),
			]
		: ([
				{ label: "Daftar", to: "/register" },
				{ label: "Masuk", to: "/login" },
			] as const);
	const closeMenu = () => setMobileMenuOpen(false);

	return (
		<header
			className={cn(
				"pt-safe fixed inset-x-0 top-0 z-50 transition-colors duration-200 ease-(--ease-out) motion-reduce:transition-none",
				scrolled ? "bg-white/80 shadow-xs backdrop-blur-md" : "bg-transparent",
			)}
		>
			<div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-6 md:px-8">
				<Link to="/" className="shrink-0 leading-none font-bold">
					<span className="text-secondary-900">Bimbel</span>
					<span className="text-tertiary-1000">Beta</span>
				</Link>

				<div className="hidden items-center gap-2.5 md:flex">
					{actions.map((action, i) => (
						<Button
							key={action.to}
							variant={i === 0 ? "default" : "outline-subtle"}
							size="cta"
							render={<Link to={action.to} />}
						>
							{action.label}
						</Button>
					))}
				</div>

				<Button
					variant="ghost"
					size="icon-sm"
					aria-label="Buka menu"
					className="hit-area-1 md:hidden"
					onClick={() => setMobileMenuOpen(true)}
				>
					<ListIcon className="size-6" />
				</Button>
			</div>

			<Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen} side="right">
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
		</header>
	);
}
