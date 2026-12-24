import { Image } from "@unpic/react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage } from "@/lib/error-message";
import { cn } from "@/lib/utils";

// Flip to true once the Google OAuth redirect address is registered.
const GOOGLE_AUTH_ENABLED = false;

interface GoogleAuthOptionProps {
	label: string;
	dividerLabel: string;
	placement: "desktop" | "mobile";
	redirectTo?: string;
	onError: (message: string) => void;
}

export function GoogleAuthOption({ label, dividerLabel, placement, redirectTo, onError }: GoogleAuthOptionProps) {
	if (!GOOGLE_AUTH_ENABLED) return null;

	const divider = (
		<div className={cn("flex items-center gap-4", placement === "desktop" ? "pt-5" : "py-4")}>
			<Separator className="flex-1" />
			<span className="shrink-0 text-xs text-neutral-700">{dividerLabel}</span>
			<Separator className="flex-1" />
		</div>
	);

	return (
		<div className={placement === "desktop" ? "mt-6 hidden md:block" : "md:hidden"}>
			{placement === "mobile" && divider}
			<Button
				type="button"
				onClick={() => {
					void authClient.signIn.social(
						{
							provider: "google",
							callbackURL: `${window.location.origin}${redirectTo ?? "/dashboard"}`,
						},
						{
							onError: (ctx) => onError(getAuthErrorMessage(ctx.error)),
						},
					);
				}}
				variant={placement === "desktop" ? "outline" : "outline-subtle"}
				className="w-full"
			>
				<Image src="/google-icon.svg" alt="Google Logo" layout="fixed" width={20} height={20} className="h-5 w-5" />
				{label}
			</Button>
			{placement === "desktop" && divider}
		</div>
	);
}
