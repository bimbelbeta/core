import { WarningCircleIcon } from "@phosphor-icons/react";
import { getErrorMessage } from "@/lib/error-message";
import { cn } from "@/lib/utils";

/**
 * Why an action failed, shown beside the control that started it. Renders nothing without an error.
 *
 * Pass a string to show it as is; anything else goes through `getErrorMessage`. In a dialog, put it in the footer.
 */
function ActionError({ error, className }: { error: unknown; className?: string }) {
	if (!error) return null;
	return (
		<p
			role="alert"
			data-slot="action-error"
			className={cn("text-destructive enter-fade flex min-w-0 items-start gap-1.5 text-xs leading-snug", className)}
		>
			<WarningCircleIcon weight="bold" className="mt-px size-3.5 shrink-0" />
			{typeof error === "string" ? error : getErrorMessage(error)}
		</p>
	);
}

export { ActionError };
