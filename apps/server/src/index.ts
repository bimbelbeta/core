import { tracer } from "./instrumentation";

import { createContext } from "@bimbelbeta/api/context";
import type { Context } from "@bimbelbeta/api/context";
import { runScheduledJobs } from "@bimbelbeta/api/cron";
import { arkTypeToJsonSchemaConverter } from "@bimbelbeta/api/lib/openapi";
import { appRouter } from "@bimbelbeta/api/routers/index";
import { auth } from "@bimbelbeta/auth";
import { db } from "@bimbelbeta/db";
import { context, isSpanContextValid, propagation, SpanKind, SpanStatusCode } from "@opentelemetry/api";
import type { TextMapGetter } from "@opentelemetry/api";
import { RatelimitHandlerPlugin } from "@orpc/experimental-ratelimit";
import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { OpenAPIReferencePlugin } from "@orpc/openapi/plugins";
import { onError, ORPCError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { receiveClientError } from "./client-errors";
import { reportError, serializeError } from "./error-reporting";
import { log } from "./logger";
import { traceProcedure } from "./request-tracing";
import { receiveWebVital } from "./web-vitals";

const CORS_ALLOW_METHODS = "GET, POST, PUT, PATCH, DELETE, OPTIONS";
const CORS_ALLOW_HEADERS = "Content-Type, Authorization, Content-Length, traceparent, tracestate, x-request-id";
const CORS_EXPOSE_HEADERS = "X-Server-Time, x-trace-id, x-request-id";
const CORS_MAX_AGE = "86400";
const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;

const headersGetter: TextMapGetter<Headers> = {
	keys: (carrier) => [...carrier.keys()],
	get: (carrier, key) => carrier.get(key) ?? undefined,
};

const allowedOrigins = new Set([
	process.env.CORS_ORIGIN || "http://localhost:3000",
	...(process.env.TRUSTED_ORIGINS
		? process.env.TRUSTED_ORIGINS.split(",")
				.map((origin) => origin.trim())
				.filter(Boolean)
		: []),
]);

function setCorsHeaders(headers: Headers, origin: string, isPreflight = false) {
	headers.set("Access-Control-Allow-Origin", origin);
	headers.set("Access-Control-Allow-Credentials", "true");
	headers.set("Access-Control-Expose-Headers", CORS_EXPOSE_HEADERS);
	headers.set("X-Server-Time", String(Date.now()));
	if (isPreflight) {
		headers.set("Access-Control-Allow-Methods", CORS_ALLOW_METHODS);
		headers.set("Access-Control-Allow-Headers", CORS_ALLOW_HEADERS);
		headers.set("Access-Control-Max-Age", CORS_MAX_AGE);
	}
	if (!headers.get("vary")?.toLowerCase().includes("origin")) {
		headers.append("Vary", "Origin");
	}
}

function getRequestId(request: Request) {
	const incoming = request.headers.get("x-request-id")?.trim();
	return incoming && REQUEST_ID_PATTERN.test(incoming) ? incoming : crypto.randomUUID();
}

function applyResponseHeaders(
	request: Request,
	response: Response,
	{ requestId, traceId }: { requestId: string; traceId?: string },
): Response {
	const origin = request.headers.get("origin");
	const allowCors = Boolean(origin && allowedOrigins.has(origin));
	const writeHeaders = (headers: Headers) => {
		headers.set("x-request-id", requestId);
		if (traceId) headers.set("x-trace-id", traceId);
		if (allowCors && origin) setCorsHeaders(headers, origin);
	};

	try {
		writeHeaders(response.headers);
		return response;
	} catch {
		const cloned = new Response(response.body, response);
		writeHeaders(cloned.headers);
		return cloned;
	}
}

function handlePreflight(request: Request): Response {
	const response = new Response(null, { status: 204 });
	const origin = request.headers.get("origin");
	if (origin && allowedOrigins.has(origin)) {
		setCorsHeaders(response.headers, origin, true);
	}
	return response;
}

function getPathname(url: string): string {
	const schemeEnd = url.indexOf("://");
	const pathStart = schemeEnd === -1 ? 0 : url.indexOf("/", schemeEnd + 3);
	if (pathStart === -1) return "/";
	const queryStart = url.indexOf("?", pathStart);
	const hashStart = url.indexOf("#", pathStart);
	const pathEnd = queryStart === -1 ? hashStart : hashStart === -1 ? queryStart : Math.min(queryStart, hashStart);
	return pathEnd === -1 ? url.slice(pathStart) : url.slice(pathStart, pathEnd);
}

function reportProcedureError(error: unknown, { path, context }: { path: readonly string[]; context: Context }) {
	if (error instanceof ORPCError && error.status < 500) return;
	reportError(path.join("."), error, context.session?.user);
}

export const apiHandler = new OpenAPIHandler(appRouter, {
	plugins: [
		new OpenAPIReferencePlugin({
			schemaConverters: [arkTypeToJsonSchemaConverter],
		}),
		new RatelimitHandlerPlugin(),
	],
	clientInterceptors: [traceProcedure, onError(reportProcedureError)],
});

export const rpcHandler = new RPCHandler(appRouter, {
	plugins: [new RatelimitHandlerPlugin()],
	clientInterceptors: [traceProcedure, onError(reportProcedureError)],
});

async function handleOrpc(
	request: Request,
	handler: Pick<typeof rpcHandler | typeof apiHandler, "handle">,
	prefix: `/${string}`,
	remoteIp?: string,
): Promise<Response | undefined> {
	const setCookies: string[] = [];
	const context = await createContext({
		headers: request.headers,
		setCookie: (cookie) => setCookies.push(cookie),
		remoteIp,
	});

	const result = await handler.handle(request, {
		prefix,
		context,
	});

	if (!result.matched) {
		return undefined;
	}

	const response = result.response;
	if (setCookies.length === 0) {
		return response;
	}

	const mutable = new Response(response.body, response);
	for (const cookie of setCookies) {
		mutable.headers.append("set-cookie", cookie);
	}
	return mutable;
}

const READINESS_TIMEOUT_MS = 2000;

async function checkReadiness(): Promise<Response> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<never>((_, reject) => {
		timer = setTimeout(() => reject(new Error("Readiness check timed out")), READINESS_TIMEOUT_MS);
	});
	try {
		await Promise.race([
			// Swallow late rejections after timeout wins so no unhandled rejection escapes.
			db.execute(sql`SELECT 1`).then(
				() => undefined,
				(error: unknown) => {
					if (timer !== undefined) throw error;
				},
			),
			timeout,
		]);
		return new Response("OK");
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		log("error", "readiness", { error: message });
		return new Response("Service Unavailable", { status: 503 });
	} finally {
		if (timer !== undefined) {
			clearTimeout(timer);
			timer = undefined;
		}
	}
}

