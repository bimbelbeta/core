# Patch Notes

This document contains incremental updates, patch logs, and developer instructions for deployment and codebase maintenance.

---

## In-process Scheduled Jobs and Compiled Server

### Goal

Ship the API as one compiled Bun binary and run the scheduled jobs inside it, so production no longer depends on a Coolify scheduled task. This supersedes the "Scheduled Jobs" section below.

### Action Required for Developers / Admins

After the first deploy of this change, delete the `scheduled-jobs` task (`mfuhmnlo5cunqrozeyn6u6q7`) on the **api** application. The image no longer contains `cron.js`, so the task only produces failed runs:

```bash
coolify app task delete hd4fnowsbqiopn52b4nkz5lh mfuhmnlo5cunqrozeyn6u6q7
```

### Code Changes & Logic

- **Scheduler**: `apps/server/src/index.ts` registers `Bun.cron("*/5 * * * *")`, which runs `runScheduledJobs()` and logs its counts with a `[cron]` prefix. A run where an attempt fails to finalize logs at error level and names the attempt ids; this replaces the red Coolify run the old task produced by exiting non-zero. Bun never overlaps two runs. An error is logged rather than thrown, because a rejected run would stop the whole server; the next run retries. The jobs run only while the server runs, as before.
- **Database pool**: `packages/db` logs pool errors with a `[db pool]` prefix. An idle connection that drops, for example when Postgres restarts, used to emit an unhandled error that exited the server; the pool now replaces it on the next query.
- **Binary**: `bun run build` in `apps/server` compiles `dist/server`, a standalone executable with ESM bytecode. The runtime image is plain Alpine with `libstdc++` and `libgcc`, and runs `./server` with the migrations beside it.
- **Removed**: `apps/server/src/cron.ts`, the `cron` script, and the unused `Dockerfile.prune`.

---

## Username Column

### Goal

Separate the login handle from the display name. `user.name` was both, so username login failed for any name with a capital letter (the lookup lowercases, the stored name did not), and two members with the same name, including two Google sign-ups, could not both register.

### Action Required for Developers / Admins

None. Migration `20261214111042_user_username_column` runs on server start. It drops the unique constraint on `name`, adds a unique `username` column, and backfills it with the lowercased, trimmed name for members with a password account, where that name is 3–30 letters, digits or spaces. Google-only members get no username, since they have no password to sign in with. When several names collide, the one stored exactly in lowercase (the only one that could log in by username before) keeps the username, then the oldest. Members left without a username sign in by email or Google; the login page tells them so when a username sign-in fails.

### Code Changes & Logic

- **Schema**: a `username` column; `name` is a plain display name again, and the plugin's `displayUsername` field is turned off because `name` already serves as the display name. This supersedes the "Direct Login with Name and Password" section below.
- **Sign-up**: a `databaseHooks.user.create.before` hook in `packages/auth` sets `username` to the lowercased name on email/password sign-up when the name is a valid, unused username. Google sign-ups get no username. A name that is invalid or taken just means no username; registration still succeeds. The one exception is two sign-ups with the same name at the same instant: the second fails on the unique constraint and succeeds on retry, without a username.

---

## Scheduled Jobs

### Goal

Move work that used to happen only when a member happened to open the app onto a timer: finalizing tryout attempts past their deadline, revoking lapsed premium, and failing stale pending payments.

### Action Required for Developers / Admins

The task exists on the **api** application (`hd4fnowsbqiopn52b4nkz5lh`) as `scheduled-jobs` (`mfuhmnlo5cunqrozeyn6u6q7`):

- Command: `bun ./cron.js`
- Frequency: `*/5 * * * *`
- Timeout: 300s

It is **disabled** until an image containing `cron.js` is deployed; the currently running image predates this change, so enabling it now only produces failed runs. Enable it after the first deploy that includes this change:

