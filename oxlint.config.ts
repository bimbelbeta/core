import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
	extends: [cloudflare],
	env: cloudflare.env,
	ignorePatterns: [
		...cloudflare.ignorePatterns,
		"**/routeTree.gen.ts",
		"**/migrations/**",
		"**/public/**",
		"**/midtrans-client.d.ts",
		"**/dist/**",
		"**/.output/**",
		".agents/**",
		".plan/**",
		".desloppify/**",
	],
	// tsc runs the type check in check-types.
	options: { typeAware: true, typeCheck: false },
	jsPlugins: ["@shadcn/lint", "./tooling/oxlint/typography.mjs"],
	categories: {
		correctness: "error",
	},
	rules: {
		// One-line guard clauses are this codebase's style, and the formatter keeps their
		// indentation honest.
		curly: "off",
		// T[] is the codebase style; Array<T> would only churn 309 annotations.
		"typescript/array-type": "off",
		// DOM element, Date, Error and arktype error narrowing use instanceof, and no value here
		// crosses realms.
		"@nkzw/no-instanceof": "off",
		// React types and Drizzle schema modules are imported as namespaces.
		"import/no-namespace": "off",
		// Record<string, unknown> marks values that really are open, such as search params before
		// validation and provider payloads.
		"quality/no-unsafe-dictionary-type": "off",
		// unknown returns here mean the caller ignores the result or parses it next, not a missing
		// contract.
		"quality/no-unknown-returns": "off",
		// The arrays are small; iterator-helper chains would cost readability for no measurable
		// gain.
		"quality/no-array-filter-map": "off",
		// Straight quotes around interpolated names are intentional copy.
		"react/no-unescaped-entities": "off",
		// tsrs cannot infer oRPC mutation error types that tsc resolves, so most findings here
		// are false positives on `error.message`. Revisit when tsrs matches tsc.
		"typescript/no-unsafe-argument": "off",
		"typescript/no-unsafe-assignment": "off",
		"typescript/no-unsafe-call": "off",
		"typescript/no-unsafe-member-access": "off",
		"typescript/no-unsafe-return": "off",
		"typescript/no-unsafe-type-assertion": "off",
		"no-param-reassign": "error",
		"default-param-last": "error",
		"one-var": ["error", "never"],
		"no-else-return": "error",
		"typescript/prefer-as-const": "error",
		"typescript/prefer-enum-initializers": "error",
		"typescript/no-inferrable-types": "error",
		"typescript/no-explicit-any": "error",
		"unicorn/prefer-number-properties": "error",
		"unicorn/no-document-cookie": "error",
		"react/self-closing-comp": "error",
		"react/rules-of-hooks": "error",
		"react/exhaustive-deps": "warn",
		"react/no-array-index-key": "error",
		"jsx-a11y/prefer-tag-over-role": "error",
		"jsx-a11y/click-events-have-key-events": "error",
		"shadcn/no-unknown-classes": "error",
		"shadcn/no-raw-colors": "error",
		"no-unused-vars": [
			"error",
			{
				argsIgnorePattern: "^_",
				varsIgnorePattern: "^_",
				caughtErrorsIgnorePattern: "^_",
				destructuredArrayIgnorePattern: "^_",
			},
		],
		"shadcn/no-restyle": [
			"error",
			{
				allow: ["layout"],
				contracts: [
					{
						pattern: "^(Button|Badge|Item|InputGroupButton|SidebarMenuButton)$",
						allow: ["layout"],
						deny: ["h-*", "min-h-*", "size-*"],
					},
				],
			},
		],
		"shadcn/no-arbitrary-values": "error",
		"shadcn/no-inline-styles": "error",
		"shadcn/require-static-classes": "error",
		"typography/no-raw-headings": "error",
		"no-restricted-imports": [
			"error",
			{
				patterns: [
					{
						group: ["@ui-sdk/**"],
						message:
							"Import the primitive from @/components/ui instead. Only components/ui wraps @ui-sdk (docs/adr/0002).",
					},
				],
			},
		],
	},
	overrides: [
		{
			files: [
				"apps/web/src/components/tiptap*/**",
				"apps/web/src/hooks/use-composed-ref.ts",
				"apps/web/src/hooks/use-element-rect.ts",
				"apps/web/src/hooks/use-throttled-callback.ts",
				"apps/web/src/hooks/use-unmount.ts",
				"apps/web/src/hooks/use-is-breakpoint.ts",
				"apps/web/src/hooks/use-window-size.ts",
			],
			rules: {
				"shadcn/no-unknown-classes": "off",
				"shadcn/no-restyle": "off",
				"shadcn/no-arbitrary-values": "off",
				"shadcn/no-inline-styles": "off",
				"shadcn/require-static-classes": "off",
				"shadcn/no-raw-colors": "off",
				"jsx-a11y/prefer-tag-over-role": "off",
				"unicorn/no-useless-spread": "off",
				"react/set-state-in-effect": "off",
				"react/refs": "off",
				"react/purity": "off",
				"react/immutability": "off",
				"react/use-memo": "off",
				"jsx-a11y/no-autofocus": "off",
				"no-restricted-imports": "off",
				"typography/no-raw-headings": "off",
			},
		},
		{
			files: [
				"apps/web/src/components/ui/**",
				"apps/web/src/components/admin/admin-table.tsx",
				"apps/web/src/components/admin/admin-page.tsx",
				"apps/web/src/components/admin/admin-table-toolbar.tsx",
			],
			rules: {
				"shadcn/no-unknown-classes": "off",
				"shadcn/no-restyle": "off",
				"shadcn/no-arbitrary-values": "off",
				"shadcn/no-raw-colors": "off",
				"shadcn/require-static-classes": "off",
				"no-restricted-imports": "off",
				"typography/no-raw-headings": "off",
			},
		},
		{
			// TanStack Router control flow throws redirect() and notFound() results.
			files: [
				"apps/web/src/routes/**",
				"apps/web/src/lib/route-guards.ts",
				"apps/web/src/lib/tanstack-router-utils.ts",
			],
			rules: { "typescript/only-throw-error": "off" },
		},
		{
			// Server code, scripts and seeds log to stdout.
			files: ["apps/server/**", "packages/**"],
			rules: { "no-console": "off" },
		},
		{
			// Bun's test types declare .rejects/.resolves matchers as void, but they return promises
			// that must be awaited.
			files: ["**/*.test.ts"],
			rules: { "typescript/await-thenable": "off" },
		},
		{
			// React event handlers may be async.
			files: ["**/*.tsx"],
			rules: { "typescript/no-misused-promises": ["error", { checksVoidReturn: { attributes: false } }] },
		},
		{
			// Test helpers stay next to the one test that uses them.
			files: ["**/*.test.ts"],
			rules: { "unicorn/consistent-function-scoping": "off" },
		},
		{
			// Tryout timeline and scoring code, and its oracles, assert index invariants under
			// noUncheckedIndexedAccess. Replacing those assertions needs its own reviewed change.
			files: ["packages/api/src/features/tryout/**"],
			rules: { "typescript/no-non-null-assertion": "off" },
		},
	],
});
