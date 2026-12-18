import { clearProducts, seedProducts } from "@/seed/product.seed";
import { clearContent, clearSubtest, seedContent, seedSubtest } from "@/seed/subject.seed";
import { seedTryoutUat } from "@/seed/tryout-uat.seed";
import { clearTryout, seedTryout } from "@/seed/tryout.seed";
import { clearUatUsers, seedUatUsers } from "@/seed/uat-users.seed";
import { clearUniversities, seedUniversities } from "@/seed/university.seed";
import { runSeed } from "./runner";

runSeed("seed", async (db) => {
	await clearProducts(db);
	await seedProducts(db);
	await clearSubtest(db);
	await seedSubtest(db);
	await clearUniversities(db);
	await seedUniversities(db);
	await clearTryout(db);
	await clearUatUsers(db);
	await seedUatUsers(db);
	await seedTryout(db);
	await seedTryoutUat(db);
	await clearContent(db);
	await seedContent(db);
}).catch((error: unknown) => {
	console.error("Seed failed:", error);
	process.exit(1);
});
