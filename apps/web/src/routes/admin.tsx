import { ROLES } from "@bimbelbeta/contract/common/enum-values";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AdminBreadcrumb } from "@/components/admin/admin-breadcrumb";
import { AdminCommandPalette } from "@/components/admin/admin-command-palette";
import { AdminSaveStatus } from "@/components/admin/admin-save-status";
import { AppSidebar } from "@/components/admin/app-sidebar";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { loadRouteSession, requireRouteSession } from "@/lib/route-guards";
import { createMeta } from "@/lib/seo-utils";

export const Route = createFileRoute("/admin")({
	staticData: { breadcrumb: "Admin" },
	beforeLoad: loadRouteSession,
	loader: ({ location, context }) => {
		const session = requireRouteSession(context.session, location.href);
		if (session.user.role !== ROLES.ADMIN && session.user.role !== ROLES.SUPER_ADMIN) {
			throw redirect({
				to: "/dashboard",
				search: {
					redirect: location.href,
				},
			});
		}
	},
	head: () => ({
		meta: createMeta({
			title: "Admin",
			description: "Panel admin untuk mengelola konten Bimbel Beta.",
			noIndex: true,
		}),
	}),
	component: AdminLayout,
});

function AdminLayout() {
	return (
		<SidebarProvider>
			<AppSidebar />
			<SidebarInset className="h-dvh">
				<header className="bg-sidebar pt-safe sticky top-0 z-20 flex min-h-14 shrink-0 items-center gap-3 border-b px-4 sm:px-5">
					<SidebarTrigger title="Buka/tutup navigasi" />
					<Separator orientation="vertical" className="h-full" />
					<AdminBreadcrumb />
					<AdminSaveStatus />
					<AdminCommandPalette />
				</header>
				<main
					id="main-content"
					className="bg-primary-100/40 relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain"
				>
					<Outlet />
				</main>
			</SidebarInset>
		</SidebarProvider>
	);
}
