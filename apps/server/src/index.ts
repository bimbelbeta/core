import { shutdownTracing, tracer } from "./instrumentation";

import { createContext } from "@bimbelbeta/api/context";
import type { Context } from "@bimbelbeta/api/context";
import { runScheduledJobs } from "@bimbelbeta/api/cron";
import { arkTypeToJsonSchemaConverter } from "@bimbelbeta/api/lib/openapi";
import { appRouter } from "@bimbelbeta/api/routers/index";
import { auth } from "@bimbelbeta/auth";
import { db } from "@bimbelbeta/db";
import { SpanKind, SpanStatusCode } from "@opentelemetry/api";
import { RatelimitHandlerPlugin } from "@orpc/experimental-ratelimit";
import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { OpenAPIReferencePlugin } from "@orpc/openapi/plugins";
import { onError, ORPCError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { receiveClientError } from "./client-errors";
import { reportError } from "./error-reporting";
import { log } from "./logger";
import { traceProcedure } from "./request-tracing";

const CORS_ALLOW_METHODS = "GET, POST, PUT, PATCH, DELETE, OPTIONS";
const CORS_ALLOW_HEADERS = "Content-Type, Authorization, Content-Length";
const CORS_MAX_AGE = "86400";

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
	headers.set("Access-Control-Expose-Headers", "X-Server-Time");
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

function applySecurityHeaders(headers: Headers) {
	headers.set("X-Content-Type-Options", "nosniff");
	headers.set("X-Frame-Options", "DENY");
	headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
	if (process.env.NODE_ENV === "production") {
		headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
	}
}

function applyHeaders(response: Response, apply: (headers: Headers) => void): Response {
	try {
		apply(response.headers);
		return response;
	} catch {
		const cloned = new Response(response.body, response);
		apply(cloned.headers);
		return cloned;
	}
}

function handlePreflight(request: Request): Response {
	const response = new Response(null, { status: 204 });
	applySecurityHeaders(response.headers);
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
): Promise<Response | undefined> {
	const setCookies: string[] = [];
	const context = await createContext({
		headers: request.headers,
		setCookie: (cookie) => setCookies.push(cookie),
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

/** Returns `undefined` when no route matches. */
async function routeRequest(request: Request, pathname: string): Promise<Response | undefined> {
	const { method } = request;

	if (pathname === "/" && method === "GET") {
		return new Response("OK");
	}

	if (pathname.startsWith("/api/auth/") && (method === "GET" || method === "POST")) {
		const response = await auth.handler(request);
		// Better Auth logs the cause itself. Its paths can hold tokens, so only the first segment is reported.
		if (response.status >= 500) reportError(`auth/${pathname.split("/")[3]}`, new Error(`HTTP ${response.status}`));
		return response;
	}

	if (pathname === "/client-errors" && method === "POST") return receiveClientError(request);

	if (pathname === "/rpc" || pathname.startsWith("/rpc/")) {
		const response = await handleOrpc(request, rpcHandler, "/rpc");
		if (response) return response;
	}

	if (pathname === "/api-reference" || pathname.startsWith("/api-reference/")) {
		const response = await handleOrpc(request, apiHandler, "/api-reference");
		if (response) return response;
	}

	return undefined;
}

if (process.env.NODE_ENV === "production") {
	await migrate(db, { migrationsFolder: "./migrations" });
}

let isCronRunning = false;

Bun.cron("*/5 * * * *", async () => {
	if (isCronRunning) {
		log("info", "cron.skipped", { reason: "previous run still active" });
		return;
	}
	isCronRunning = true;
	try {
		await tracer.startActiveSpan("cron", async (span) => {
			try {
				const { errors, ...counts } = await runScheduledJobs();
				log("info", "cron", { ...counts, failedJobs: errors.map(({ job }) => job) });
				if (counts.failedAttemptIds.length > 0) {
					reportError("cron", new Error("Some expired tryout attempts could not be finalized"));
				}
				for (const { job, error } of errors) {
					reportError(`cron.${job}`, error);
				}
			} catch (error) {
				reportError("cron", error);
			} finally {
				span.end();
			}
		});
	} finally {
		isCronRunning = false;
	}
});

async function handleRequest(request: Request, pathname: string): Promise<Response | undefined> {
	try {
		return await routeRequest(request, pathname);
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
	async fetch(request) {
		const { method } = request;
		const pathname = getPathname(request.url);
		if (method === "OPTIONS") return handlePreflight(request);
		// Uptime checks hit this every few seconds and would drown out real traffic.
		if (pathname === "/") {
			return applyHeaders((await handleRequest(request, pathname)) ?? notFound(), applySecurityHeaders);
		}

		return tracer.startActiveSpan(method, { kind: SpanKind.SERVER }, async (span) => {
			const start = performance.now();
			const routed = await handleRequest(request, pathname);
			const origin = request.headers.get("origin");
			const allowedOrigin = origin && allowedOrigins.has(origin) ? origin : undefined;
			const response = applyHeaders(routed ?? notFound(), (headers) => {
				applySecurityHeaders(headers);
				if (allowedOrigin) setCorsHeaders(headers, allowedOrigin);
			});
			const { status } = response;
			const path = getSafePath(pathname);
			const route = getRoute(path, routed);
			span.updateName(`${method} ${route}`);
			span.setAttributes({
				"http.request.method": method,
				"http.route": route,
				"http.response.status_code": status,
			});
			if (status >= 500) span.setStatus({ code: SpanStatusCode.ERROR });
			log("info", "request", { method, path, status, durationMs: Math.round(performance.now() - start) });
			span.end();
			return response;
		});
	},
});

log("info", `Server listening on http://localhost:${server.port}`);

let isShuttingDown = false;

async function shutdown() {
	if (isShuttingDown) return;
	isShuttingDown = true;
	log("info", "Server shutting down");
	let exitCode = 0;
	try {
		await server.stop();
	} catch (error) {
		exitCode = 1;
		reportError("shutdown.server", error);
	}
	try {
		await shutdownTracing();
	} catch (error) {
		exitCode = 1;
		log("error", "shutdown.tracing", { error: error instanceof Error ? error.message : String(error) });
	}
	process.exit(exitCode);
}

process.once("SIGTERM", () => {
	void shutdown();
});
