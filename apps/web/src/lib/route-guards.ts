import { redirect } from "@tanstack/react-router";
import type { RouterAppContext } from "@/routes/__root";
import type { Session } from "./auth-client";
import { $getSession } from "./get-user";

export async function loadRouteSession({
	context,
	preload,
}: {
	context: Pick<RouterAppContext, "queryClient">;
	preload: boolean;
}) {
	if (preload) return;
	const { session } = await $getSession(context.queryClient);
	return { session };
}

export function requireRouteSession(session: Session | null | undefined, redirectHref: string): Session {
	if (!session) {
		throw redirect({
			to: "/login",
			search: { redirect: redirectHref },
		});
	}
	return session;
}
