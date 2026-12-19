import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { E2E_SERVER_URL, E2E_WEB_URL, STORAGE_STATE_PATHS } from "./fixtures/accounts";

const rootDir = path.resolve(import.meta.dirname, "..");
const isCI = Boolean(process.env.CI);
const skipWebServer = process.env.E2E_SKIP_WEBSERVER === "1";

export default defineConfig({
	testDir: ".",
	outputDir: "./test-results",
	globalSetup: "./global-setup.ts",
	fullyParallel: true,
	forbidOnly: isCI,
	retries: isCI ? 2 : 0,
	workers: isCI ? 2 : undefined,
	reporter: isCI
		? [["github"], ["html", { outputFolder: "./playwright-report", open: "never" }]]
		: [["list"], ["html", { outputFolder: "./playwright-report", open: "never" }]],
	use: {
		baseURL: E2E_WEB_URL,
		trace: "on-first-retry",
		screenshot: "only-on-failure",
		video: "off",
	},
	projects: [
		{
			name: "setup",
			testMatch: /fixtures\/auth\.setup\.ts/,
		},
		{
			name: "public",
			testMatch: /features\/[^/]+\/public\.spec\.ts/,
			use: { ...devices["Desktop Chrome"] },
		},
		{
			name: "student",
			testMatch: /features\/[^/]+\/student\.spec\.ts/,
			dependencies: ["setup"],
			use: {
				...devices["Desktop Chrome"],
				storageState: STORAGE_STATE_PATHS.student,
			},
		},
		{
			name: "admin",
			testMatch: /features\/[^/]+\/admin\.spec\.ts/,
			dependencies: ["setup"],
			use: {
				...devices["Desktop Chrome"],
				storageState: STORAGE_STATE_PATHS.superadmin,
			},
		},
	],
	webServer: skipWebServer
		? undefined
		: [
				{
					command: "bun ./dist/index.js",
					cwd: path.join(rootDir, "apps", "server"),
					url: E2E_SERVER_URL,
					reuseExistingServer: !isCI,
					timeout: 30_000,
					env: {
						NODE_ENV: "test",
						PORT: new URL(E2E_SERVER_URL).port || "3001",
						DATABASE_URL: process.env.E2E_DATABASE_URL ?? process.env.DATABASE_URL ?? "",
						CORS_ORIGIN: E2E_WEB_URL,
						BETTER_AUTH_URL: E2E_SERVER_URL,
						MIDTRANS_SERVER_KEY: process.env.MIDTRANS_SERVER_KEY ?? "test-server-key",
						RESEND_API_KEY: process.env.RESEND_API_KEY ?? "re_test_e2e_placeholder",
					},
				},
				{
					command: "bun --bun .output/server/index.mjs --port=3000",
					cwd: path.join(rootDir, "apps", "web"),
					url: E2E_WEB_URL,
					reuseExistingServer: !isCI,
					timeout: 30_000,
					env: {
						NODE_ENV: "test",
						SERVER_URL: E2E_SERVER_URL,
						VITE_SERVER_URL: E2E_SERVER_URL,
					},
				},
			],
});
