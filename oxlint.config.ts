import cloudflare from "@cloudflare/oxlint-config";

// The preset is merged in rather than extended: bun lint validates `extends` entries as ESLint flat config.
export default {
	...cloudflare,
	ignorePatterns: [
		...cloudflare.ignorePatterns,
		"**/routeTree.gen.ts",
		"**/migrations/**",
		"**/public/**",
		"**/midtrans-client.d.ts",
		"**/dist/**",
		"**/.output/**",
		"e2e/.auth/**",
		"e2e/playwright-report/**",
		"e2e/test-results/**",
		".agents/**",
		".plan/**",
		".desloppify/**",
	],
	// bun check runs the type check in check-types.
	options: { ...cloudflare.options, typeCheck: false },
	jsPlugins: [
		...cloudflare.jsPlugins,
		"@shadcn/lint",
		"./tooling/lint/typography.mjs",
		"./tooling/lint/design-tokens.mjs",
	],
	categories: {
		...cloudflare.categories,
		correctness: "error",
	},
	rules: {
		...cloudflare.rules,
		// bun lint accepts no options for this rule, and no code here awaits a mixed promise array.
		"@typescript-eslint/await-thenable": "error",
		// One-line guard clauses are this codebase's style; bodies that span lines get braces.
		curly: ["error", "multi-line"],
		"typescript/array-type": ["error", { default: "array" }],
		// DOM element, Date, Error and arktype error narrowing use instanceof, and no value here
		// crosses realms.
		"@nkzw/no-instanceof": "off",
		// Record<string, unknown> marks values that really are open, such as search params before
		// validation and provider payloads.
		"quality/no-unsafe-dictionary-type": "off",
		// Straight quotes around interpolated names are intentional copy.
		"react/no-unescaped-entities": "off",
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
						pattern: "^(Badge|Item|InputGroupButton|SidebarMenuButton)$",
						allow: ["layout"],
						deny: ["h-*", "min-h-*", "size-*"],
					},
					{
						pattern: "^Button$",
						allow: ["layout"],
						deny: ["h-*", "min-h-*", "size-*", ...Array.from({ length: 9 }, (_, i) => `w-${i + 1}*`)],
					},
				],
			},
		],
		"shadcn/no-arbitrary-values": "error",
		"shadcn/no-inline-styles": "error",
		"shadcn/require-static-classes": "error",
		"typography/no-raw-headings": "error",
		"design-tokens/on-scale": "error",
		"no-restricted-imports": [
			"error",
			{
				patterns: [
					{
						group: ["@ui-sdk/**"],
						message:
							"Import the primitive from @/components/ui instead. Only components/ui wraps @ui-sdk (docs/adr/0002).",
					},
					{
						group: ["**/button-variants"],
						message: "Render <Button variant size render={<Link />}> instead, so shadcn/no-restyle can check it.",
					},
				],
			},
		],
	},
	overrides: [
		...cloudflare.overrides,
		{
			// The preset's types import its `oxlint` peer, which bun lint replaces, so they resolve to an error type here.
			files: ["oxlint.config.ts"],
			rules: { "typescript/no-unsafe-assignment": "off", "typescript/no-unsafe-member-access": "off" },
		},
		{
			files: ["**/*.tsx"],
			rules: { "max-lines": ["error", { max: 500 }] },
		},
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
				"design-tokens/on-scale": "off",
				"max-lines": "off",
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
			files: ["apps/server/**", "packages/api/**", "packages/db/**"],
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
	],
};
