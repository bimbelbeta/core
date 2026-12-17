import { auth } from "@bimbelbeta/auth";
import { ROLES } from "@bimbelbeta/contract/common/roles";

export type Session = typeof auth.$Infer.Session;

export type CreateContextOptions = {
	headers: Headers;
	setCookie: (cookie: string) => void;
};

export async function createContext({ headers, setCookie }: CreateContextOptions) {
	const cached = await auth.api.getSession({ headers, returnHeaders: true });
	const role = cached.response?.user.role;
	const fresh =
		role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN
			? await auth.api.getSession({ headers, returnHeaders: true, query: { disableCookieCache: true } })
			: undefined;
	const cookies = [...cached.headers.getSetCookie(), ...(fresh?.headers.getSetCookie() ?? [])];
	for (const cookie of cookies) setCookie(cookie);
	return { session: (fresh ?? cached).response };
}

export type Context = {
	session: Session | null;
};
