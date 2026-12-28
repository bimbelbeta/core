import { expect } from "@playwright/test";
import type { APIRequestContext, BrowserContext } from "@playwright/test";
import { E2E_ACCOUNTS, E2E_SERVER_URL, E2E_WEB_URL } from "./accounts";

export async function callApi(request: APIRequestContext, procedure: string, input: unknown) {
	const response = await request.post(`${E2E_SERVER_URL}/rpc/${procedure}`, {
		data: { json: input },
		headers: { Origin: E2E_WEB_URL },
	});
	const body = await response.text();
	expect(response.ok(), `${procedure} failed: ${body}`).toBe(true);
	return body;
}

export async function createRecord(request: APIRequestContext, procedure: string, input: unknown) {
	const id = Number(/"(?:id|contentId)":(\d+)/.exec(await callApi(request, procedure, input))?.[1]);
	expect(id, `${procedure} returned no id`).toBeGreaterThan(0);
	return id;
}

/** Signs the browser in as a brand new student, so a test can change the account without touching the seeded one. */
export async function signInAsNewStudent(context: BrowserContext) {
	await context.clearCookies();
	const response = await context.request.post(`${E2E_SERVER_URL}/api/auth/sign-up/email`, {
		data: {
			name: "Siswa Baru",
			email: `siswa-${crypto.randomUUID()}@bimbelbeta.local`,
			password: E2E_ACCOUNTS.student.password,
		},
		headers: { Origin: E2E_WEB_URL },
	});
	expect(response.ok(), `Failed to sign up a student: ${response.status()}`).toBe(true);
}
