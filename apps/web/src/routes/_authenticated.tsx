import { createFileRoute, Outlet, useLocation, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { AdminShortcut } from "@/components/shared/admin-shortcut";
import { HeaderDashboard } from "@/components/shared/header-dashboard";
import { Container } from "@/components/ui/container";
import { loadRouteSession, requireRouteSession } from "@/lib/route-guards";
import { createMeta } from "@/lib/seo-utils";

export const Route = createFileRoute("/_authenticated")({
	beforeLoad: loadRouteSession,
	loader: ({ location, context }) => {
		requireRouteSession(context.session, location.href);
	},
	head: () => ({
		meta: createMeta({
			title: "Dashboard",
			description: "Dashboard persiapan SNBT/UTBK kamu.",
			noIndex: true,
		}),
	}),
	component: AuthedLayout,
});

function AuthedLayout() {
	const location = useLocation();
	const routerState = useRouterState();
	const isPending = routerState.isLoading;
	const [stablePathname, setStablePathname] = useState(location.pathname);

	if (!isPending && stablePathname !== location.pathname) {
		setStablePathname(location.pathname);
	}

	const pathname = isPending ? stablePathname : location.pathname;

	return (
		<main className="min-h-dvh">
			<HeaderDashboard />
			<AdminShortcut />

			{/^\/classes\/[^/]+\/[^/]+\/(video|notes|latihan-soal)/.test(pathname) ? (
				<Outlet />
			) : (
				<Container variant="page">
					<Outlet />
				</Container>
			)}
		</main>
	);
}
