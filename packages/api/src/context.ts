import { auth } from "@bimbelbeta/auth";
import { ROLES } from "@bimbelbeta/contract/common/roles";

export type Session = typeof auth.$Infer.Session;

export type CreateContextOptions = {
	headers: Headers;
	setCookie: (cookie: string) => void;
};

function mergeSetCookies(cachedCookies: string[], freshCookies: string[]) {
	const merged = new Map<string, string>();
	for (const cookie of [...cachedCookies, ...freshCookies]) {
		const equalsIndex = cookie.indexOf("=");
		const key = equalsIndex === -1 ? cookie : cookie.slice(0, equalsIndex).trim();
		merged.set(key, cookie);
	}
	return merged.values();
}

export async function createContext({ headers, setCookie }: CreateContextOptions) {
	const cached = await auth.api.getSession({ headers, returnHeaders: true });
	const role = cached.response?.user.role;
	const fresh =
		role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN
			? await auth.api.getSession({ headers, returnHeaders: true, query: { disableCookieCache: true } })
			: undefined;
	const cookies = fresh
		? mergeSetCookies(cached.headers.getSetCookie(), fresh.headers.getSetCookie())
		: cached.headers.getSetCookie();
	for (const cookie of cookies) setCookie(cookie);
	return { session: (fresh ?? cached).response };
}

export type Context = {
	session: Session | null;
};
