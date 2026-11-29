import { Link } from "@tanstack/react-router";
import {
	SidebarGroup,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from "@/components/ui/sidebar";
import { Typography } from "@/components/ui/typography";

type NavItem = {
	title: string;
	url: string;
	icon: React.ComponentType<{ weight?: "fill" | "regular"; className?: string }>;
	isActive?: boolean;
};

export function NavMain({ groups }: { groups: { label: string; items: NavItem[] }[] }) {
	const { setOpenMobile } = useSidebar();

	return (
		<>
			{groups.map((group) => (
				<SidebarGroup key={group.label}>
					{group.label && (
						<SidebarGroupLabel asChild>
							<Typography variant="caption" weight="medium">
								{group.label}
							</Typography>
						</SidebarGroupLabel>
					)}
					<SidebarMenu>
						{group.items.map((item) => (
							<SidebarMenuItem key={item.title}>
								<SidebarMenuButton asChild isActive={item.isActive} tooltip={item.title}>
									<Link to={item.url} onClick={() => setOpenMobile(false)}>
										<item.icon weight={item.isActive ? "fill" : "regular"} className="size-4" />
										<span>{item.title}</span>
									</Link>
								</SidebarMenuButton>
							</SidebarMenuItem>
						))}
					</SidebarMenu>
				</SidebarGroup>
			))}
		</>
	);
}
