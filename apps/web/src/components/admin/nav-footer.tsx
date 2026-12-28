import { SignOutIcon } from "@phosphor-icons/react";
import { useRouteContext } from "@tanstack/react-router";
import { SidebarFooter, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { useLogout } from "@/hooks/use-logout";

export function NavFooter() {
	const { session } = useRouteContext({ from: "/admin" });
	const { confirmLogout } = useLogout();

	const name = session?.user?.name || "Admin";
	const initial = Array.from(name.trim())[0]?.toUpperCase() ?? "A";

	return (
		<SidebarFooter>
			{/* eslint-disable-next-line design-tokens/on-scale -- centers the avatar in the collapsed rail */}
			<div className="flex min-w-0 items-center gap-2.5 px-0.75 py-1.5">
				<span
					aria-hidden
					className="text-foreground flex size-8 shrink-0 items-center justify-center rounded-full bg-yellow-200 text-sm font-semibold"
				>
					{initial}
				</span>
				<div className="grid min-w-0 leading-tight transition-opacity duration-200 ease-(--ease-drawer) group-data-[collapsible=icon]:opacity-0">
					<span className="text-foreground truncate text-sm font-medium">{name}</span>
					<span className="text-muted-foreground truncate text-xs">{session?.user?.email}</span>
				</div>
			</div>
			<SidebarMenu>
				<SidebarMenuItem>
					<SidebarMenuButton tooltip="Keluar" onClick={() => void confirmLogout()} variant="destructive">
						<SignOutIcon className="size-4" />
						<span>Keluar</span>
					</SidebarMenuButton>
				</SidebarMenuItem>
			</SidebarMenu>
		</SidebarFooter>
	);
}
