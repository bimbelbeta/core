import { afterAll, describe, expect, test } from "bun:test";
import { db } from "@bimbelbeta/db";

process.env.RESEND_API_KEY ??= "re_test";
const { auth } = await import("./index");

const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
const marker = crypto.randomUUID().slice(0, 8);
const password = "Password123!";
const email = (label: string) => `${label}-${marker}@username-test.example`;
const name = (label: string) => `${label} ${marker}`;

function signUp(label: string, displayName: string, extra: { username?: string } = {}) {
	return auth.api.signUpEmail({ body: { email: email(label), password, name: displayName, ...extra } });
}

function signInWithUsername(username: string) {
	return auth.api.signInUsername({ body: { username, password } });
}

describe.skipIf(!enabled)("username login", () => {
	afterAll(async () => {
		await db.$client.query(`delete from app."user" where email like $1`, [`%-${marker}@username-test.example`]);
	});

	test("a member signs in with their mixed-case name as username", async () => {
		const { user } = await signUp("andi", name("Andi"));

		expect(user.username).toBe(name("andi"));
		const signedIn = await signInWithUsername(name("Andi"));
		expect(signedIn?.user.id).toBe(user.id);
	});

	test("two members can share a display name; the second signs in by email", async () => {
		const first = await signUp("budi-1", name("Budi Santoso"));
		const second = await signUp("budi-2", name("budi santoso"));

		expect(second.user.name).toBe(name("budi santoso"));
		expect(second.user.username).toBeNull();
		const secondByEmail = await auth.api.signInEmail({ body: { email: email("budi-2"), password } });
		expect(secondByEmail.user.id).toBe(second.user.id);
		const signedIn = await signInWithUsername(name("Budi Santoso"));
		expect(signedIn?.user.id).toBe(first.user.id);
	});

	test("a name that is not a valid username still registers, without a username", async () => {
		const { user } = await signUp("siti", name("Siti Nur'aini"));

		expect(user.name).toBe(name("Siti Nur'aini"));
		expect(user.username).toBeNull();
	});

	test("an explicit username is kept", async () => {
		const { user } = await signUp("rina", name("Rina"), { username: `rina${marker}` });

		expect(user.username).toBe(`rina${marker}`);
	});
});
