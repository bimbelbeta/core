import { useCallback, useSyncExternalStore } from "react";

type BreakpointMode = "min" | "max";

export function useIsBreakpoint(mode: BreakpointMode = "max", breakpoint = 768) {
	const query = mode === "min" ? `(min-width: ${breakpoint}px)` : `(max-width: ${breakpoint - 1}px)`;

	const subscribe = useCallback(
		(onStoreChange: () => void) => {
			const mql = window.matchMedia(query);
			mql.addEventListener("change", onStoreChange);
			return () => mql.removeEventListener("change", onStoreChange);
		},
		[query],
	);

	const getSnapshot = useCallback(() => window.matchMedia(query).matches, [query]);
	const getServerSnapshot = useCallback(() => false, []);

	return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