```bash
coolify app task update hd4fnowsbqiopn52b4nkz5lh mfuhmnlo5cunqrozeyn6u6q7 --enabled=true
```

It runs inside the running container from `/app`, where the server image places `cron.js` next to `index.js`. Nothing runs while the container is stopped. The task exits non-zero when an attempt fails to finalize, so a red run in Coolify means the sweep could not finish every attempt; the log names the attempt ids.

Locally: `cd apps/server && bun run cron`.

### Code Changes & Logic

- **Entrypoint**: `apps/server/src/cron.ts` runs `runScheduledJobs()` once and exits. It is built as a second Bun entrypoint, so no long-running scheduler lives inside the API process and a crash cannot take the server down with it.
- **Composition**: `packages/api/src/cron.ts` wires the three jobs and returns counts. Each job stays in its own feature: `submitService.sweepExpiredAttempts`, `userRepository.revokeExpiredPremium`, `transactionRepository.failExpiredPending`.
- **Expired attempts**: the sweep takes up to 200 `ongoing` attempts whose `deadline` has passed, oldest first, and finalizes each one with the same scoring path a member's read used to trigger. A failure on one attempt is recorded and the sweep continues; the rest are picked up on the next run. The read-time finalize stays as a fallback for the window between a deadline passing and the next sweep.
- **Subtest attempts**: `finishAttempt` now also closes any `ongoing` subtest attempt of that attempt. Previously a finished attempt could keep an `ongoing` subtest, which blocked `tryout.review` for it. This applies to every submit path, not only the sweep.
- **Premium**: `isPremium` is cleared where `premiumExpiresAt` has passed. The per-request lazy revoke in the auth middleware stays, so a lapsed session never sees premium content regardless of sweep timing.
- **Stale payments**: `pending` transactions past `expiresAt` become `failed` with `payment_expired`. This only covers notifications that never arrived; a real Midtrans `expire` notification still moves the order through the normal processor.

---

## Payment Provider Layer

### Goal

Keep provider-specific payment behaviour in one adapter so adding a provider does not touch business rules.

### Action Required for Developers / Admins

`VITE_PAYMENTS_ENABLED` is a build-time switch, not a runtime one. Set it to `true` as a repository variable so the web image is built with payments enabled; leaving it unset ships the "Segera Hadir" buttons. It and `VITE_MIDTRANS_CLIENT_KEY` are allow-listed on the `build` task in `turbo.json`, which is also what makes them part of the cache key — without that entry Turbo strips them and a cached payments-disabled build is replayed.

**Update the Midtrans notification URL before deploying.** Nothing in the repository configures it; it lives in the Midtrans dashboard. The path gained a provider segment:

- Old: `https://<server-host>/api-reference/transactions/notification`
- New: `https://<server-host>/api-reference/transactions/notification/midtrans`

If the dashboard keeps the old URL, every notification 404s, orders stay `pending`, and no premium time or credits are granted.

`MIDTRANS_SERVER_KEY` is now required. Webhook verification fails instead of accepting signatures computed against an empty key. `MIDTRANS_CLIENT_KEY` is no longer read on the server at all; the checkout call authenticates with the server key alone. Remove it from the API host if it is set, and pass the web client key as the `VITE_MIDTRANS_CLIENT_KEY` build arg (it is inlined at build time, so a runtime env var is not enough; it was previously named without the prefix and never reached the browser).

### Code Changes & Logic

