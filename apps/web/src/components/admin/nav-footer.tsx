import { ROLES } from "@bimbelbeta/contract/common/roles";
import { DotsThreeIcon, SignOutIcon } from "@phosphor-icons/react";
import { useRouteContext } from "@tanstack/react-router";
import { useState } from "react";
import { LogoutDialog } from "@/components/shared/logout-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarFooter, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { getInitials } from "@/lib/formatter";

const ROLE_LABELS = {
	[ROLES.SUPER_ADMIN]: "Superadmin",
	[ROLES.ADMIN]: "Administrator",
	user: "Pengguna",
};

export function NavFooter() {
	const { session } = useRouteContext({ from: "/admin" });
	const [open, setOpen] = useState(false);

	const userInitials = (session?.user?.name && getInitials(session.user.name)) || "AD";

	const roleLabel = session?.user?.role
		? (ROLE_LABELS[session.user.role as keyof typeof ROLE_LABELS] ?? "Pengguna")
		: "Pengguna";

	return (
		<SidebarFooter>
			<SidebarMenu>
				<SidebarMenuItem>
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<SidebarMenuButton size="lg">
								<Avatar className="size-7 shrink-0">
									{session?.user?.image && <AvatarImage src={session.user.image} alt={session.user.name || "Admin"} />}
									<AvatarFallback>{userInitials}</AvatarFallback>
								</Avatar>
								<div className="grid min-w-0 flex-1 leading-tight group-data-[collapsible=icon]:hidden">
									<span className="text-meta text-foreground truncate font-medium">
										{session?.user?.name || "Admin User"}
									</span>
									<span className="text-muted-foreground text-meta">{roleLabel}</span>
								</div>
								<span className="flex size-7 shrink-0 items-center justify-center group-data-[collapsible=icon]:hidden">
									<DotsThreeIcon className="text-muted-foreground size-4.5" />
								</span>
							</SidebarMenuButton>
						</DropdownMenuTrigger>
						<DropdownMenuContent side="top" align="start" className="w-64">
							<DropdownMenuLabel>
								<p className="text-meta truncate font-medium" title={session?.user?.name || "Admin User"}>
									{session?.user?.name || "Admin User"}
								</p>
								<p className="text-muted-foreground text-meta mt-0.5 font-normal wrap-anywhere">
									{session?.user?.email || ""}
								</p>
								<p className="text-muted-foreground text-meta mt-1 font-normal">{roleLabel}</p>
							</DropdownMenuLabel>
							<DropdownMenuSeparator />
							<DropdownMenuItem variant="destructive" onSelect={() => setOpen(true)}>
								<SignOutIcon className="size-4" />
								Keluar
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</SidebarMenuItem>
			</SidebarMenu>
			<LogoutDialog open={open} onOpenChange={setOpen} />
		</SidebarFooter>
	);
}
