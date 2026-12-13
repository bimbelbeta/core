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

const NAV_GROUPS = ["Menu", "Other"] as const;

const allAdminNavLinks = [
	{
		title: "Dashboard",
		url: "/admin/dashboard",
		icon: HouseIcon,
		group: "Menu",
	},
	{
		title: "Tryouts",
		url: "/admin/tryouts",
		icon: FileTextIcon,
		group: "Menu",
	},
	{
		title: "Questions",
		url: "/admin/questions",
		icon: ArchiveIcon,
		group: "Menu",
	},
	{
		title: "Classes",
		url: "/admin/classes",
		icon: BooksIcon,
		group: "Menu",
	},
	{
		title: "Passing Grade",
		url: "/admin/passing-grades",
		icon: RankingIcon,
		group: "Menu",
	},
	{
		title: "Users",
		url: "/admin/users",
		icon: UserIcon,
		group: "Menu",
		superadminOnly: true,
	},
	{
		title: "Products",
		url: "/admin/products",
		icon: PackageIcon,
		group: "Menu",
		superadminOnly: true,
	},
	{
		title: "Referral Codes",
		url: "/admin/referrals",
		icon: TicketIcon,
		group: "Menu",
		superadminOnly: true,
	},
	{
		title: "User Dashboard",
		url: "/dashboard",
		icon: UserFocusIcon,
		group: "Other",
	},
].map((link) => ({ superadminOnly: false, ...link }));

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
	const location = useLocation();
	const { session } = useRouteContext({ from: "/admin" });
	const { setOpenMobile } = useSidebar();

	const navGroups = NAV_GROUPS.map((label) => ({
		label,
		items: allAdminNavLinks
			.filter((link) => link.group === label)
			.filter((link) => !link.superadminOnly || session?.user?.role === ROLES.SUPER_ADMIN)
			.map((link) => ({
				title: link.title,
				url: link.url,
				icon: link.icon,
				isActive: location.pathname.startsWith(link.url),
			})),
	})).filter((group) => group.items.length > 0);

	return (
		<Sidebar collapsible="icon" {...props}>
			<SidebarHeader>
				<Link
					to="/admin/dashboard"
					onClick={() => setOpenMobile(false)}
					className="flex items-center gap-2.5 overflow-hidden"
				>
					<span className="text-foreground truncate px-2 py-1.5 text-sm font-semibold group-data-[collapsible=icon]:hidden">
						BimbelBeta Admin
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
