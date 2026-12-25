import type { auth } from "@bimbelbeta/auth";
import { inferAdditionalFields, usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { getApiUrl } from "@/lib/api-url";

export const authClient = createAuthClient({
	baseURL: getApiUrl(),
	fetchOptions: {
		credentials: "include",
		// Without this a lost connection throws, and callers that only read `error` would show nothing.
		customFetchImpl: (url, init) => fetch(url, init).catch(() => Response.error()),
	},
	plugins: [inferAdditionalFields<typeof auth>(), usernameClient()],
});

export type Session = typeof authClient.$Infer.Session;
