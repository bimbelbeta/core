import { handleRequest, RejectUpload, route } from "@better-upload/server";
import type { Router } from "@better-upload/server";
import { custom } from "@better-upload/server/clients";
import { createContext } from "@bimbelbeta/api/context";
import { runScheduledJobs } from "@bimbelbeta/api/cron";
import { arkTypeToJsonSchemaConverter } from "@bimbelbeta/api/lib/openapi";
import { appRouter } from "@bimbelbeta/api/routers/index";
import { auth } from "@bimbelbeta/auth";
import { db } from "@bimbelbeta/db";
import { RatelimitHandlerPlugin } from "@orpc/experimental-ratelimit";
import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { OpenAPIReferencePlugin } from "@orpc/openapi/plugins";
import { onError, ORPCError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Hono } from "hono";
import type { MiddlewareHandler } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

async function requireAdminUpload({ req }: { req: Request }) {
	const session = await auth.api.getSession({ headers: req.headers, query: { disableCookieCache: true } });
	const role = session?.user.role;
	if (role !== "admin" && role !== "superadmin") {
		throw new RejectUpload("Akses ditolak");
	}
}

function createS3Router(): Router {
	return {
		client: custom({
			host: process.env.S3_ENDPOINT || "",
			region: "us-east-1",
			accessKeyId: process.env.S3_ACCESS_KEY || "",
			secretAccessKey: process.env.S3_SECRET_KEY || "",
			secure: process.env.S3_SECURE === "true",
			forcePathStyle: true,
		}),
		bucketName: process.env.S3_BUCKET || "temp",
		routes: {
			tryout: route({
				fileTypes: ["image/*"],
				maxFileSize: 1024 * 1024 * 5,
				onBeforeUpload: requireAdminUpload,
			}),
			question: route({
				fileTypes: ["image/*"],
				maxFileSize: 1024 * 1024 * 5,
				onBeforeUpload: requireAdminUpload,
			}),
		},
	};
}

function getCorsOrigins(): string[] {
	return [
		process.env.CORS_ORIGIN || "http://localhost:3000",
		...(process.env.TRUSTED_ORIGINS
			? process.env.TRUSTED_ORIGINS.split(",")
					.map((origin) => origin.trim())
					.filter(Boolean)
			: []),
	];
}

const app = new Hono();

app.use(logger());
app.use(
	"/*",
	cors({
		origin: getCorsOrigins(),
		allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
		allowHeaders: ["Content-Type", "Authorization", "Content-Length"],
		credentials: true,
	}),
);

app.on(["POST", "GET"], "/api/auth/*", (context) => auth.handler(context.req.raw));

function logUnexpectedError(error: unknown) {
	if (!(error instanceof ORPCError)) {
		console.error("[unexpected error]", error);
	}
}

export const apiHandler = new OpenAPIHandler(appRouter, {
	plugins: [
		new OpenAPIReferencePlugin({
			schemaConverters: [arkTypeToJsonSchemaConverter],
		}),
		new RatelimitHandlerPlugin(),
	],
	interceptors: [onError(logUnexpectedError)],
});

export const rpcHandler = new RPCHandler(appRouter, {
	plugins: [new RatelimitHandlerPlugin()],
	interceptors: [onError(logUnexpectedError)],
});

let cachedS3Router: ReturnType<typeof createS3Router> | null = null;
function getS3Router() {
	cachedS3Router ??= createS3Router();
	return cachedS3Router;
}

app.get("/", (context) => {
	return context.text("OK");
});

app.post("/upload", async (context) => {
	return handleRequest(context.req.raw, getS3Router());
});

function createOrpcHandler(
	handler: Pick<typeof rpcHandler | typeof apiHandler, "handle">,
	prefix: `/${string}`,
): MiddlewareHandler {
	return async (requestContext, next) => {
		const context = await createContext({
			headers: requestContext.req.raw.headers,
			setCookie: (cookie) => requestContext.header("set-cookie", cookie, { append: true }),
		});

		const result = await handler.handle(requestContext.req.raw, {
			prefix,
			context,
		});

		if (result.matched) {
			return requestContext.newResponse(result.response.body, result.response);
		}

		await next();
	};
}

app.use("/rpc/*", createOrpcHandler(rpcHandler, "/rpc"));
app.use("/api-reference/*", createOrpcHandler(apiHandler, "/api-reference"));

if (process.env.NODE_ENV === "production") {
	await migrate(db, { migrationsFolder: "./migrations" });
}

Bun.cron("*/5 * * * *", async () => {
	try {
		const summary = await runScheduledJobs();
		const log = summary.failedAttemptIds.length > 0 ? console.error : console.log;
		log("[cron]", JSON.stringify(summary));
	} catch (error) {
		console.error("[cron]", error);
	}
});

export default {
	port: process.env.PORT || 3001,
	fetch: app.fetch,
};