- **Providers**: `packages/api/src/lib/transactions/providers/midtrans.ts` owns checkout creation, signature verification, and status fetching. It maps Midtrans statuses to `paid`, `pending`, `failed`, or `unknown`, and maps provider failures to internal codes (`INVALID_PAYLOAD`, `PROVIDER_UNAVAILABLE`, `PROVIDER_REJECTED`, `CONFIGURATION_ERROR`).
- **Composition**: `packages/api/src/lib/transactions/composition.ts` is the only API runtime module that names a provider. _Adding_ a provider costs one adapter, one contract route, one procedure reusing the same error mapping, and composition wiring — the mapping is transport glue and stays at the boundary. _Running two at once_ is a different job: webhooks are already per-provider, but checkout is a single active provider, so `subscribe` would need a client-visible provider selector.
- **Replay**: the success transition claims the order with `paid_at IS NULL`, so a repeated or concurrent notification cannot grant benefits twice.
- **Transaction facts**: the row records `provider` (which gateway owns the order, so a second adapter is routable), `providerTransactionId`, `amountPaid`, `paymentMethod`, and `expiresAt`. `amountPaid` is the amount the gateway reports for the order, which for Midtrans always equals `grossAmount`; the check that refuses a mismatched amount is therefore a tripwire for a bug in our own order creation, not protection against a wrong settlement.
- **Failure reasons**: a failed payment stores a provider-agnostic code on the transaction and `transaction.status` returns it as `failureCode`. Codes are `insufficient_balance`, `limit_exceeded`, `card_declined`, `fraud_rejected`, `payment_expired`, `payment_cancelled`, `provider_error`, `unknown`. Midtrans publishes no failure-code enumeration, so the adapter maps `deny`/`cancel`/`expire` directly and treats `status_message` and `channel_response_message` as best-effort hints. The provider's own message is stored as `failureDetail` so nothing is lost when the code falls back to `unknown`. The user-facing copy is a frontend concern and is not implemented yet.
- **Contracts**: `subscribe` returns `provider` and an optional `token`; clients fall back to `redirectUrl` when no token is returned.
- **Renewal**: `subscribe` and `transaction.status` now run the expired-premium check, and the premium page treats a lapsed session as non-premium, so a lapsed member can buy again instead of being told they already are one.
- **Access codes**: sending a code together with `useCredit` now uses the credit alone, where it previously consumed both the credit and a code use.
- **Return URL**: `CheckoutInput` carries a provider-neutral `returnUrl`, which the Midtrans adapter maps to its `finish`, `error`, and `pending` callbacks. It points at `/premium`, so a redirect-based payment returns to the pricing page.

---

## Direct Login with Username or Email

### Goal

Allow users to log in using either their **Username** or **Email** address alongside their password. The login field now accepts both, and the appropriate Better-Auth sign-in method is dispatched based on the input.

### Code Changes & Logic

#### 1. Login UI Form

- **File**: `core/apps/web/src/routes/_auth/login.tsx`
- **Changes**:
  - Renamed form field from `name` to `identifier`; label updated to `"Username/Email"`.
  - Added `autoComplete="username"` to the input for browser autocomplete compatibility.
  - Extracted the shared post-login navigation logic into a local `onSignInSuccess` helper (DRY — was duplicated in both sign-in paths).
  - `onSubmit` now checks if `value.identifier` contains `"@"`:
    - **Contains `@`** → calls `authClient.signIn.email` (email-based sign-in).
    - **Does not contain `@`** → calls `authClient.signIn.username` (username/`name`-based sign-in).
  - The old commented-out email-only block has been removed and replaced with this clean dual-path implementation.
  - All other UI, error handling, Google sign-in, and register link logic are **unchanged**.

#### 2. Backend / Auth Client

- **No changes required.**
  - `packages/auth/src/index.ts` already had both `emailAndPassword` and `username` (mapped to `name` column) plugins enabled.
  - `apps/web/src/lib/auth-client.ts` already had `usernameClient()` registered on the client.

---

## Direct Login with Name and Password (No Email)

### Goal

Enforce login using purely the `name` column as a username (no email required for user sign-in) utilizing Better-Auth's `username` plugin.

### Action Required for Developers / Admins

