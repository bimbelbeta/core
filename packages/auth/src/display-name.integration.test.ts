import { afterAll, describe, expect, test } from "bun:test";
import { db } from "@bimbelbeta/db";

process.env.RESEND_API_KEY ??= "re_test";
const { auth } = await import("./index");

const enabled = !!process.env.TEST_DATABASE_URL && process.env.DATABASE_URL === process.env.TEST_DATABASE_URL;
const marker = crypto.randomUUID().slice(0, 8);
const password = "Password123!";
const email = (label: string) => `${label}-${marker}@display-name-test.example`;
const markup = '<a href="https://evil.example">Klik di sini</a>';

async function signUp(label: string, name: string, image?: string) {
	const { headers, response } = await auth.api.signUpEmail({
		body: { email: email(label), password, name, image },
		returnHeaders: true,
	});
	const cookie = headers
		.getSetCookie()
		.map((value) => value.split(";")[0])
		.join("; ");
	return { user: response.user, headers: new Headers({ cookie }) };
}

describe.skipIf(!enabled)("display name", () => {
	afterAll(async () => {
		await db.$client.query(`delete from app."user" where email like $1`, [`%-${marker}@display-name-test.example`]);
	});

	test("sign-up rejects markup in the name", async () => {
		await expect(signUp("markup", markup)).rejects.toThrow("tidak boleh mengandung < atau >");
	});

	test("sign-up rejects a name longer than 100 characters", async () => {
		await expect(signUp("long", "a".repeat(101))).rejects.toThrow("Nama maksimal 100 karakter");
	});

	test("sign-up rejects control characters in the name", async () => {
		await expect(signUp("control", "Bad\u0007Name")).rejects.toThrow("tidak boleh mengandung < atau >");
	});

	test("sign-up keeps ordinary punctuation in a name", async () => {
		const { user } = await signUp("siti", "Siti Nur'aini, S.Pd.");

		expect(user.name).toBe("Siti Nur'aini, S.Pd.");
	});

	test("a member cannot rename themselves to markup", async () => {
		const { user, headers } = await signUp("rename", "Rina");

		await expect(auth.api.updateUser({ body: { name: markup }, headers })).rejects.toThrow(
			"tidak boleh mengandung < atau >",
		);
		await auth.api.updateUser({ body: { name: "Rina Wati" }, headers });
		const [row] = (await db.$client.query(`select name from app."user" where id = $1`, [user.id])).rows;
		expect(row?.name).toBe("Rina Wati");
	});

	test("sign-up and rename reject an image URL longer than 2048 characters", async () => {
		const longImage = `https://example.com/${"a".repeat(2048)}`;
		await expect(signUp("long-image", "Rina", longImage)).rejects.toThrow("Tautan foto profil maksimal 2048 karakter.");

		const { headers } = await signUp("image", "Rina", "https://example.com/rina.png");
		await expect(auth.api.updateUser({ body: { image: longImage }, headers })).rejects.toThrow(
			"Tautan foto profil maksimal 2048 karakter.",
		);
	});
});
