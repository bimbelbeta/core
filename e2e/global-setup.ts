import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { E2E_DIR } from "./fixtures/accounts";

const rootDir = path.resolve(E2E_DIR, "..");
const dbPackageDir = path.join(rootDir, "packages", "db");

function assertSafeE2eDatabase(databaseUrl: string) {
	if (process.env.E2E_ALLOW_ANY_DB === "1") return;

	const parsed = new URL(databaseUrl);
	const dbName = parsed.pathname.replace(/^\//, "");
	if (!/(e2e|test)/i.test(dbName)) {
		throw new Error(
			`Refusing to seed database "${dbName}" for E2E tests. Use a throwaway DB name containing "e2e" or "test" (or set E2E_ALLOW_ANY_DB=1).`,
		);
	}
}

export default function globalSetup() {
	mkdirSync(path.join(E2E_DIR, ".auth"), { recursive: true });

	if (process.env.E2E_SKIP_DB_SETUP === "1") return;

	const databaseUrl = process.env.E2E_DATABASE_URL ?? process.env.DATABASE_URL;
	if (!databaseUrl) {
		throw new Error("Missing E2E_DATABASE_URL (or DATABASE_URL) for E2E globalSetup.");
	}

	assertSafeE2eDatabase(databaseUrl);

	const env = { ...process.env, DATABASE_URL: databaseUrl };
	execFileSync("bunx", ["drizzle-kit", "migrate"], { cwd: dbPackageDir, env, stdio: "inherit" });
	execFileSync("bun", ["run", "src/seed/index.ts"], { cwd: dbPackageDir, env, stdio: "inherit" });
}
