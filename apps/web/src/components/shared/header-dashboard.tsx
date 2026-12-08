import { ListIcon, SignOutIcon, XIcon } from "@phosphor-icons/react";
import { Link, useLocation, useRouteContext, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, useMotionValueEvent, useScroll } from "motion/react";
import * as m from "motion/react-m";
import { useLayoutEffect, useRef, useState } from "react";
import { LogoutDialog } from "@/components/shared/logout-dialog";
import { buttonVariants } from "@/components/ui/button-variants";
import { getInitials } from "@/lib/formatter";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger,
} from "../ui/dropdown-menu";

const links = [
	{
		name: "Dashboard",
		to: "/dashboard",
		external: false,
	},
	{
		name: "Kelas",
		to: "/classes",
		external: false,
	},
	{
		name: "Tryout",
		to: "/tryout",
		external: false,
	},
	{
		name: "Premium",
		to: "/premium",
		external: false,
	},
] as const;

export function HeaderDashboard() {
	const location = useLocation();
	const { session } = useRouteContext({ from: "/_authenticated" });
	const [open, setOpen] = useState(false);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [scrolled, setScrolled] = useState(false);
	const { scrollY } = useScroll();
	const isNavigating = useRouterState({ select: (state) => state.isLoading });

	const navRef = useRef<HTMLDivElement>(null);
	const [activeInset, setActiveInset] = useState<{ left: number; right: number } | null>(null);
	const activeIndex = links.findIndex((link) => location.pathname.startsWith(link.to));

	useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 0));

	useLayoutEffect(() => {
		const nav = navRef.current;
		if (!nav) return;
		const measure = () => {
			const item = nav.children[activeIndex];
			if (!(item instanceof HTMLElement)) return setActiveInset(null);
			setActiveInset({ left: item.offsetLeft, right: nav.offsetWidth - item.offsetLeft - item.offsetWidth });
		};
		const observer = new ResizeObserver(measure);
		observer.observe(nav);
		return () => observer.disconnect();
	}, [activeIndex]);

	const userInitials = session?.user.name ? getInitials(session.user.name) : "U";

	return (
		<m.header
			layoutScroll
			className={cn(
				"fixed inset-x-0 top-0 z-50 transition duration-200",
				scrolled ? "bg-white/70 shadow-xs backdrop-blur-md" : "bg-transparent",
			)}
		>
			<div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 md:px-8">
				<Link to="/" className="leading-none font-bold">
					<span className="text-secondary-900">Bimbel</span>
					<span className="text-tertiary-1000">Beta</span>
				</Link>

				<div className="flex items-center gap-6">
					{/* Desktop Navigation */}
					<div ref={navRef} className="relative hidden h-full items-center gap-2 md:flex">
						{links.map((link) => (
							<Button key={link.to} size="xl" variant="ghost" asChild>
								<Link to={link.to}>{link.name}</Link>
							</Button>
						))}
						{activeInset && (
							<m.div
								aria-hidden
								className="bg-primary pointer-events-none absolute inset-0 flex items-center gap-2"
								initial={false}
								animate={{
									clipPath: `inset(0 ${activeInset.right}px 0 ${activeInset.left}px round var(--radius-md))`,
								}}
								transition={{ duration: 0.3, ease: "easeOut" }}
							>
								{links.map((link) => (
									<span
										key={link.to}
										className={buttonVariants({ size: "xl", variant: "ghost", className: "text-white" })}
									>
										{link.name}
									</span>
								))}
							</m.div>
						)}
					</div>

					{/* Desktop User Profile */}
					<div className="hidden md:flex md:items-center md:gap-4">
						<DropdownMenu>
							<DropdownMenuTrigger>
								<div className="rounded-default bg-secondary-800 hover:bg-secondary-700 flex size-10 items-center justify-center text-sm font-normal text-white transition-colors">
									{userInitials}
								</div>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>{session?.user.name}</DropdownMenuLabel>
								<DropdownMenuItem variant="destructive" onSelect={() => setOpen(true)}>
									<SignOutIcon className="mr-2 size-4" />
									Log Out
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>

					{/* Mobile Menu Button */}
					<Button
						variant="ghost"
						size="icon"
						aria-label="Buka menu"
						className="md:hidden"
						onClick={() => setMobileMenuOpen(true)}
					>
						<ListIcon className="size-6" />
					</Button>
				</div>
			</div>

			{/* Mobile Menu Overlay */}
			<AnimatePresence>
				{mobileMenuOpen && (
					<div className="fixed inset-0 z-50 md:hidden">
						<m.div
							className="absolute inset-0 bg-black/50"
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							transition={{ duration: 0.2 }}
							onClick={() => setMobileMenuOpen(false)}
						/>
						<m.div
							className="absolute inset-x-0 top-0 flex min-h-screen w-full flex-col bg-white p-6 shadow-2xl"
							initial={{ y: "-100%" }}
							animate={{ y: 0 }}
							exit={{ y: "-100%" }}
							transition={{ duration: 0.25, ease: "easeOut" }}
						>
							<div className="flex items-center justify-between">
								<Link to="/" className="text-2xl leading-none font-bold" onClick={() => setMobileMenuOpen(false)}>
									<span className="text-secondary-900">Bimbel</span>
									<span className="text-tertiary-1000">Beta</span>
								</Link>
								<Button variant="ghost" size="icon" aria-label="Tutup menu" onClick={() => setMobileMenuOpen(false)}>
									<XIcon className="size-6" />
								</Button>
							</div>

							<m.div
								className="mt-8 flex flex-col gap-4"
								initial={{ opacity: 0, y: 8 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ delay: 0.1, duration: 0.3 }}
							>
								{links.map((link) => {
									const isActive = !link.external && location.pathname.startsWith(link.to);

									if (link.external) {
										return (
											<a
												key={link.to}
												href={link.to}
												target="_blank"
												rel="noopener noreferrer"
												className="text-secondary-900 hover:bg-accent rounded-md px-4 py-3 text-lg font-medium"
												onClick={() => setMobileMenuOpen(false)}
											>
												{link.name}
											</a>
										);
									}

									return (
										<Link
											key={link.to}
											to={link.to}
											className={`hover:bg-accent rounded-md px-4 py-3 text-lg ${
												isActive ? "bg-secondary-100/50 text-secondary-800 font-bold" : "text-secondary-900 font-medium"
											}`}
											onClick={() => setMobileMenuOpen(false)}
										>
											{link.name}
										</Link>
									);
								})}
							</m.div>

							<div className="mt-auto border-t border-neutral-200 pt-6">
								<div className="mb-4 flex items-center gap-3">
									<div className="rounded-default bg-secondary-800 flex size-10 items-center justify-center text-sm font-normal text-white">
										{userInitials}
									</div>
									<span className="font-medium">{session?.user.name}</span>
								</div>
								<Button
									variant="destructive"
									className="w-full justify-start"
									onClick={() => {
										setMobileMenuOpen(false);
										setOpen(true);
									}}
								>
									<SignOutIcon className="mr-2 size-4" />
									Log Out
								</Button>
							</div>
						</m.div>
					</div>
				)}
			</AnimatePresence>

			{isNavigating && (
				<output aria-label="Memuat halaman" className="absolute inset-x-0 bottom-0 block h-0.5 overflow-hidden">
					<div className="bg-primary animate-nav-progress h-full w-2/5 rounded-full" />
				</output>
			)}

			<LogoutDialog open={open} onOpenChange={setOpen} />
		</m.header>
	);
}