> [!IMPORTANT]
>
> - The Drizzle schema (`core/packages/db/src/schema/auth.ts`) has been updated to mark `name` as `.unique()`.
> - **Since the live database does not enforce unique constraints on the `name` column, developers/administrators must manually add a unique constraint/index to the `name` column of the `user` table on the live database** (or execute a safe schema migration to apply it) before deploying this patch.
> - Do **NOT** run database resets (`db:reset`) or destructive migrations on production data.

### Code Changes & Logic

#### 1. Database Schema

- **File**: `core/packages/db/src/schema/auth.ts`
- **Change**: Added `.unique()` to the `name` column on the `user` table.
- **Logic**: Enforces unique username mapping for all registered users.

#### 2. Better-Auth Server Configuration

- **File**: `core/packages/auth/src/index.ts`
- **Change**: Registered the `username` plugin and mapped both `username` and `displayUsername` fields to the existing `name` column:

  ```typescript
  plugins: [
      username({
          schema: {
              user: {
                  fields: {
                      username: "name",
                      displayUsername: "name",
                  },
              },
          },
      }),
  ],
  ```

#### 3. Better-Auth Client Configuration

- **File**: `core/apps/web/src/lib/auth-client.ts`
- **Change**: Added `usernameClient` plugin to the client-side `plugins` array.
- **Logic**: Grants client-side capability to call `authClient.signIn.username`.

#### 4. Login UI Form

- **File**: `core/apps/web/src/routes/_auth/login.tsx`
- **Change**:
  - Adjusted form state and validation schemas to target `name` instead of `email`.
  - Configured form submission to call `authClient.signIn.username` using the `name` field value.
  - Commented out the old email input field and its sign-in method for safety and easy rollback.

---

## Bulk Delete User Management

### Goal

Allow super admins to select multiple users in the dashboard and delete them at once, similar to the functionality available on the questions page.

### Code Changes & Logic

#### 1. Backend API (oRPC Contract & Router)

- **Files**:
  - `core/packages/contract/src/definitions/admin/users.contract.ts`
  - `core/packages/api/src/routers/admin/users.ts`
- **Change**: Added the `deleteBatch` endpoint that accepts an array of `userIds`.
- **Logic**: Utilizes a Drizzle query with `inArray(user.id, input.userIds)` to execute a bulk delete operation on the `user` table.

#### 2. Frontend Admin UI

- **File**: `core/apps/web/src/routes/admin/_superadmin/users/index.tsx`
- **Change**:
  - Implemented a checkbox column within the TanStack-based data table, enabling "Select All" and individual row selection.
  - Added the `AdminTableBulkActions` bar that conditionally renders when one or more users are selected.
  - Integrated an `AlertDialog` for deletion confirmation to prevent accidental removals.
  - Hooked up the `deleteBatch` mutation to the UI to execute the API call and immediately trigger a refetch of the users list on success.

---

## Referral Code System

### Goal

Implement a complete Referral Code system that allows superadmins to create and manage codes, and authenticated users to redeem them for time-limited Premium access. Redemption is atomic (database transaction + row-level lock) to prevent race conditions.

### Action Required for Developers / Admins

> [!IMPORTANT]
> This patch adds two new tables to the database: `referral_code` and `referral_usage`.
> **The schema has already been pushed to the local dev database via `bun db:push`.**
> For the **live/production database**, one of the following must be run:
>
> - `bun db:push` — if the database is accessible from dev machine and you are comfortable with non-migration-file approach (same as all previous patches in this project).
> - Or manually execute the two `CREATE TABLE` statements from the generated migration.
>   **Do NOT run `bun db:reset`** — this will wipe all production data.

> [!TIP]
> The two new tables are lightweight and additive — they reference the existing `user` table via foreign keys with `ON DELETE CASCADE` / `ON DELETE SET NULL`. No existing tables are altered.

### Code Changes & Logic

#### 1. Database Schema

