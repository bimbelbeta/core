# Testing strategy

Choose the lightest layer that proves the behavior:

| Layer | Location | Use for |
| --- | --- | --- |
| **API integration tests** | `packages/api/src/features/<feature>/integration.test.ts` | Business rules, DB constraints, transactions, auth/role enforcement, pagination, error mapping |
| **Oracles** | `packages/api/src/features/<feature>/*.oracle.ts` | Combinatorial laws and edge cases (e.g. tryout scoring, timeline transitions) |
| **E2E tests** | `e2e/features/<feature>/` | Critical cross-stack user journeys that need a real browser, real HTTP/cookies, and real DB |

## E2E folder & file naming (strict)

See `docs/adr/0004-fixed-file-names-per-e2e-feature.md`. Mirrors `packages/api/src/features/<feature>/` (ADR 0003).

Every folder under `e2e/features/<feature>/` uses the feature name from `packages/api/src/features/` (or `auth` for authentication flows) and may contain **only** these fixed file names:

| File | Responsibility |
| --- | --- |
| `public.spec.ts` | Unauthenticated user journeys (only `auth/public.spec.ts` clicks through `/login`) |
| `student.spec.ts` | Authenticated student journeys (reuses `storageState`) |
| `admin.spec.ts` | Authenticated admin/superadmin journeys (reuses `storageState`) |
| `page.ts` | Feature Page Object helpers & semantic locators (optional) |
| `data.ts` | Feature API/DB precondition builders — no UI clicks (optional) |

- **Never invent sub-feature file names** (e.g. `question-choices.spec.ts`, `tryout-ranking.spec.ts`, `helpers.ts`). Put sub-features in `test.describe("<sub-feature>", ...)` blocks inside the matching fixed file.
- **No duplicate logic across layers:** don't re-test scoring math, timeline permutations, or validation edge cases in Playwright — those belong in API integration tests and `@tanstack/oracles`.
- **Use semantic locators** (`getByRole`, `getByLabel`, `getByText`). Avoid brittle CSS/XPath selectors.
- **Use a throwaway DB** (`bimbelbeta_e2e`). `e2e/global-setup.ts` refuses DB names that don't match `e2e` or `test`.
- **Keep artifacts lightweight:** `trace: "on-first-retry"`, `screenshot: "only-on-failure"`, `video: "off"`.
- **Stub external providers** (Midtrans webhooks called directly with test signature; avoid live third-party calls in CI).
