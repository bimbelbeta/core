import type { ToastOptions } from "@ui-sdk/react/toast";

let toasterRequested = false;
let toasterReady = false;
const toasterListeners = new Set<() => void>();
const toasterReadyResolvers = new Set<() => void>();

function subscribeToaster(listener: () => void) {
	toasterListeners.add(listener);
	return () => {
		toasterListeners.delete(listener);
	};
}

function isToasterRequested() {
	return toasterRequested;
}

function markToasterReady() {
	toasterReady = true;
	for (const resolve of toasterReadyResolvers) {
		resolve();
	}
	toasterReadyResolvers.clear();
}

function markToasterUnmounted() {
	toasterReady = false;
}

function ensureToaster() {
	if (!toasterRequested) {
		toasterRequested = true;
		for (const listener of toasterListeners) {
			listener();
		}
	}
	if (toasterReady) {
		return Promise.resolve();
	}
	return new Promise<void>((resolve) => {
		toasterReadyResolvers.add(resolve);
	});
}

async function showErrorToast(message: string, options?: ToastOptions<string>) {
	if (typeof window === "undefined") return;
	const [{ toast }] = await Promise.all([import("@/components/ui/toast"), ensureToaster()]);
	return toast.error(message, options);
}

export { isToasterRequested, markToasterReady, markToasterUnmounted, showErrorToast, subscribeToaster };
