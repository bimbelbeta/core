import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import type { FileRoutesByFullPath, FileRoutesByTo } from "@/routeTree.gen";

const twMerge = extendTailwindMerge({
	extend: {
		classGroups: {
			"font-size": [{ text: ["page-title", "section-title", "row-title", "meta", "metric"] }],
		},
	},
});

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export type Routes = keyof FileRoutesByTo;
export type RoutesByFullPath = keyof FileRoutesByFullPath;
