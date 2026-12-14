import { auth } from "@bimbelbeta/auth";
import type { Context as HonoContext } from "hono";

export type Session = typeof auth.$Infer.Session;

export type CreateContextOptions = {
	context: HonoContext;
};

export async function createContext({ context }: CreateContextOptions) {
	const { headers, response } = await auth.api.getSession({
		headers: context.req.raw.headers,
		returnHeaders: true,
	});
	for (const cookie of headers.getSetCookie()) context.header("set-cookie", cookie, { append: true });
	return { session: response };
}

export type Context = {
	session: Session | null;
};
