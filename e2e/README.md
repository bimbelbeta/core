# E2E tests (Playwright)

See [`docs/agents/testing.md`](../docs/agents/testing.md) for what belongs in E2E vs. API integration tests and oracles, and [`docs/adr/0004-fixed-file-names-per-e2e-feature.md`](../docs/adr/0004-fixed-file-names-per-e2e-feature.md) for the strict folder/file rules.

## Prerequisites

1. Install Chromium once (skip Firefox/WebKit to keep downloads fast):
   ```bash
   bunx playwright install chromium
   ```
2. Build packages and apps (Playwright runs the built server and web bundle, not dev mode):
   ```bash
   VITE_SERVER_URL=http://localhost:3001 bun run build
   ```
3. Have a throwaway Postgres database ready whose name contains `e2e` or `test` (for example `bimbelbeta_e2e`). `global-setup.ts` runs migrations and `packages/db/src/seed/index.ts` automatically.

## Running

```bash
E2E_DATABASE_URL="postgresql://postgres:password@localhost:6969/bimbelbeta_e2e" bun run test:e2e
```

Useful variants:

```bash
bun run test:e2e:ui                 # Interactive Playwright UI mode
bunx playwright test -c e2e/playwright.config.ts --project=student
bunx playwright test -c e2e/playwright.config.ts features/dashboard/student.spec.ts
bunx playwright show-report e2e/playwright-report
```

## Environment flags

- `E2E_DATABASE_URL` — target throwaway Postgres URL (falls back to `DATABASE_URL`).
- `E2E_WEB_URL` — defaults to `http://localhost:3000`.
- `E2E_SERVER_URL` — defaults to `http://localhost:3001`.
- `E2E_SKIP_DB_SETUP=1` — skip automatic migrate + seed (e.g. when re-running specs locally).
- `E2E_SKIP_WEBSERVER=1` — attach to already-running web/server processes.

## Structure

```text
e2e/
  playwright.config.ts       # Chromium-only config, projects matched by fixed file names
  global-setup.ts            # DB safety guard + migrate + deterministic seed
  tsconfig.json
  fixtures/
    accounts.ts              # Shared URLs, seeded UAT accounts, storageState paths
    api.ts                   # RPC calls and new student accounts for data.ts builders and specs
    auth.setup.ts            # Signs in via /api/auth/sign-in/email once per role
  features/
    <feature>/               # Matches packages/api/src/features/<feature>/
      public.spec.ts         # Unauthenticated flows (optional)
      student.spec.ts        # Student flows with storageState (optional)
      admin.spec.ts          # Admin/superadmin flows with storageState (optional)
      page.ts                # Page Object helpers / semantic locators (optional)
      data.ts                # API/DB precondition builders (optional)
```
