# Fixed file names per E2E feature

ADR 0003 established fixed file names per feature in `packages/api/src/features/<feature>/` so any reader can predict where code lives without learning per-feature naming schemes. We apply the same rule to Playwright E2E tests under `e2e/features/<feature>/`.

## Considered Options

- **Flat `e2e/tests/` with `<feature>.<role>.spec.ts` or sub-feature files.** Simple at first, but features with sub-features (e.g. `question-choices.spec.ts`, `tryout-ranking.spec.ts`, `tryout-helpers.ts`) quickly drift into inconsistent private naming schemes.
- **Mirror `apps/web/src/routes/`.** Couples test structure to URL refactoring rather than domain capabilities.
- **One folder per feature mirroring `packages/api/src/features/`, fixed file names inside** (chosen). Predictable across the whole monorepo; Playwright projects match directly on the fixed spec filenames.

## Rules

- Every E2E feature folder lives at `e2e/features/<feature>/`, matching `packages/api/src/features/<feature>/` (plus `auth/` for authentication flows).
- A feature folder may contain **only** these fixed file names (all optional):
  - `public.spec.ts` — unauthenticated flows (only `auth/public.spec.ts` should click through `/login`)
  - `student.spec.ts` — authenticated student flows (reuses `storageState`)
  - `admin.spec.ts` — authenticated admin/superadmin flows (reuses `storageState`)
  - `page.ts` — Page Object helpers and semantic locators (`getByRole`, `getByLabel`, `getByText`)
  - `data.ts` — API/DB precondition builders (never UI clicks)
- **High-value tests only.** Because every Playwright spec costs CI/CD minutes, only critical cross-stack journeys belong in `e2e/` (no copy checks, static pages, styling tweaks, validation matrices, or logic already covered by API integration tests/oracles). See `docs/agents/testing.md`.
- Sub-features (e.g. choices, answers, rankings, access codes) are grouped as `test.describe("<sub-feature>", ...)` blocks inside the matching fixed file — never as new files.
- Shared cross-feature auth setup, account constants, and API calls live in `e2e/fixtures/` (`accounts.ts`, `api.ts`, `auth.setup.ts`).
- Playwright projects match the fixed filenames directly:
  - `setup` → `fixtures/auth.setup.ts`
  - `public` → `features/*/public.spec.ts`
  - `student` → `features/*/student.spec.ts`
  - `admin` → `features/*/admin.spec.ts`

## Consequences

- Agents and developers always know exactly where a flow, locator helper, or setup builder lives for any feature.
- Large features (such as `tryout/`) will hold longer `student.spec.ts` / `admin.spec.ts` files, organized with `test.describe` blocks — the same accepted trade-off as ADR 0003.
- Adding a new feature never requires inventing file names or updating `playwright.config.ts`.
