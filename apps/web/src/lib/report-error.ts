import { ORPCError } from "@orpc/client";
import { getApiUrl } from "@/lib/api-url";

const MAX_REPORTS_PER_PAGE_LOAD = 10;

/** The oRPC client also builds an `ORPCError` when the proxy answers because the API is down. The API never saw those. */
const PROXY_STATUSES = new Set([502, 503, 504]);

const reported = new Set<string>();

/** Query strings can hold a password reset token, and inline scripts put the page address in their stack. */
function withoutQueryStrings(text: string) {
	return text.replaceAll(/(https?:\/\/[^\s?#)]*)[?#][^\s)]*?(?=:\d+:\d+|[\s)]|$)/g, "$1");
}

/**
 * The router rejects a bad address with an error that quotes the raw query values, either as a JSON list of issues or as
 * arktype's own text ("level must be …"). Matched by its text, because a server-rendered page only passes the message on.
 */
const REJECTED_SEARCH_PARAMS = /^\s*(\[\s*\{|(• )?\w+( \(.*\))? must be)/;

function toReport(error: unknown) {
	const { name, message, stack = "" } = error instanceof Error ? error : new Error(String(error));
	if (REJECTED_SEARCH_PARAMS.test(message)) {
		return { name, message: "Search params did not match the route", stack: "" };
	}
	return { name, message: withoutQueryStrings(message), stack: withoutQueryStrings(stack) };
}

/** Sends a browser error to the API, which shows it in Grafana. The API already records the errors it answers with. */
export function reportError(error: unknown) {
	if (typeof window === "undefined") return;
	if (error instanceof ORPCError && !PROXY_STATUSES.has(error.status)) return;

	const { name, message, stack } = toReport(error);
	const fingerprint = `${name}: ${message}`;
	if (reported.has(fingerprint) || reported.size >= MAX_REPORTS_PER_PAGE_LOAD) return;
	reported.add(fingerprint);

	void fetch(`${getApiUrl()}/client-errors`, {
		method: "POST",
		credentials: "include",
		keepalive: true,
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			name: name.slice(0, 100),
			message: message.slice(0, 1000),
			stack: stack.slice(0, 8000),
			page: window.location.pathname.slice(0, 500),
		}),
	})
		.then(({ ok }) => ok)
		.catch(() => false)
		.then((isRecorded) => {
			// The API may be what is down. Forgetting the error lets it be reported if it happens again after recovery.
			if (!isRecorded) reported.delete(fingerprint);
		});
}

export function reportUncaughtErrors() {
	window.addEventListener("error", ({ error }) => {
		// Browser extensions and other sites' scripts arrive without an error object.
		if (error) reportError(error);
	});
	window.addEventListener("unhandledrejection", ({ reason }) => reportError(reason));
}
