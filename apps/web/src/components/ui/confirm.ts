import { createConfirm } from "@ui-sdk/react/alert-dialog";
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

const confirm = createConfirm<ConfirmDialogOptions>();

export { confirm };
export type { ConfirmDialogOptions };
