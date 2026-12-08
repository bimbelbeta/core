import { clearProducts, seedProducts } from "@/seed/product.seed";
import { clearContent, clearSubtest, seedContent, seedSubtest } from "@/seed/subject.seed";
import { clearTryout, seedTryout } from "@/seed/tryout.seed";
import { clearUniversities, seedUniversities } from "@/seed/university.seed";
import { runSeed } from "./runner";

runSeed("seed", async (db) => {
	await clearProducts(db);
	await seedProducts(db);
	await clearSubtest(db);
	await seedSubtest(db);
	await clearTryout(db);
	await seedTryout(db);
	await clearUniversities(db);
	await seedUniversities(db);
	await clearContent(db);
	await seedContent(db);
}).catch((error) => {
	console.error("Seed failed:", error);
	process.exit(1);
});
