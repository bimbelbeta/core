import { auth } from "@bimbelbeta/auth";
import { ROLES } from "@bimbelbeta/contract/common/roles";

export type Session = typeof auth.$Infer.Session;

export type CreateContextOptions = {
	headers: Headers;
	setCookie: (cookie: string) => void;
	remoteIp?: string;
};

function getClientIp(headers: Headers, remoteIp?: string): string {
	const cloudflareIp = headers.get("cf-connecting-ip")?.trim();
	if (cloudflareIp) return cloudflareIp;
	const realIp = headers.get("x-real-ip")?.trim();
	if (realIp) return realIp;
	const forwardedFor = headers.get("x-forwarded-for");
	if (forwardedFor) {
		const first = forwardedFor.split(",")[0]?.trim();
		if (first) return first;
	}
	return remoteIp ?? "unknown";
}

export async function createContext({ headers, setCookie, remoteIp }: CreateContextOptions) {
	const cached = await auth.api.getSession({ headers, returnHeaders: true });
	const role = cached.response?.user.role;
	const fresh =
		role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN
			? await auth.api.getSession({ headers, returnHeaders: true, query: { disableCookieCache: true } })
			: undefined;
	const cookies = [...cached.headers.getSetCookie(), ...(fresh?.headers.getSetCookie() ?? [])];
	for (const cookie of cookies) setCookie(cookie);
	return {
		session: (fresh ?? cached).response,
		clientIp: getClientIp(headers, remoteIp),
	};
}

export type Context = {
	session: Session | null;
	clientIp?: string;
};
