import { ROLES } from "@bimbelbeta/contract/common/roles";
import { GaugeIcon } from "@phosphor-icons/react";
import { Link, useRouteContext } from "@tanstack/react-router";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

export function AdminShortcut() {
	const { session } = useRouteContext({ from: "/_authenticated" });
	const role = session?.user.role;

	if (role !== ROLES.ADMIN && role !== ROLES.SUPER_ADMIN) return null;

	return (
		<Link
			to="/admin"
			className={cn(
				buttonVariants({ variant: "brand", size: "lg" }),
				"bottom-safe-4 fixed right-4 z-40 rounded-full pr-5 pl-4 shadow-lg",
			)}
		>
			<GaugeIcon weight="bold" className="size-5" />
			Admin
		</Link>
	);
}