- **File**: `core/packages/db/src/schema/referral.ts` **[NEW]**
- **Change**: Two new Drizzle schema tables:
  - `referral_code` — stores code metadata: `id`, `code` (unique, alphanumeric), `status`, `usageCount`, `maxUsages` (nullable = unlimited), `validUntil` (nullable), `premiumDays`, `createdAt`, `updatedAt`, `createdBy`.
  - `referral_usage` — audit log of which user redeemed which code. Has a **composite unique constraint** on `(userId, referralCodeId)` as a database-level race condition defense against duplicate redemptions.
- **File**: `core/packages/db/src/index.ts` **[MODIFIED]**
- **Change**: Registered both new tables in the Drizzle db schema object.

#### 2. API Contracts

- **File**: `core/packages/contract/src/definitions/admin/referral.contract.ts` **[NEW]**
- **Change**: Admin oRPC contracts: `list`, `create`, `updateStatus`, `bulkDeactivate`, `getUsages`.
  - Code inputs enforce alphanumeric-only via Arktype regex with auto-uppercase.
- **File**: `core/packages/contract/src/definitions/referral.contract.ts` **[NEW]**
- **Change**: Public `redeemReferral` contract for authenticated users. Input auto-uppercased.
- **File**: `core/packages/contract/src/definitions/admin/index.ts` **[MODIFIED]**
- **Change**: Mounted `adminReferralContract` on the admin contract.
- **File**: `core/packages/contract/src/index.ts` **[MODIFIED]**
- **Change**: Mounted `referralContract` on the root contract.

#### 3. Backend API Logic

- **File**: `core/packages/api/src/routers/admin/referral.ts` **[NEW]**
- **Change**: Superadmin CRUD router:
  - `list` — cursor-paginated, searchable, filterable by status.
  - `create` — validates alphanumeric uniqueness; auto-generates codes with `PREM` prefix + 6 random alphanumeric chars if no code provided.
  - `updateStatus` — toggle active/inactive on a single code.
  - `bulkDeactivate` — batch set `status = false` for selected codes.
  - `getUsages` — paginated join of `referralUsage` + `user` table for a specific code, returning usage details.
- **File**: `core/packages/api/src/routers/referral.ts` **[NEW]**
- **Change**: Authenticated `redeem` endpoint inside `db.transaction()`:
  1. Uppercases input code.
  2. Acquires **row-level lock** (`SELECT ... FOR UPDATE`) on the `referralCode` row.
  3. Validates: code exists, `status = true`, `validUntil` not expired.
  4. Validates: `maxUsages` is `null` (unlimited) OR `usageCount < maxUsages`.
  5. Checks: user has not already redeemed this code (via `referralUsage` lookup).
  6. Inserts audit record into `referralUsage` (DB unique constraint catches any concurrent race).
  7. Increments `usageCount` atomically.
  8. **Accumulates** premium: if user already has active future premium, extends from that date; otherwise starts from today.
- **File**: `core/packages/api/src/routers/admin/index.ts` **[MODIFIED]**
- **File**: `core/packages/api/src/routers/index.ts` **[MODIFIED]**
- **Change**: Both index files mount the respective new routers.

#### 4. Frontend — Admin

- **File**: `core/apps/web/src/components/admin/app-sidebar.tsx` **[MODIFIED]**
- **Change**: Added "Referral Codes" nav link (superadmin-only) pointing to `/admin/referrals`.
- **File**: `core/apps/web/src/routes/admin/_superadmin/referrals/index.tsx` **[NEW]**
- **Change**: Admin management page for referral codes matching the `/admin/users` layout:
  - Data table with columns: Status, Code, Usage/Max, Valid Until, Premium Days, Actions.
  - "+ Buat Kode Referal" button opens a modal; code input enforces alphanumeric-only (auto-uppercase), `maxUsages` defaults to empty = unlimited.
  - Per-row toggle active/inactive button; arrow button links to detail page.
  - Bulk deactivate with checkbox selection + AlertDialog confirmation.
