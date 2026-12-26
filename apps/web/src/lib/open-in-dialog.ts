import type { MouseEvent } from "react";

/** Lets a link open a dialog on a plain click, while a modified click still opens the page in a new tab. */
export function openInDialog(event: MouseEvent, open: () => void) {
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	event.preventDefault();
	open();
}
