import type { ComponentProps, ReactNode } from "react";
import type { Button } from "@/components/ui/button";

interface ConfirmDialogOptions {
	title: string;
	description?: ReactNode;
	confirmLabel?: string;
	cancelLabel?: string;
	variant?: ComponentProps<typeof Button>["variant"];
	size?: ComponentProps<typeof Button>["size"];
	icon?: ReactNode;
	action?: () => Promise<void> | void;
}

let confirmHostRequested = false;
let confirmHostReady = false;
const confirmHostListeners = new Set<() => void>();
const confirmHostReadyResolvers = new Set<() => void>();

function subscribeConfirmHost(listener: () => void) {
	confirmHostListeners.add(listener);
	return () => {
		confirmHostListeners.delete(listener);
	};
}

function isConfirmHostRequested() {
	return confirmHostRequested;
}

function markConfirmHostReady() {
	confirmHostReady = true;
	for (const resolve of confirmHostReadyResolvers) {
		resolve();
	}
	confirmHostReadyResolvers.clear();
}

function markConfirmHostUnmounted() {
	confirmHostReady = false;
}

function ensureConfirmHost() {
	if (!confirmHostRequested) {
		confirmHostRequested = true;
		for (const listener of confirmHostListeners) {
			listener();
		}
	}
	if (confirmHostReady) {
		return Promise.resolve();
	}
	return new Promise<void>((resolve) => {
		confirmHostReadyResolvers.add(resolve);
	});
}

async function confirm(options: ConfirmDialogOptions) {
	if (typeof window === "undefined") return false;
	const [{ confirmController }] = await Promise.all([import("./confirm-controller"), ensureConfirmHost()]);
	return confirmController(options);
}

export { confirm, isConfirmHostRequested, markConfirmHostReady, markConfirmHostUnmounted, subscribeConfirmHost };
export type { ConfirmDialogOptions };