- **File**: `core/apps/web/src/routes/admin/_superadmin/referrals/$codeId.tsx` **[NEW]**
- **Change**: Detail page showing:
  - Code metadata card (status, usage count, premium days, validity).
  - Summary card (total claimants, active premium count).
  - Table of all users who claimed the code (Name → links to user detail, Email, Premium status, Premium expiry, Claimed at).

#### 5. Frontend — User

- **File**: `core/apps/web/src/routes/_authenticated/premium.tsx` **[MODIFIED]**
- **Change**: Added `<ReferralSection />` component at the bottom of the premium page:
  - Styled card: "Punya kode referal?" with a monospace, auto-uppercase, alphanumeric-only text input.
  - Submit button disables and shows spinner during the API call (anti-spam).
  - Inline client-side validation rejects non-alphanumeric codes before hitting the API.
  - Server error messages surface via `sonner` toast (all in Indonesian: "Kode tidak ditemukan / salah", "Kode sudah kedaluwarsa", "Kuota kode sudah habis", "Anda sudah pernah menggunakan kode ini").
  - On success: opens a success `Dialog` showing the new premium expiry date in Indonesian locale.

### Known Limitations

> [!WARNING]
> Due to the current session caching mechanism, after a user successfully redeems a referral code, the frontend state might not immediately unlock premium content on the current page. The user must **reload the page** for the new premium status to be reflected in the UI. This should be communicated to the user or handled gracefully in a future patch.

---

## Tryout Timer UI Glitch Fix

### Goal

Fix a visual bug where the Tryout subtest timer would flash `00:00:00` and display the "Lanjut" button for 1 second upon loading before displaying the correct remaining time and the "Mulai" button.

### Code Changes & Logic

- **File**: `core/apps/web/src/routes/_authenticated/tryout/-hooks/use-countdown.ts`
- **Change**: Added an immediate `setCountDown(Math.max(countDownDate - Date.now(), 0));` call inside the `useEffect` hook.
- **Logic**: The previous implementation relied solely on `setInterval`, causing the React state to hold a stale initialization value (24 hours placeholder) for 1 full second before the first tick. The exact 24-hour placeholder caused modulo arithmetic to yield `"00:00:00"`, tricking the UI into an expired state. The immediate state update perfectly syncs the UI with the fetched deadline on mount.

---

## Fixed Default Password on Registration

### Goal

Simplify the registration UX by automatically assigning a fixed password (`"BimbelBeta"`) to every new account. Users no longer need to input or remember a password during sign-up — they always log in with `"BimbelBeta"`.

### Code Changes & Logic

#### 1. Registration Form — Submit Handler

- **File**: `core/apps/web/src/routes/_auth/register.tsx`
- **Change**: In the `onSubmit` handler, the `password` field passed to `authClient.signUp.email` is now hardcoded to `"BimbelBeta"` instead of reading from `value.password`.

#### 2. Registration Form — Validation Schema

- **File**: `core/apps/web/src/routes/_auth/register.tsx`
- **Change**: The `password` validator rule (`type("string >= 8")`) in the Arktype `onSubmit` schema is commented out. This prevents the form from blocking submission due to an empty hidden field.

#### 3. Registration Form — UI Fields Hidden

- **File**: `core/apps/web/src/routes/_auth/register.tsx`
- **Change**: The `<form.Field name="password">` and `<form.Field name="confirm_password">` JSX blocks are **commented out** (not deleted) so they can be restored easily. The `defaultValues` for `password` and `confirm_password` remain in the form state as-is.

### No Backend Changes Required

> [!NOTE]
>
> > Better-Auth's `signUp.email` still receives a valid password (`"BimbelBeta"`). No changes to `packages/auth`, contracts, or any API router were needed. The login flow (Section 3.2) is untouched — users log in with their Username/Email and the fixed password `"BimbelBeta"`.

---

## Tryout Title Display in Frontend (3.8)

### Goal

