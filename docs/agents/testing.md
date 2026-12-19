# Testing strategy

Choose the lightest layer that proves the behavior:

| Layer                     | Location                                                  | Use for                                                                                        |
| ------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| **API integration tests** | `packages/api/src/features/<feature>/integration.test.ts` | Business rules, DB constraints, transactions, auth/role enforcement, pagination, error mapping |
| **Oracles**               | `packages/api/src/features/<feature>/*.oracle.ts`         | Combinatorial laws and edge cases (e.g. tryout scoring, timeline transitions)                  |
| **E2E tests**             | `e2e/features/<feature>/`                                 | Critical cross-stack user journeys that need a real browser, real HTTP/cookies, and real DB    |

## E2E folder & file naming (strict)

See `docs/adr/0004-fixed-file-names-per-e2e-feature.md`. Mirrors `packages/api/src/features/<feature>/` (ADR 0003).

Every folder under `e2e/features/<feature>/` uses the feature name from `packages/api/src/features/` (or `auth` for authentication flows) and may contain **only** these fixed file names:

| File              | Responsibility                                                                     |
| ----------------- | ---------------------------------------------------------------------------------- |
| `public.spec.ts`  | Unauthenticated user journeys (only `auth/public.spec.ts` clicks through `/login`) |
| `student.spec.ts` | Authenticated student journeys (reuses `storageState`)                             |
| `admin.spec.ts`   | Authenticated admin/superadmin journeys (reuses `storageState`)                    |
| `page.ts`         | Feature Page Object helpers & semantic locators (optional)                         |
| `data.ts`         | Feature API/DB precondition builders — no UI clicks (optional)                     |

## E2E rules

- **Strict rule: high-value tests only.** Every E2E test costs precious CI/CD minutes. Only add an E2E test if it guards a critical, revenue- or core-learning-path journey that requires a real browser, real cookies/routing, and a real database (e.g., auth, tryout start/submit/results, checkout/payment flow, admin access gates).
- **Reject low-value E2E tests** — do **not** add Playwright specs for:
  - Copy/typo checks, static marketing pages, or minor styling/layout tweaks
  - Individual form field validation permutations or error-message matrices
  - Scoring math, timeline transitions, pagination edge cases, or pure business rules (use `packages/api` integration tests and `@tanstack/oracles`)
  - Redundant smoke checks already covered by a broader critical-path journey
- **Never invent sub-feature file names** (e.g. `question-choices.spec.ts`, `tryout-ranking.spec.ts`, `helpers.ts`). Put sub-features in `test.describe("<sub-feature>", ...)` blocks inside the matching fixed file.
- **Use semantic locators** (`getByRole`, `getByLabel`, `getByText`). Avoid brittle CSS/XPath selectors.
- **Use a throwaway DB** (`bimbelbeta_e2e`). `e2e/global-setup.ts` refuses DB names that don't match `e2e` or `test`.
- **Keep artifacts lightweight:** `trace: "on-first-retry"`, `screenshot: "only-on-failure"`, `video: "off"`.
- **Stub external providers** (Midtrans webhooks called directly with test signature; avoid live third-party calls in CI).
