import { auth } from "@bimbelbeta/auth";
import { SpanStatusCode, trace } from "@opentelemetry/api";
import { MemoryRatelimiter } from "@orpc/experimental-ratelimit/memory";
import { type } from "arktype";
import { log } from "./logger";

const MAX_BODY_BYTES = 16 * 1024;

const ClientError = type({
	name: "string <= 100",
	message: "string <= 1000",
	stack: "string <= 8000",
	page: "string <= 500",
});

// Anyone can post here, so one shared limit keeps a flood from filling Loki and Tempo.
const ratelimiter = new MemoryRatelimiter({ maxRequests: 120, window: 60 * 1000 });

/** Records an error from a visitor's browser on the request's span and in the log, where Grafana shows it. */
export async function receiveClientError(request: Request) {
	const { success } = await ratelimiter.limit("client-errors");
	if (!success) return new Response(null, { status: 429 });

	// Checked before reading, so an oversized body is never held in memory.
	const bodyBytes = Number(request.headers.get("content-length") ?? Infinity);
	if (bodyBytes > MAX_BODY_BYTES) return new Response(null, { status: 413 });
	const report = parseReport(await request.text().catch(() => ""));
	if (!report) return new Response(null, { status: 400 });

	const { name, message, stack, page } = report;
	// This response sets no cookies, so it must not refresh the session. A failed lookup still leaves an error worth recording.
	const session = await auth.api
		.getSession({ headers: request.headers, query: { disableRefresh: true } })
		.catch(() => null);
	const user = session?.user;

	const span = trace.getActiveSpan();
	span?.setAttribute("page.path", page);
	if (user) span?.setAttributes({ "user.id": user.id, "user.email": user.email, "user.role": user.role });
	span?.recordException({ name, message, stack });
	span?.setStatus({ code: SpanStatusCode.ERROR, message });

	log("error", "browser", { page, errors: [`${name}: ${message}`], frames: stack.split("\n") });
	return new Response(null, { status: 204 });
}

function parseReport(body: string) {
	try {
		const report = ClientError(JSON.parse(body));
		return report instanceof type.errors ? undefined : report;
	} catch {
		return undefined;
	}
}
