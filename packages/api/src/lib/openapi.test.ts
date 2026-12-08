import { describe, expect, test } from "bun:test";
import { OpenAPIGenerator } from "@orpc/openapi";
import { appRouter } from "@/routers";
import { arkTypeToJsonSchemaConverter } from "./openapi";

describe("arkTypeToJsonSchemaConverter", () => {
	test("converts every procedure of the app router", async () => {
		const generator = new OpenAPIGenerator({ schemaConverters: [arkTypeToJsonSchemaConverter] });

		const spec = await generator.generate(appRouter);

		expect(Object.keys(spec.paths ?? {}).length).toBeGreaterThan(0);
	});
});
