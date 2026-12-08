import { ROLES } from "@bimbelbeta/contract/common/roles";
import { ArrowSquareInIcon } from "@phosphor-icons/react";
import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { AdminBreadcrumb } from "@/components/admin/admin-breadcrumb";
import { AppSidebar } from "@/components/admin/app-sidebar";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { $getSession } from "@/lib/get-user";
import { createMeta } from "@/lib/seo-utils";

export const Route = createFileRoute("/admin")({
	staticData: { breadcrumb: "Admin" },
	beforeLoad: async ({ context, preload }) => {
		if (preload) return;
		const { session } = await $getSession(context.queryClient);

		return { session };
	},
	loader: ({ location, context }) => {
		if (!context.session)
			throw redirect({
				to: "/login",
				search: {
					redirect: location.href,
				},
			});
		if (context.session.user.role !== ROLES.ADMIN && context.session.user.role !== ROLES.SUPER_ADMIN)
			throw redirect({
				to: "/dashboard",
				search: {
					redirect: location.href,
				},
			});
	},
	head: () => ({
		meta: createMeta({
			title: "Admin",
			description: "Panel admin untuk mengelola konten bimbelbeta.",
			noIndex: true,
		}),
	}),
	component: AdminLayout,
});

function AdminLayout() {
	return (
		<SidebarProvider>
			<AppSidebar />
			<SidebarInset className="h-svh">
				<header className="bg-card/85 sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b px-4 backdrop-blur-md sm:px-5">
					<SidebarTrigger title="Buka/tutup navigasi" />
					<AdminBreadcrumb />
					<Button variant="ghost-muted" size="xs" asChild className="ml-auto">
						<Link to="/dashboard" aria-label="Buka dashboard pengguna">
							<ArrowSquareInIcon className="size-4" />
							<span className="hidden sm:inline">Buka dashboard pengguna</span>
							<span className="sm:hidden">Situs</span>
						</Link>
					</Button>
				</header>
				<main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
					<Outlet />
				</main>
			</SidebarInset>
		</SidebarProvider>
	);
}
