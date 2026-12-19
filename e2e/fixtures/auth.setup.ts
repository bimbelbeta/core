import { expect, test as setup } from "@playwright/test";
import type { APIRequestContext } from "@playwright/test";
import { E2E_ACCOUNTS, E2E_SERVER_URL, E2E_WEB_URL, STORAGE_STATE_PATHS } from "./accounts";

async function authenticateAndSaveState(
	request: APIRequestContext,
	credentials: { email: string; password: string },
	storageStatePath: string,
) {
	const response = await request.post(`${E2E_SERVER_URL}/api/auth/sign-in/email`, {
		data: {
			email: credentials.email,
			password: credentials.password,
			rememberMe: true,
		},
		headers: {
			Origin: E2E_WEB_URL,
		},
	});

	expect(response.ok(), `Failed to sign in ${credentials.email}: ${response.status()}`).toBe(true);
	await request.storageState({ path: storageStatePath });
}

setup("authenticate student", async ({ request }) => {
	await authenticateAndSaveState(request, E2E_ACCOUNTS.student, STORAGE_STATE_PATHS.student);
});

setup("authenticate superadmin", async ({ request }) => {
	await authenticateAndSaveState(request, E2E_ACCOUNTS.superadmin, STORAGE_STATE_PATHS.superadmin);
});
