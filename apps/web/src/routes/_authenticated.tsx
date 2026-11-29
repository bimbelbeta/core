import { createFileRoute, Outlet, redirect, useLocation, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { HeaderDashboard } from "@/components/shared/header-dashboard";
import { Container } from "@/components/ui/container";
import { $getSession } from "@/lib/get-user";
import { createMeta } from "@/lib/seo-utils";

export const Route = createFileRoute("/_authenticated")({
	head: () => ({
		meta: createMeta({
			title: "Dashboard",
			description: "Dashboard persiapan SNBT/UTBK kamu.",
			noIndex: true,
		}),
	}),
	component: AuthedLayout,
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
	},
});

function AuthedLayout() {
	const location = useLocation();
	const routerState = useRouterState();
	const stablePathnameRef = useRef(location.pathname);

	// Only update pathname when route is fully loaded (not pending) to prevent layout shifting yg too soon
	const isPending = routerState.isLoading;

	useEffect(() => {
		if (!isPending) {
			stablePathnameRef.current = location.pathname;
		}
	}, [location.pathname, isPending]);

	const pathname = isPending ? stablePathnameRef.current : location.pathname;

	return (
		<main className="min-h-screen">
			<HeaderDashboard />

			{/^\/classes\/[^/]+\/[^/]+\/(video|notes|latihan-soal)/.test(pathname) ? (
				<Container variant="flush">
					<Outlet />
				</Container>
			) : (
				<Container variant="page">
					<Outlet />
				</Container>
			)}
		</main>
	);
}
