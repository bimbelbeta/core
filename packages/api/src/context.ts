import { auth } from "@bimbelbeta/auth";
import type { Context as HonoContext } from "hono";

export type Session = typeof auth.$Infer.Session;

export type CreateContextOptions = {
	context: HonoContext;
};

export async function createContext({ context }: CreateContextOptions) {
	return {
		session: await auth.api.getSession({
			headers: context.req.raw.headers,
		}),
	};
}

export type Context = {
	session: Session | null;
};
