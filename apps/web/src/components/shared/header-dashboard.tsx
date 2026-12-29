import type { TryoutLevel } from "@bimbelbeta/contract/common/enums";
import { ListIcon, SignOutIcon, UserCircleIcon, XIcon } from "@phosphor-icons/react";
import { Link, useLocation, useRouteContext, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { NavLinks } from "@/components/ui/nav-links";
import { useLogout } from "@/hooks/use-logout";
import { useTryoutRouteLevel } from "@/hooks/use-tryout-route-level";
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
import { Sheet, SheetContent, SheetTitle } from "../ui/sheet";
import { StudentCommandPalette } from "./student-command-palette";

const links = [
	{
		key: "/dashboard",
		name: "Dashboard",
		to: "/dashboard",
		search: undefined,
		level: undefined,
	},
	{
		key: "/classes",
		name: "Kelas",
		to: "/classes",
		search: undefined,
		level: undefined,
	},
	{
		key: "/tryout?level=utbk",
		name: "Tryout UTBK",
		to: "/tryout",
		search: { level: "utbk" as const },
		level: "utbk" as const,
	},
	{
		key: "/tryout?level=tka",
		name: "Tryout TKA",
		to: "/tryout",
		search: { level: "tka" as const },
		level: "tka" as const,
	},
] as const;

function isLinkActive(
	pathname: string,
	searchStr: string,
	link: (typeof links)[number],
	routeLevel: TryoutLevel | undefined,
) {
	if (!pathname.startsWith(link.to)) return false;
	if (!link.level) return true;
	const searchLevel = new URLSearchParams(searchStr).get("level");
	const activeLevel = searchLevel === "tka" || searchLevel === "utbk" ? searchLevel : (routeLevel ?? "utbk");
	return activeLevel === link.level;
}

export function HeaderDashboard() {
	const location = useLocation();
	const routeLevel = useTryoutRouteLevel(location.pathname);
	const { session } = useRouteContext({ from: "/_authenticated" });
	const { confirmLogout } = useLogout();
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [scrolled, setScrolled] = useState(false);
	const isNavigating = useRouterState({ select: (state) => state.isLoading });

	useEffect(() => {
		const update = () => setScrolled(window.scrollY > 0);
		update();
		window.addEventListener("scroll", update, { passive: true });
		return () => window.removeEventListener("scroll", update);
	}, []);

	const userName = session?.user.name?.trim() || session?.user.email || "Akun";
	const userInitials = (session?.user.name && getInitials(session.user.name)) || "U";

	return (
		<header
			className={cn(
				"pt-safe fixed inset-x-0 top-0 z-50 transition-colors duration-200 ease-(--ease-out) motion-reduce:transition-none",
				scrolled ? "bg-white/70 shadow-xs backdrop-blur-md" : "bg-transparent",
			)}
		>
			<div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 md:px-8">
				<Link to="/" className="shrink-0 leading-none font-bold">
					<span className="text-secondary-900">Bimbel</span>
					<span className="text-tertiary-1000">Beta</span>
				</Link>

				<div className="flex items-center gap-2 md:gap-3 lg:gap-6">
					<div className="hidden h-full items-center md:flex">
						<NavLinks
							label="Navigasi utama"
							links={links.map((link) => ({
								key: link.key,
								label: link.name,
								current: isLinkActive(location.pathname, location.searchStr, link, routeLevel),
								render: link.search ? <Link to={link.to} search={link.search} /> : <Link to={link.to} />,
							}))}
						/>
					</div>

					<StudentCommandPalette />

					<div className="hidden md:flex md:items-center md:gap-4">
						<DropdownMenu>
							<DropdownMenuTrigger aria-label="Menu akun">
								<div className="bg-secondary-800 hover:bg-secondary-700 transition-press flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-normal text-white duration-150 ease-(--ease-out) select-none active:scale-97 motion-reduce:transition-none">
									{userInitials}
								</div>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>
									<span className="block max-w-56 truncate" title={userName}>
										{userName}
									</span>
								</DropdownMenuLabel>
								<DropdownMenuItem render={<Link to="/profile" />}>
									<UserCircleIcon />
									Profil
								</DropdownMenuItem>
								<DropdownMenuItem variant="destructive" onSelect={() => void confirmLogout()}>
									<SignOutIcon />
									Keluar
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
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
			</div>

			<Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen} side="top">
				<SheetContent variant="screen" showCloseButton={false}>
					<div className="flex items-center justify-between">
						<SheetTitle render={<Link to="/" onClick={() => setMobileMenuOpen(false)} />}>
							<span className="text-2xl leading-none font-bold">
								<span className="text-secondary-900">Bimbel</span>
								<span className="text-tertiary-1000">Beta</span>
							</span>
						</SheetTitle>
						<Button
							variant="ghost"
							size="icon-sm"
							aria-label="Tutup menu"
							className="hit-area-1"
							onClick={() => setMobileMenuOpen(false)}
						>
							<XIcon className="size-6" />
						</Button>
					</div>

					<nav aria-label="Navigasi utama" className="mt-8 flex flex-col gap-4">
						{links.map((link) => {
							const isActive = isLinkActive(location.pathname, location.searchStr, link, routeLevel);

							return (
								<Link
									key={link.key}
									to={link.to}
									search={link.search}
									aria-current={isActive ? "page" : undefined}
									className={`hover:bg-accent active:bg-accent transition-press flex min-h-11 items-center rounded-md px-4 py-3 text-lg duration-150 ease-(--ease-out) active:scale-99 motion-reduce:transition-none ${
										isActive ? "bg-secondary-100/50 text-secondary-800 font-bold" : "text-secondary-900 font-medium"
									}`}
									onClick={() => setMobileMenuOpen(false)}
								>
									{link.name}
								</Link>
							);
						})}
					</nav>

					<div className="mt-auto border-t pt-6">
						<Link
							to="/profile"
							className="hover:bg-accent active:bg-accent transition-press mb-4 flex items-center gap-3 rounded-md p-2 duration-150 ease-(--ease-out) active:scale-99 motion-reduce:transition-none"
							onClick={() => setMobileMenuOpen(false)}
						>
							<div className="bg-secondary-800 flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-normal text-white">
								{userInitials}
							</div>
							<span className="flex min-w-0 flex-col">
								<span className="truncate font-medium" title={userName}>
									{userName}
								</span>
								<span className="text-muted-foreground text-xs">Lihat profil</span>
							</span>
						</Link>
						<Button
							variant="destructive"
							className="w-full justify-start"
							onClick={() => {
								setMobileMenuOpen(false);
								void confirmLogout();
							}}
						>
							<SignOutIcon />
							Keluar
						</Button>
					</div>
				</SheetContent>
			</Sheet>

			{isNavigating && (
				<output aria-label="Memuat halaman" className="absolute inset-x-0 bottom-0 block h-0.5 overflow-hidden">
					<div className="bg-primary animate-nav-progress h-full w-2/5 rounded-full motion-reduce:w-full motion-reduce:translate-x-0 motion-reduce:animate-pulse" />
				</output>
			)}
		</header>
	);
}