/** Returns `undefined` when no route matches. */
async function routeRequest(request: Request, pathname: string, remoteIp?: string): Promise<Response | undefined> {
	const { method } = request;

	if (pathname === "/" && method === "GET") {
		return new Response("OK");
	}

	if (pathname === "/ready" && method === "GET") {
		return checkReadiness();
	}

	if (pathname.startsWith("/api/auth/") && (method === "GET" || method === "POST")) {
		const response = await auth.handler(request);
		// Better Auth logs the cause itself. Its paths can hold tokens, so only the first segment is reported.
		if (response.status >= 500) reportError(`auth/${pathname.split("/")[3]}`, new Error(`HTTP ${response.status}`));
		return response;
	}

	if (pathname === "/client-errors" && method === "POST") return receiveClientError(request);
	if (pathname === "/web-vitals" && method === "POST") return receiveWebVital(request);

	if (pathname === "/rpc" || pathname.startsWith("/rpc/")) {
		const response = await handleOrpc(request, rpcHandler, "/rpc", remoteIp);
		if (response) return response;
	}

	if (pathname === "/api-reference" || pathname.startsWith("/api-reference/")) {
		const response = await handleOrpc(request, apiHandler, "/api-reference", remoteIp);
		if (response) return response;
	}

	return undefined;
}

