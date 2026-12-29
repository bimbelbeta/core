import { ROLES } from "@bimbelbeta/contract/common/enum-values";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { loadRouteSession, requireRouteSession } from "@/lib/route-guards";

export const Route = createFileRoute("/admin/_superadmin")({
	beforeLoad: loadRouteSession,
	loader: ({ location, context }) => {
		const session = requireRouteSession(context.session, location.href);
		if (session.user.role !== ROLES.SUPER_ADMIN) {
			throw redirect({
				to: "/admin/dashboard",
			});
		}
	},
	component: SuperadminLayout,
});

function SuperadminLayout() {
	return <Outlet />;
}