Display the tryout name (as set by the admin) in the header area of the tryout page, above the subtest card. Fills the blank space that was previously empty.

### Code Changes & Logic

#### 1. Tryout Page Layout

- **File**: `core/apps/web/src/routes/_authenticated/tryout/$tryoutId.tsx`
- **Change**: The back button container in `view === "greeting"` was changed from a `flex items-center` row into a `flex flex-col gap-1` column. A `<h1>` tag rendering `data.title` was added below the back button.
- **Why no API change needed**: The `orpc.tryout.find` endpoint already spreads `...tryoutData` which includes `title` from the `tryout` table. The `title` field was already present in `TryoutSchema` used by the contract output — it simply wasn't being rendered.

### No Backend Changes Required

> [!NOTE]
> The `title` field was already returned by the existing `orpc.tryout.find` query. No changes to API, contracts, or database were needed.

---

## Uncensor Tryout Access Code in Admin Panel (3.9)

### Goal

Make access codes fully readable in the admin Tryout settings page (instead of showing masked codes like `TEST*****`), and add a copy button for convenience.

### Code Changes & Logic

#### 1. Backend — Stop Masking on Creation

- **File**: `core/packages/api/src/routers/admin/tryout/index.ts`
- **Change**: In the `createAccessCode` handler, changed `codePreview: maskCode(plainCode)` to `codePreview: plainCode`. The full plain code is now stored in the `codePreview` column at creation time.
- **Why**: The DB schema only stores `codeHash` (for lookup) and `codePreview` (display-only). There is no separate plain-code column. The cleanest solution without a DB migration is to store the full code in `codePreview` directly.

#### 2. Frontend — Monospace Display + Copy Button

- **File**: `core/apps/web/src/routes/admin/tryouts/$tryoutId/-components/tryout-settings-tab.tsx`
- **Change**:
  - Changed the code display from `<p className="text-muted-foreground text-xs">` to a `<div className="flex items-center gap-1">` containing a `<p className="font-mono text-xs">` for the code and a `<button>` with `CopyIcon` that calls `navigator.clipboard.writeText()` and shows a toast on success.
  - Added `CopyIcon` to the `@phosphor-icons/react` import.

### Important Note for Existing Codes

> [!WARNING]
> Codes created **before** this patch will still display their old masked value (e.g., `TEST*****`) since the masking happened at insert time. Only **newly created** codes will show the full plain code. Old codes can be deactivated and recreated to show the full code.

---

## Allow Space in Username for Login (3.10)

### Goal

Fix the `422 Unprocessable Content` error that occurred when users with spaces in their name (e.g., "Pelangi Jingga") tried to log in via username. Better-Auth's username plugin blocked spaces by default.

### Code Changes & Logic

#### 1. Auth Configuration — Custom Username Validator

- **File**: `core/packages/auth/src/index.ts`
- **Change**: Added `usernameValidator: (value) => /^[a-zA-Z0-9 ]+$/.test(value.trim())` to the `username()` plugin options.
- **Logic**: This regex permits letters, numbers, and spaces (the most common character in Indonesian names). `.trim()` is applied before testing to handle any leading/trailing spaces cleanly, without rejecting the username.

### No Frontend Changes Required

> [!NOTE]
> The login form's sign-in flow (`authClient.signIn.username`) was already correct. The 422 was purely a server-side validation rejection from the username plugin. Fixing the validator on the auth config resolves the issue end-to-end.

---

## Split Tryout Landing Page by Level (TKA / UTBK)

### Goal

Split the public tryout landing page into two level variants so users can switch between **TKA** and **UTBK** from the same screen. UTBK keeps the current behavior and layout, while TKA uses the same page structure without the Passing Grade tab.

### Code Changes & Logic

#### 1. Tryout Landing Page

