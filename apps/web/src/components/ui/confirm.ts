import type { ComponentProps, ReactNode } from "react";
import type { Button } from "@/components/ui/button";
import { createLazyOverlayHost } from "./lazy-overlay-host";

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

const confirmOverlayHost = createLazyOverlayHost();

async function confirm(options: ConfirmDialogOptions) {
	if (typeof window === "undefined") return false;
	const [{ confirmController }] = await Promise.all([
		import("./confirm-controller"),
		confirmOverlayHost.ensureMounted(),
	]);
	return confirmController(options);
}

export { confirm, confirmOverlayHost };
export type { ConfirmDialogOptions };
