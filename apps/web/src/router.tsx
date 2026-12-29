import "./lib/arktype-config";
import { QueryClientProvider } from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import ErrorComponent from "./components/shared/error";
import Loader from "./components/shared/loader";
import NotFound from "./components/shared/not-found";
import { rememberSearch } from "./lib/last-search";
import { orpc, queryClient } from "./lib/orpc";
import { reportUncaughtErrors } from "./lib/report-error";
import { initWebVitals } from "./lib/web-vitals";
import { routeTree } from "./routeTree.gen";

if (typeof window !== "undefined") {
	reportUncaughtErrors();
	initWebVitals();
}

export const getRouter = () => {
	const router = createTanStackRouter({
		routeTree,
		scrollRestoration: true,
		defaultPreload: "intent",
		defaultPreloadStaleTime: 0,
		context: { orpc, queryClient, session: null },
		defaultPendingMs: 150,
		defaultPendingMinMs: 300,
		defaultPendingComponent: () => <Loader />,
		defaultNotFoundComponent: () => <NotFound />,
		defaultErrorComponent: ({ error }) => <ErrorComponent error={error} />,
		Wrap: ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>,
	});
	if (typeof window !== "undefined") rememberSearch(router);
	return router;
};

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
	interface StaticDataRouteOption {
		breadcrumb?: string;
		breadcrumbParent?: { label: string; to: string };
		breadcrumbParents?: { label: string; to: string }[];
	}
}
