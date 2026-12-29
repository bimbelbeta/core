import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import type { Plugin } from "vite";
import { defineConfig } from "vite";

const arktypeConfigPath = path.resolve(import.meta.dirname, "src/lib/arktype-config.ts");

function arktypeConfigPlugin(): Plugin {
	return {
		name: "arktype-config-preload",
		transform(code, id) {
			const normalized = id.replaceAll("\\", "/");
			if (!normalized.endsWith("/arktype/out/index.js")) return;
			return {
				code: `import ${JSON.stringify(arktypeConfigPath)};\n${code}`,
				map: null,
			};
		},
	};
}

export default defineConfig({
	server: {
		port: Number(process.env.PORT || 3000),
	},
	plugins: [
		arktypeConfigPlugin(),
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
	environments: {
		client: {
			build: {
				rolldownOptions: {
					output: {
						codeSplitting: {
							groups: [
								{
									name: "arktype",
									test: /node_modules[\\/].*arktype|src[\\/]lib[\\/]arktype-config\.ts/,
								},
							],
						},
					},
				},
			},
		},
	},
	resolve: {
		tsconfigPaths: true,
	},
});
