import type { AnyRouter } from "@tanstack/react-router";

const lastSearchByPath = new Map<string, Record<string, unknown>>();

/** Remembers each page's search, filter and page number while the app is open, so a back link can return to them. */
export function rememberSearch(router: AnyRouter) {
	router.subscribe("onBeforeNavigate", ({ fromLocation }) => {
		if (fromLocation) lastSearchByPath.set(fromLocation.pathname, fromLocation.search);
	});
}

export function getLastSearch(path: string) {
	return lastSearchByPath.get(path);
}