- **File**: `core/apps/web/src/routes/_authenticated/tryout/index.tsx`
- **Change**:
  - Added a top-level level selector above the hero banner with two buttons: `TKA` and `UTBK`.
  - Added a `level` search param so the chosen variant persists through refresh and navigation.
  - Extracted the hero text into a level config so the banner can change copy per variant.
  - Kept UTBK's three tabs unchanged: `Guideline`, `Passing Grade`, and `Hasil TryOut`.
  - Hid the `Passing Grade` tab and component entirely when `level=tka`.
  - Reset level switching to the default tab for the chosen level so TKA cannot inherit an invalid UTBK tab state.

### Behavior Notes

- UTBK remains visually and functionally the same as before.
- TKA reuses the same landing-page structure and CTA area, but only shows `Guideline` and `Hasil TryOut`.
- No backend, contract, or database changes were needed for this update.

---

## Published Tryout Visibility on Student Dashboard

### Goal

Make every Try Out with status `published` visible on the student dashboard so siswa can choose a specific TO by title and category before entering the code.

### Code Changes & Logic

#### 1. Tryout List Contract and API

- **Files**:
  - `core/packages/contract/src/definitions/tryout.contract.ts`
  - `core/packages/api/src/routers/tryout/index.ts`
- **Change**: The tryout list response now includes `category` in addition to the existing title and scheduling fields.
- **Logic**: The student-facing `tryout.list` endpoint already filters by `status = published`; the response now carries enough metadata for the dashboard to render title + category cards.

#### 2. Student Tryout Dashboard

- **File**: `core/apps/web/src/routes/_authenticated/tryout/-components/results-activity.tsx`
- **Change**:
  - Added a published-tryout section below the existing result history block.
  - Each card shows the Try Out title and category, plus a start button that reuses the existing access-code flow.
  - Added a loading skeleton and an empty state for when no published TO is available.

#### 3. Tryout Start Dialog

- **File**: `core/apps/web/src/routes/_authenticated/tryout/-components/tryout-start-confirmation.tsx`
- **Change**: The dialog now accepts an optional `tryoutId`, so the same access-code / premium / credit logic can be used for a specific selected TO instead of only the featured one.

### Notes

- The existing featured tryout flow is preserved.
- No database schema changes were needed.

---

## Tryout Guideline Category Filter Fix

### Goal

Fix the 500/output validation issue on the Tryout dashboard after introducing level-based filtering, so published tryouts render correctly under the active level tab.

### Code Changes & Logic

#### 1. Featured Tryout API Output

- **File**: `core/packages/api/src/routers/tryout/index.ts`
- **Change**: Added `category` to the `featured` tryout query output so the response matches the contract and can be consumed safely by the guideline card and level-aware filtering.

#### 2. Tryout List Contract

- **File**: `core/packages/contract/src/definitions/tryout.contract.ts`
- **Change**: The list item schema already includes `category`, keeping the published tryout response consistent for student-facing filtering.

#### 3. Student Tryout Guideline Page

- **File**: `core/apps/web/src/routes/_authenticated/tryout/-components/guideline-activity.tsx`
- **Change**: Published tryouts are now filtered by active level:
  - `TKA` shows only `SD`, `SMP`, and `SMA`
  - `UTBK` shows only `UTBK`
- **Logic**: The TO list is still pulled from the existing published tryout endpoint, but the page now narrows the visible cards based on the selected top-level tab.

## Deploy order: migrations must run before the app

This patch moves every table and enum from `public` into the `app` schema. Old app code queries `public`, new app code queries `app`, so the database and the running image must not be out of step.

`build.yml` now runs the migration as its first job and both image builds depend on it, so nothing ships while the schema is behind. The job only installs and migrates when the push actually touched `packages/db/src/migrations`; API-only pushes skip straight to building.

Production's `drizzle.__drizzle_migrations` already records the first two migrations, so `migrate` starts at the third. Do not run `drizzle-kit push` against production: it would create empty tables in `app` and leave the real data in `public`, and the app would boot with no users and no error.
