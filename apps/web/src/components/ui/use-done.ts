import { announce } from "@ui-sdk/core";
import { useEffect, useRef, useState } from "react";

const READ_MS = 700;
const VISIBLE_MS = 1500;

/**
 * Confirms a finished action on the control that started it, for `Button`'s `isDone`.
 *
 * `showDone` reads `message` to screen readers and resolves once the check has been on screen long enough to notice, so
 * a dialog can await it before closing.
 */
export function useDone() {
	const [isDone, setIsDone] = useState(false);
	const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

	useEffect(() => () => clearTimeout(timeoutRef.current), []);

	const showDone = (message: string) => {
		announce(message);
		setIsDone(true);
		clearTimeout(timeoutRef.current);
		timeoutRef.current = setTimeout(() => setIsDone(false), VISIBLE_MS);
		return new Promise<void>((resolve) => {
			setTimeout(resolve, READ_MS);
		});
	};

	return [isDone, showDone] as const;
}
