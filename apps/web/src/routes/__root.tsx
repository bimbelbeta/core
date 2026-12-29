import lexendFontUrl from "@fontsource-variable/lexend/files/lexend-latin-wght-normal.woff2?url";
import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { createRootRouteWithContext, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { DataModeToggle } from "@/components/shared/data-mode-toggle";
import { ConfirmHost } from "@/components/ui/alert-dialog";
import { Toaster } from "@/components/ui/toast";
import type { Session } from "@/lib/auth-client";
import type { orpc } from "@/lib/orpc";
import { createMeta } from "@/lib/seo-utils";
import appCss from "../index.css?url";

export interface RouterAppContext {
	orpc: typeof orpc;
	queryClient: QueryClient;
	session: Session | null;
}

export const Route = createRootRouteWithContext<RouterAppContext>()({
	head: () => ({
		meta: [
			{
				// eslint-disable-next-line unicorn/text-encoding-identifier-case -- HTML requires "utf-8" in <meta charset>
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content",
			},
			{
				name: "theme-color",
				content: "#f3f8fc",
			},
			{
				name: "color-scheme",
				content: "light",
			},
			{
				name: "msapplication-TileColor",
				content: "#ddecfa",
			},
			...createMeta(),
		],
		links: [
			{
				rel: "preload",
				as: "font",
				type: "font/woff2",
				href: lexendFontUrl,
				crossOrigin: "anonymous",
			},
			{
				rel: "stylesheet",
				href: appCss,
			},
			{
				rel: "icon",
				sizes: "48x48",
				href: "/favicon.ico",
			},
			{
				rel: "icon",
				type: "image/png",
				sizes: "96x96",
				href: "/favicon-96x96.png",
			},
			{
				rel: "icon",
				type: "image/svg+xml",
				href: "/favicon.svg",
			},
			{
				rel: "apple-touch-icon",
				sizes: "180x180",
				href: "/apple-touch-icon.png",
			},
			{
				rel: "manifest",
				href: "/site.webmanifest",
			},
		],
	}),

	component: RootDocument,
});

function RootDocument() {
	return (
		<html lang="id">
			<head>
				<HeadContent />
				<meta name="google-site-verification" content="ZkAuVBNm-RdzlikU-7NR9WHgzplwakbRHIhwqwySNXg" />
			</head>
			<body className="via-primary-100 to-primary-300/80 min-h-dvh bg-radial from-neutral-100 via-66% bg-fixed">
				<a
					href="#main-content"
					className="bg-primary text-primary-foreground focus-visible:ring-ring top-safe-3 sr-only fixed left-3 z-100 rounded-md px-3 py-2 text-sm font-medium shadow-md focus:not-sr-only focus:outline-none focus-visible:ring-2"
				>
					Lewati ke konten utama
				</a>
				<Outlet />
				<Toaster />
				<ConfirmHost />
				{import.meta.env.DEV && (
					<>
						<DataModeToggle />
						<TanStackRouterDevtools position="bottom-left" />
						<ReactQueryDevtools position="bottom" buttonPosition="bottom-left" />
					</>
				)}
				<Scripts />
			</body>
		</html>
	);
}
