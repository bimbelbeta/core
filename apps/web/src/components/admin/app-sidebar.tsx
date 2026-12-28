import { ROLES } from "@bimbelbeta/contract/common/roles";
import {
	ArchiveIcon,
	BooksIcon,
	FileTextIcon,
	HouseIcon,
	PackageIcon,
	RankingIcon,
	TicketIcon,
	UserFocusIcon,
	UserIcon,
} from "@phosphor-icons/react";
import { Link, useLocation, useRouteContext } from "@tanstack/react-router";
import { Sidebar, SidebarContent, SidebarHeader, SidebarRail, useSidebar } from "@/components/ui/sidebar";
import { NavFooter } from "./nav-footer";
import { NavMain } from "./nav-main";

const NAV_GROUPS = ["Menu", "Lainnya"] as const;

const allAdminNavLinks = [
	{
		title: "Dashboard",
		url: "/admin/dashboard",
		icon: HouseIcon,
		group: "Menu",
	},
	{
		title: "Tryout",
		url: "/admin/tryouts",
		icon: FileTextIcon,
		group: "Menu",
	},
	{
		title: "Bank soal",
		url: "/admin/questions",
		icon: ArchiveIcon,
		group: "Menu",
	},
	{
		title: "Kelas",
		url: "/admin/classes",
		icon: BooksIcon,
		group: "Menu",
	},
	{
		title: "Passing grade",
		url: "/admin/passing-grades",
		icon: RankingIcon,
		group: "Menu",
	},
	{
		title: "Pengguna",
		url: "/admin/users",
		icon: UserIcon,
		group: "Menu",
		superadminOnly: true,
	},
	{
		title: "Produk",
		url: "/admin/products",
		icon: PackageIcon,
		group: "Menu",
		superadminOnly: true,
	},
	{
		title: "Kode referal",
		url: "/admin/referrals",
		icon: TicketIcon,
		group: "Menu",
		superadminOnly: true,
	},
	{
		title: "Dashboard siswa",
		url: "/dashboard",
		icon: UserFocusIcon,
		group: "Lainnya",
	},
].map((link) => ({ superadminOnly: false, ...link }));

export function getAdminNavGroups(isSuperadmin: boolean) {
	return NAV_GROUPS.flatMap((label) => {
		const items = allAdminNavLinks.filter((link) => link.group === label && (!link.superadminOnly || isSuperadmin));
		return items.length > 0 ? [{ label, items }] : [];
	});
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
	const location = useLocation();
	const { session } = useRouteContext({ from: "/admin" });
	const { setOpenMobile } = useSidebar();

	const isSuperadmin = session?.user?.role === ROLES.SUPER_ADMIN;
	const navGroups = getAdminNavGroups(isSuperadmin).map(({ label, items }) => ({
		label,
		items: items.map((link) => ({
			title: link.title,
			url: link.url,
			icon: link.icon,
			isActive: location.pathname.startsWith(link.url),
		})),
	}));

	return (
		<Sidebar collapsible="icon" {...props}>
			<SidebarHeader>
				<Link
					to="/admin/dashboard"
					onClick={() => setOpenMobile(false)}
					className="flex items-center gap-2.5 overflow-hidden"
				>
					<span className="text-foreground truncate px-2 py-1.5 text-sm font-semibold transition-opacity duration-200 ease-(--ease-drawer) group-data-[collapsible=icon]:opacity-0">
						Admin Bimbel Beta
					</span>
				</Link>
			</SidebarHeader>
			<SidebarContent>
				<NavMain groups={navGroups} />
			</SidebarContent>
			<NavFooter />
			<SidebarRail />
		</Sidebar>
	);
}
