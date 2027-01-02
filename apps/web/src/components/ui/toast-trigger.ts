import type { ToastOptions } from "@ui-sdk/react/toast";
import { createLazyOverlayHost } from "./lazy-overlay-host";

const toastOverlayHost = createLazyOverlayHost();

async function showErrorToast(message: string, options?: ToastOptions<string>) {
	if (typeof window === "undefined") return;
	const [{ toast }] = await Promise.all([import("@/components/ui/toast"), toastOverlayHost.ensureMounted()]);
	return toast.error(message, options);
}

export { showErrorToast, toastOverlayHost };
