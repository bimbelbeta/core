import { ROLES } from "@bimbelbeta/contract/common/roles";
import { GaugeIcon } from "@phosphor-icons/react";
import { Link, useRouteContext } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function AdminShortcut() {
	const { session } = useRouteContext({ from: "/_authenticated" });
	const role = session?.user.role;

	if (role !== ROLES.ADMIN && role !== ROLES.SUPER_ADMIN) return null;

	return (
		<Button size="fab" className="bottom-safe-4 fixed right-4 z-40" render={<Link to="/admin" />}>
			<GaugeIcon weight="bold" className="size-5" />
			Admin
		</Button>
	);
}
