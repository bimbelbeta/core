import { createFileRoute, Outlet, redirect, useLocation, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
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
	const isPending = routerState.isLoading;
	const [stablePathname, setStablePathname] = useState(location.pathname);

	if (!isPending && stablePathname !== location.pathname) {
		setStablePathname(location.pathname);
	}

	const pathname = isPending ? stablePathname : location.pathname;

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
