import { ROLES } from "@bimbelbeta/contract/common/constants";
import { ArrowUpRightIcon, ShieldStarIcon } from "@phosphor-icons/react";
import { Link, useRouteContext } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function AdminShortcut() {
	const { session } = useRouteContext({ from: "/_authenticated" });
	const role = session?.user.role;

	if (role !== ROLES.ADMIN && role !== ROLES.SUPER_ADMIN) return null;

	return (
		<Button
			variant="floating"
			size="fab"
			aria-label="Buka panel admin"
			className="bottom-safe-4 right-safe-4 hit-area-half fixed z-40"
			render={<Link to="/admin" />}
		>
			<ShieldStarIcon weight="duotone" className="text-primary size-4" />
			<span>Admin</span>
			<ArrowUpRightIcon
				weight="bold"
				className="text-muted-foreground/80 pointer-fine:group-hover/button:text-primary transition-press size-3.5 duration-150 ease-(--ease-out) motion-reduce:transition-none pointer-fine:group-hover/button:translate-x-0.5 pointer-fine:group-hover/button:-translate-y-0.5"
			/>
		</Button>
	);
}
