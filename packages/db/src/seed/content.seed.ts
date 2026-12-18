import { clearContent, seedContent } from "@/seed/subject.seed";
import { runSeed } from "./runner";

runSeed("content seed", async (db) => {
	await clearContent(db);
	await seedContent(db);
}).catch((error: unknown) => {
	console.error("Content seed failed:", error);
	process.exit(1);
});
