import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import type { Plugin } from "vite";

const arktypeConfigPath = path.resolve(import.meta.dirname, "src/lib/arktype-config.ts").replaceAll("\\", "/");

/** Ensures arktype's configure() runs before any Type is created, while keeping arktype out of the entry chunk. */
function arktypeConfigFirst(): Plugin {
	return {
		name: "arktype-config-first",
		transform(code, id) {
			if (!id.endsWith("/arktype/out/index.js") && !id.endsWith(String.raw`\arktype\out\index.js`)) return null;
			return { code: `import ${JSON.stringify(arktypeConfigPath)};\n${code}`, map: null };
		},
	};
}

export default defineConfig({
	server: {
		port: Number(process.env.PORT || 3000),
	},
	plugins: [
		arktypeConfigFirst(),
		tanstackStart({
			prerender: {
				enabled: true,
			},
		}),
		viteReact({ compiler: true }),
		tailwindcss(),
		nitro({
			vercel: {
				functions: {
					runtime: "bun1.x",
				},
			},
		}),
	],
	resolve: {
		tsconfigPaths: true,
	},
});
