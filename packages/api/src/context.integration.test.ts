import { afterAll, describe, expect, test } from "bun:test";
import { db } from "@bimbelbeta/db";
import { session, user } from "@bimbelbeta/db/schema/auth";
import { eq } from "drizzle-orm";
import { Hono } from "hono";

process.env.RESEND_API_KEY ??= "re_test";
const { auth } = await import("@bimbelbeta/auth");
const { createContext } = await import("./context");

const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
const marker = crypto.randomUUID().slice(0, 8);
const emailDomain = `${marker}.context-test.example`;

const app = new Hono().get("/whoami", async (honoContext) => {
	const { session: current } = await createContext({
		headers: honoContext.req.raw.headers,
		setCookie: (cookie) => honoContext.header("set-cookie", cookie, { append: true }),
	});
	return honoContext.json({ role: current?.user.role ?? null });
});

function cookieNames(response: Response) {
	return response.headers.getSetCookie().map((cookie) => cookie.split("=")[0]);
}

function mergeCookies(cookieHeader: string, response: Response) {
	const jar = new Map(cookieHeader.split("; ").map((pair) => [pair.split("=")[0], pair]));
	for (const cookie of response.headers.getSetCookie()) {
		const pair = cookie.split(";")[0] ?? "";
		jar.set(pair.split("=")[0], pair);
	}
	return [...jar.values()].join("; ");
}

async function signUpAdmin(label: string) {
	const { headers, response } = await auth.api.signUpEmail({
		body: { email: `${label}@${emailDomain}`, password: "Password123!", name: `Admin ${label}` },
		returnHeaders: true,
	});
	await db.update(user).set({ role: "admin" }).where(eq(user.id, response.user.id));
	const tokenOnly = headers
		.getSetCookie()
		.map((cookie) => cookie.split(";")[0] ?? "")
		.filter((pair) => pair.includes("session_token"))
		.join("; ");
	return { userId: response.user.id, tokenOnly };
}

function whoami(cookieHeader: string) {
	return app.request("/whoami", { headers: { cookie: cookieHeader } });
}

describe.skipIf(!enabled)("createContext with the session cookie cache", () => {
	afterAll(async () => {
		await db.$client.query(`delete from app."user" where email like $1`, [`%@${emailDomain}`]);
	});

	test("a demoted admin loses the admin role on the next request despite a cached admin cookie", async () => {
		const { userId, tokenOnly } = await signUpAdmin("demoted");
		const warm = await whoami(tokenOnly);
		expect(await warm.json()).toEqual({ role: "admin" });
		const cached = mergeCookies(tokenOnly, warm);

		await db.update(user).set({ role: "user" }).where(eq(user.id, userId));

		const afterDemotion = await whoami(cached);
		expect(await afterDemotion.json()).toEqual({ role: "user" });
	});

	test("a revoked admin session is rejected on the next request despite a cached admin cookie", async () => {
		const { userId, tokenOnly } = await signUpAdmin("revoked");
		const warm = await whoami(tokenOnly);
		const cached = mergeCookies(tokenOnly, warm);

		await db.delete(session).where(eq(session.userId, userId));

		const afterRevocation = await whoami(cached);
		expect(await afterRevocation.json()).toEqual({ role: null });
	});

	test("an admin request that renews the session sends the renewed session token cookie", async () => {
		const { userId, tokenOnly } = await signUpAdmin("renewed");
		const dueForRenewal = new Date(Date.now() + 1000 * 60 * 60 * 24 * 12);
		await db.update(session).set({ expiresAt: dueForRenewal }).where(eq(session.userId, userId));

		const response = await whoami(tokenOnly);

		expect(await response.json()).toEqual({ role: "admin" });
		expect(cookieNames(response)).toContain("better-auth.session_token");
	});
});
