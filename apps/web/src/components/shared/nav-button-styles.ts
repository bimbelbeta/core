import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

const NAV_BUTTON_APPEARANCE = {
	solid: "border-secondary-700 bg-secondary-700 hover:bg-secondary-800 text-white",
	outline: "border-secondary-700 text-secondary-700 hover:bg-secondary-100 bg-white",
};

export function navButtonClassName(appearance: keyof typeof NAV_BUTTON_APPEARANCE) {
	return cn(
		buttonVariants({ size: "default" }),
		"gap-2 rounded-lg border text-xs font-normal shadow-xs",
		NAV_BUTTON_APPEARANCE[appearance],
	);
}
