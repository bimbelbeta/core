import { ROLES } from "@bimbelbeta/contract/common/constants";
import { ListIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";

const LazyHeaderMobileSheet = lazy(() => import("./header-mobile-sheet"));
const prefetchMobileSheet = () => {
	void import("./header-mobile-sheet");
};

const navSections = [
	{ label: "Fitur", href: "#features" },
	{ label: "Testimoni", href: "#testimoni" },
	{ label: "Harga", href: "#harga" },
	{ label: "FAQ", href: "#faq" },
] as const;

export default function Header() {
	const session = authClient.useSession();
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [hasOpenedMenu, setHasOpenedMenu] = useState(false);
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
	const openMenu = () => {
		setHasOpenedMenu(true);
		setMobileMenuOpen(true);
	};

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
					onMouseEnter={prefetchMobileSheet}
					onFocus={prefetchMobileSheet}
					onTouchStart={prefetchMobileSheet}
					onClick={openMenu}
				>
					<ListIcon className="size-6" />
				</Button>
			</div>

			{hasOpenedMenu && (
				<Suspense fallback={null}>
					<LazyHeaderMobileSheet
						open={mobileMenuOpen}
						onOpenChange={setMobileMenuOpen}
						navSections={navSections}
						actions={actions}
					/>
				</Suspense>
			)}
		</header>
	);
}
