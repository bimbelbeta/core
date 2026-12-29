import { auth } from "@bimbelbeta/auth";
import { SpanStatusCode, trace } from "@opentelemetry/api";
import { MemoryRatelimiter } from "@orpc/experimental-ratelimit/memory";
import { type } from "arktype";
import { log } from "./logger";

const MAX_BODY_BYTES = 16 * 1024;
const IP_ADDRESS_PATTERN = /^[0-9a-fA-F:.]{3,64}$/;

const ClientError = type({
	name: "string <= 100",
	message: "string <= 1000",
	stack: "string <= 8000",
	page: "string <= 500",
	"source?": /^[a-z][a-z0-9_-]{0,31}$/,
	"apiTraceId?": /^[0-9a-f]{32}$/i,
	"rpcMethod?": /^[a-zA-Z0-9_.-]{1,120}$/,
	"httpStatus?": "100 <= number.integer <= 599",
});

// Per-IP limits stop one looping tab from starving other visitors; the global cap protects Loki and Tempo overall.
const perIpRatelimiter = new MemoryRatelimiter({ maxRequests: 30, window: 60 * 1000 });
const globalRatelimiter = new MemoryRatelimiter({ maxRequests: 600, window: 60 * 1000 });

/** Records an error from a visitor's browser on the request's span and in the log, where Grafana shows it. */
export async function receiveClientError(request: Request) {
	const ipLimit = await perIpRatelimiter.limit(getClientIp(request));
	if (!ipLimit.success) return new Response(null, { status: 429 });
	const globalLimit = await globalRatelimiter.limit("client-errors");
	if (!globalLimit.success) return new Response(null, { status: 429 });

	// Checked before reading, so an oversized body is never held in memory.
	const contentLength = request.headers.get("content-length")?.trim();
	const bodyBytes = contentLength ? Number(contentLength) : Number.NaN;
	if (!Number.isFinite(bodyBytes) || bodyBytes < 0 || bodyBytes > MAX_BODY_BYTES) {
		return new Response(null, { status: 413 });
	}
	const rawBody = await request.text().catch(() => "");
	if (Buffer.byteLength(rawBody) > MAX_BODY_BYTES) return new Response(null, { status: 413 });
	const report = parseReport(rawBody);
	if (!report) return new Response(null, { status: 400 });

	const { name, message, stack, page, source, apiTraceId, rpcMethod, httpStatus } = report;
	const normalizedTraceId = apiTraceId?.toLowerCase();
	// This response sets no cookies, so it must not refresh the session. A failed lookup still leaves an error worth recording.
	const session = await auth.api
		.getSession({ headers: request.headers, query: { disableRefresh: true } })
		.catch(() => null);
	const user = session?.user;

	const span = trace.getActiveSpan();
	span?.setAttribute("page.path", page);
	if (source) span?.setAttribute("error.source", source);
	if (normalizedTraceId) span?.setAttribute("api.trace_id", normalizedTraceId);
	if (rpcMethod) span?.setAttribute("rpc.method", rpcMethod);
	// Avoid clobbering `http.response.status_code`, which index.ts sets to this endpoint's 204 response status.
	if (httpStatus !== undefined) span?.setAttribute("api.http.status_code", httpStatus);
	if (user) span?.setAttributes({ "user.id": user.id, "user.email": user.email, "user.role": user.role });
	span?.recordException({ name, message, stack });
	span?.setStatus({ code: SpanStatusCode.ERROR, message });

	log("error", "browser", {
		page,
		...(source ? { source } : null),
		...(normalizedTraceId ? { apiTraceId: normalizedTraceId } : null),
		...(rpcMethod ? { rpcMethod } : null),
		...(httpStatus !== undefined ? { httpStatus } : null),
		errors: [`${name}: ${message}`],
		frames: stack.split("\n"),
	});
	return new Response(null, { status: 204 });
}

function getClientIp(request: Request) {
	const cfIp = request.headers.get("cf-connecting-ip")?.trim();
	if (cfIp && IP_ADDRESS_PATTERN.test(cfIp)) return cfIp;
	const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
	if (forwardedFor && IP_ADDRESS_PATTERN.test(forwardedFor)) return forwardedFor;
	const realIp = request.headers.get("x-real-ip")?.trim();
	if (realIp && IP_ADDRESS_PATTERN.test(realIp)) return realIp;
	return "unknown";
}

function parseReport(body: string) {
	try {
		const report = ClientError(JSON.parse(body));
		return report instanceof type.errors ? undefined : report;
	} catch {
		return undefined;
	}
}
