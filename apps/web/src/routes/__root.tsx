import lexendFontUrl from "@fontsource-variable/lexend/files/lexend-latin-wght-normal.woff2?url";
import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { createRootRouteWithContext, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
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
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content",
			},
			{
				name: "theme-color",
				media: "(prefers-color-scheme: light)",
				content: "#f3f8fc",
			},
			{
				name: "theme-color",
				media: "(prefers-color-scheme: dark)",
				content: "#0a0a0a",
			},
			{
				name: "color-scheme",
				content: "light",
			},
			{
				name: "msapplication-TileColor",
				content: "#fdc10e",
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
				<Outlet />
				<Toaster />
				{import.meta.env.DEV && (
					<>
						<TanStackRouterDevtools position="bottom-right" />
						<ReactQueryDevtools position="bottom" buttonPosition="bottom-right" />
					</>
				)}
				<Scripts />
			</body>
		</html>
	);
}
