import { resolve } from "node:path";
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";

config({
	path: resolve(import.meta.dirname, "../../../../apps/server/.env"),
	quiet: true,
});

export async function runSeed(label: string, seed: (db: ReturnType<typeof drizzle>) => Promise<void>) {
	if (!process.env.DATABASE_URL) {
		throw new Error("DATABASE_URL is required");
	}

	if (process.env.NODE_ENV === "production") {
		throw new Error("Cannot run seed script in production");
	}

	console.log(`Starting ${label}...`);
	const db = drizzle(process.env.DATABASE_URL);
	await seed(db);
	console.log(`${label} completed`);
	process.exit(0);
}
