import { auth } from "@bimbelbeta/auth";
import { ROLES } from "@bimbelbeta/contract/common/roles";
import type { Context as HonoContext } from "hono";

export type Session = typeof auth.$Infer.Session;

export type CreateContextOptions = {
	context: HonoContext;
};

export async function createContext({ context }: CreateContextOptions) {
	const headers = context.req.raw.headers;
	const cached = await auth.api.getSession({ headers, returnHeaders: true });
	const role = cached.response?.user.role;
	const result =
		role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN
			? await auth.api.getSession({ headers, returnHeaders: true, query: { disableCookieCache: true } })
			: cached;
	for (const cookie of result.headers.getSetCookie()) context.header("set-cookie", cookie, { append: true });
	return { session: result.response };
}

export type Context = {
	session: Session | null;
};
