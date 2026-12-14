import { handleRequest, RejectUpload, route, type Router } from "@better-upload/server";
import { custom } from "@better-upload/server/clients";
import { createContext } from "@bimbelbeta/api/context";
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
		...(process.env.TRUSTED_ORIGINS ? process.env.TRUSTED_ORIGINS.split(",").map((o) => o.trim()) : []),
	];
}

const app = new Hono();

app.use(logger());
app.use(
	"/*",
	cors({
		origin: getCorsOrigins(),
		allowMethods: ["GET", "POST", "PUT", "PATCH", "OPTIONS"],
		allowHeaders: ["Content-Type", "Authorization", "Content-Length"],
		credentials: true,
	}),
);

app.on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw));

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

app.post("/upload", async (c) => {
	return handleRequest(c.req.raw, createS3Router());
});

app.use("/*", async (c, next) => {
	const context = await createContext({ context: c });

	const rpcResult = await rpcHandler.handle(c.req.raw, {
		prefix: "/rpc",
		context: context,
	});

	if (rpcResult.matched) {
		return c.newResponse(rpcResult.response.body, rpcResult.response);
	}

	const apiResult = await apiHandler.handle(c.req.raw, {
		prefix: "/api-reference",
		context: context,
	});

	if (apiResult.matched) {
		return c.newResponse(apiResult.response.body, apiResult.response);
	}

	await next();
});

app.get("/", (c) => {
	return c.text("OK");
});

if (process.env.NODE_ENV === "production") {
	await migrate(db, { migrationsFolder: "./migrations" });
}

export default {
	port: process.env.PORT || 3001,
	fetch: (req: Request) => {
		const url = new URL(req.url);
		if (req.headers.get("x-forwarded-proto") === "https") {
			url.protocol = "https:";
		}
		return app.fetch(new Request(url, req));
	},
};