if (process.env.NODE_ENV === "production") {
	await migrate(db, { migrationsFolder: "./migrations" });
}

Bun.cron("*/5 * * * *", () =>
	tracer.startActiveSpan("cron", async (span) => {
		try {
			const { failedAttempts, ...summary } = await runScheduledJobs();
			span.setAttributes({
				"cron.finalized_attempts": summary.finalizedAttempts,
				"cron.failed_attempts": summary.failedAttemptIds.length,
				"cron.failed_transactions": summary.failedTransactions,
			});
			log("info", "cron", summary);
			if (summary.failedAttemptIds.length > 0) {
				span.setStatus({ code: SpanStatusCode.ERROR });
				for (const { attemptId, error } of failedAttempts) {
					log("error", "cron.finalize_attempt", { attemptId, ...serializeError(error) });
				}
				reportError(
					"cron",
					new Error(`Some expired tryout attempts could not be finalized: ${summary.failedAttemptIds.join(", ")}`, {
						cause: failedAttempts[0]?.error,
					}),
					undefined,
					{ failedAttemptIds: summary.failedAttemptIds },
				);
			}
		} catch (error) {
			if (error instanceof Error) span.recordException(error);
			span.setStatus({ code: SpanStatusCode.ERROR });
			reportError("cron", error);
		} finally {
			span.end();
		}
	}),
);

async function handleRequest(request: Request, pathname: string, remoteIp?: string): Promise<Response | undefined> {
	try {
		return await routeRequest(request, pathname, remoteIp);
	} catch (error) {
		reportError("request", error);
		return new Response("Internal Server Error", { status: 500 });
	}
}

/** Better Auth paths can hold tokens, so only their first segment is recorded. */
function getSafePath(pathname: string) {
	return pathname.startsWith("/api/auth/") ? `/api/auth/${pathname.split("/")[3]}` : pathname;
}

/** The route labels metrics, so ids and unknown paths must not create new values. */
function getRoute(path: string, response: Response | undefined) {
	if (path.startsWith("/api-reference")) return "/api-reference";
	// Better Auth answers its own unknown paths, so there a 404 also means no route matched.
	const isUnknownAuthPath = path.startsWith("/api/auth/") && response?.status === 404;
	return !response || isUnknownAuthPath ? "unmatched" : path;
}

function notFound() {
	return new Response("Not Found", { status: 404 });
}

const port = Number(process.env.PORT) || 3001;

const server = Bun.serve({
	port,
	async fetch(request, serverInstance) {
		const { method } = request;
		const pathname = getPathname(request.url);
		if (method === "OPTIONS") return handlePreflight(request);
		const remoteIp = serverInstance.requestIP(request)?.address;
		// Uptime checks hit these every few seconds and would drown out real traffic.
		if (pathname === "/" || pathname === "/ready") {
			return (await handleRequest(request, pathname, remoteIp)) ?? notFound();
		}

		const parentContext = propagation.extract(context.active(), request.headers, headersGetter);
		const requestId = getRequestId(request);
		return tracer.startActiveSpan(method, { kind: SpanKind.SERVER }, parentContext, async (span) => {
			const start = performance.now();
			const spanContext = span.spanContext();
			const traceId = isSpanContextValid(spanContext) ? spanContext.traceId : undefined;
			const routed = await handleRequest(request, pathname, remoteIp);
			const response = applyResponseHeaders(request, routed ?? notFound(), { requestId, traceId });
			const { status } = response;
			const path = getSafePath(pathname);
			const route = getRoute(path, routed);
			span.updateName(`${method} ${route}`);
			span.setAttributes({
				"http.request.method": method,
				"http.route": route,
				"http.response.status_code": status,
				"request.id": requestId,
			});
			if (status >= 500) span.setStatus({ code: SpanStatusCode.ERROR });
			log("info", "request", { method, path, status, requestId, durationMs: Math.round(performance.now() - start) });
			span.end();
			return response;
		});
	},
});

log("info", `Server listening on http://localhost:${server.port}`);
