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
	const fresh =
		role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN
			? await auth.api.getSession({ headers, returnHeaders: true, query: { disableCookieCache: true } })
			: undefined;
	const cookies = [...cached.headers.getSetCookie(), ...(fresh?.headers.getSetCookie() ?? [])];
	for (const cookie of cookies) context.header("set-cookie", cookie, { append: true });
	return { session: (fresh ?? cached).response };
}

export type Context = {
	session: Session | null;
};
