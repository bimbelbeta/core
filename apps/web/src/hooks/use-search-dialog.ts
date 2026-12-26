import { useRouter } from "@tanstack/react-router";
import { useRef, useState } from "react";

/**
 * For a dialog whose open item lives in the URL. `shownValue` keeps the last item so it stays on screen during the
 * close animation. Closing goes back in history, or calls `clear` when the page was opened with the dialog showing.
 */
export function useSearchDialog<T>(openValue: T | undefined, clear: (ignoreBlocker: boolean) => Promise<void>) {
	const router = useRouter();
	const isOpenedByLink = useRef(openValue !== undefined);
	const [shownValue, setShownValue] = useState(openValue);
	if (openValue !== undefined && openValue !== shownValue) setShownValue(openValue);

	const close = (ignoreBlocker = false) => {
		if (!isOpenedByLink.current) {
			router.history.back({ ignoreBlocker });
			return;
		}
		void clear(ignoreBlocker).then(() => {
			isOpenedByLink.current = false;
		});
	};

	return { shownValue, close };
}
