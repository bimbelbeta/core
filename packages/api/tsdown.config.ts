import { defineConfig } from "tsdown";

export default defineConfig({
	entry: ["src/routers/index.ts", "src/context.ts", "src/cron.ts", "src/lib/openapi.ts"],
	format: ["esm"],
	sourcemap: true,
	dts: true,
	clean: true,
	alias: {
		"@/": "./src/",
	},
});
