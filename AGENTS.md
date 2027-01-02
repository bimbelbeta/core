# Agent Guidelines — bimbelbeta

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues for `bimbelbeta/core`. See `docs/agents/issue-tracker.md`.

### Triage labels

Triage uses the five default labels. See `docs/agents/triage-labels.md`.

### Domain docs

This repo uses a single-context layout. See `docs/agents/domain.md`.

### Skills

### Workflow

- Custom hooks for reusable logic in `hooks/`
- Don't clear `.turbo` or cache dirs
- Read server data directly in each component with `useQuery` (TanStack Query caches it; no duplicate requests) and shared UI state with Zustand — pass only route params or local UI props, never `useQuery` data or fields derived from it (`data.id`, `data.deadline`, etc.)
- Keep code self-documenting — avoid routine comments; brief TL;DR comments are allowed for complex functions that humans need quick context for
- **CRITICAL**: Run `bun build:packages` after API route changes (packages/api/src/features/*) — regenerates type defs for web/server apps
- Run `bun lint:fix` and `bun check-types` when done

## Build Commands

```bash
bun lint              # Bun's linter (oxlint.config.ts) + bun fmt --check
bun lint:fix          # bun lint --fix + bun fmt
bun check-types       # Type check all (build packages first)
bun run build         # Build all packages + apps
bun build:packages    # Build packages only
bun db:push           # Push schema to DB
bun db:reset          # Reset DB + seed
bun db:seed           # Seed DB
bun test              # Run all tests
```

### TypeScript

- No explicit types when inferrable (bun lint enforced). Never `as something` annotation
- `as const` for literal types where needed

### Query Conventions

- `db.select()` for complex joins, aggregations, multi-table queries
- `db.query` (relational API) for simple nested-relation fetches (tree of related data)
- Batch updates: SQL `CASE` expressions for reorder/batch-update, not loops with individual UPDATEs

### API Layers

See `docs/adr/0001-feature-sliced-api-layers.md` and `docs/adr/0003-fixed-file-names-per-feature.md`.

- One folder per domain feature, following the tables it owns in `packages/db/src/schema` (tryout, attempts, ranking, and scoring are all `tryout/`). `lib/` is cross-cutting only
- A feature folder holds only the fixed file names in File Structure. One large file beats several sub-feature files
- **Repository**: the only layer that touches the DB. A factory bound to a client (`db` or a transaction), so a transaction is threaded by construction. Returns rows or `undefined`; never throws a domain error
- **Service**: holds the business rules that need I/O. Receives its repository as a dependency, throws the domain error
- **Domain** (`domain.ts`): types, constants, and pure functions for the feature. Never imports the database, oRPC, or a service, so tests and oracles load it without a database
- **Router handler**: the only layer that knows oRPC. Calls a service and holds no error handling
- Cross-feature: import another feature's repository or domain, never its service
- Middleware is router layer: may import repositories, never services, and holds no business rules

### Naming

- No one-letter identifiers. Exceptions: `i`/`j` loop or map indices, `_` for unused params, `T`/`K`/`V` generics. Sort comparators take `(left, right)`
- **Repository methods**: `action` + `Feature` + `By<Column>` in camelCase with `Id` (not `ID`): `getUserById`, `getUsers`, `getUserByUsername`, `createTryout`, `updateUser`, `deleteSubtest`, `countReferralCodes`
  - `get…` returns one row or `undefined`; `get…s` returns a list. Never `find*`/`list*`/`insert*`/`remove*`
  - Several filter columns: `getAttemptByTryoutIdAndUserId`. Audience or joined shape: `getProductsForAdmin`, `getTransactionWithProductByOrderId`
  - Keep verbs that name distinct SQL or domain behaviour, always with the feature noun: `lock…ForUpdate`, `upsert…`, `increment…`, `softDeleteProduct`, `grantUserPremium`, `finishAttempt`, `is…`
- **Repository factory**: `export function create<Feature>Repository(client: DbClient)`
- **Dependencies**: a repository is named after its type in camelCase (`UserRepository` → `userRepository`) everywhere it is injected, destructured, or bound to a transaction. A transaction callback reuses that name: `transaction(async (userRepository) => …)`
- **Services**: `export function create<Feature>Service({ userRepository, … }: <Feature>ServiceDependencies)`; methods are verb + noun (`getTryouts`, `createProduct`, `startTryout`), using `get` for reads
- Router handler names and contract keys follow the oRPC contract; renaming them is an API change
- **State unions**: `<Domain><Subject>State` tagged with `kind` using domain-specific names (`UniversityDialogState`, `QuestionAttachState`, `ReferralRedemptionState`); every variant is an object (`{ kind: "attaching" } | { kind: "failed"; error: unknown }`), paired with a descriptive state variable (`activeDialog`, `redemptionState`)
- **Maps & records**: `<value>By<Key>` (`attachStatusByQuestionId`, `draftByQuestionId`), never a singular noun for a `Record` or `Map`
- **Booleans**: `is…` / `has…` / `can…` / `should…` / `show…` (`isMobileMenuOpen`, `hasOpenedMobileMenu`, `isConfirmHostRequested`)
- **Props, options & search params**: `<ComponentName>Props`, `<Feature><Action>Options`, `<Route>SearchParams` (`PaginationSearchParams`, `TryoutSearchParams`). Spell out domain nouns (`currentState`, `redemptionResult`, `allowedValues`, `rawValue`, `previewedQuestionId`) instead of abbreviations (`prev`, `res`, `val`) or generic placeholders (`item`, `data`)

### Error Messages

- **Indonesian** for all user-facing errors, consistent across routers
- Arktype handles input validation at contract level; no ad-hoc `if` checks in handlers

### UI writing

Buttons are the verb and the thing ("Simpan perubahan", "Hapus tryout"), errors say what happened and how to fix it (no raw `error.message` or codes on screen), destructive confirmations name the thing and repeat the verb (no "Apakah Anda yakin?"), empty states say what goes here and offer the next step, toasts lead with the thing and a past-tense verb, Sentence case, numerals, no "mohon"/"silakan" in controls. Terms, names, and glossary rules (aligned with `GLOSSARY.md`: **Tryout availability**, **Tryout level**): `ux-writing.json`. Check with `node ~/.agents/skills/ux-writing/scripts/check-ux-writing.mjs apps packages`.

### Pagination

- **All list endpoints: cursor-based pagination**, `{ items, pageInfo }` response
- Use `buildIdCursorPage` / `parseIdCursor` from `@/lib/pagination/cursor`
- Fetch `limit + 1`, extra item → `hasNextPage`/`hasPreviousPage`

### Testing

- Never write unit tests after you write code.
- Highly prefer E2E tests as the sole testing mechanism. Use them to verify complex features work. At the end of E2E tests, produce a verifiable and repeatable artifact.
- If you must test a system in isolation, first write down all the ways it could fail, then write the code.

### File Structure

```
packages/api/src/features/
  feature-name/
    router.ts        # Member-facing handlers
    admin-router.ts  # Admin-facing handlers
    service.ts       # Business rules with I/O + wired singletons
    repository.ts    # DB access, client-bound factories, transaction helpers
    domain.ts        # Types, constants, pure functions
    integration.test.ts
    *.oracle.ts      # Named after the law it owns
    providers/       # One file per external vendor, each implementing a port from domain.ts
packages/api/src/routers/
  index.ts           # appRouter exports
packages/db/src/schema/
  feature-name.ts    # Schema defs
apps/web/src/components/ui/
  component-name.tsx # shadcn component
apps/web/src/routes/
  _auth/             # Auth layout
  _authenticated/    # Protected routes
  -components/       # Shared route components
```

<!-- BEGIN @tanstack/oracles (template 4) -->

## Oracle tests

This repository tests its design with `@tanstack/oracles`. An oracle
captures the code's design as laws and enforces them against an independent
model. Work oracle first, production second.

**Who owns what.** The laws belong to the people who maintain this
repository: what the code promises, the authority for each promise, and its
limits. Propose a law, but do not adopt or change one without their
approval. The production code that the oracles own is yours. Whenever you
change it, do a good job, not a minimal or lazy one: the fast, small,
elegant version, as an optimizing compiler for the oracle would write it.
Anything that keeps every oracle passing is allowed, so a big refactor is
fine when it makes the code better; the oracle is the review. Keep it in
proportion to the task: improve the code the work touches, and when you see
a larger win elsewhere, offer it instead of turning the task into a long
optimization project.

**How the work goes.**

- **Probe first.** Before you propose anything, call the real code with
  small scripts and show what they print. Every law and every finding comes
  with a probe that can be rerun.
- **Propose the laws, then build only the approved ones.** Each law is a
  "For every …" sentence with where its promise is written: the docs, a
  test, or a maintainer's decision. A question nobody has decided is fine:
  state it as a limit.
- **Red first, like TDD, but the oracle goes red.** A bug becomes a law and
  a history that fail on the unchanged code. Then fix production at once,
  and show the run going green.
- **Never weaken or quarantine an oracle:** no skip, no `test.fails`, no
  loosened expectation, no switch that turns a check off.
- **Build the strongest model the laws need.** Compare every observable
  result they speak about. The model states the rule a user relies on,
  never the code's algorithm, even when the docs describe that algorithm.
  Give each law a calibration: a wrong answer the check must reject.
- **Run the oracles only through the gap check, never Vitest alone.** It
  prints each test file's result first, then each gap as it is judged, and
  ends with one `oracle-gaps: done` line. A run
  can take minutes: start it in the background with output to a log at a
  path of its own (never a fixed path under `/tmp`), and read the new lines
  every few seconds, acting on a failure first. Stop a
  run only by the process ID you recorded, never by name.
- **Green is not done.** A gap is a change to the owned code that no law
  notices. There are no equivalent mutants: never call one equivalent.
  Widen the histories or the check until the oracle sees it, and keep going
  until a bug or a design question turns up.
- **Report classes of bugs:** the rule broken, and the measured share of
  generated inputs that break it. Never call one minor.

**Skills.**

- To explore an area of the code (or the whole repository), find where an
  oracle would help, or propose a new one, read
  `node_modules/@tanstack/oracles/skills/oracles-explore/SKILL.md` in full
  and follow it.
- Before you create or change an oracle, or change production code that an
  oracle owns, read `node_modules/@tanstack/oracles/skills/oracles-design/SKILL.md`
  in full and follow it.
- Before you review oracle work, read
  `node_modules/@tanstack/oracles/skills/oracles-review/SKILL.md` in full.
- Before you act on review findings, read
  `node_modules/@tanstack/oracles/skills/oracles-evaluate-review/SKILL.md` in
  full.
- Lint: not available here (`@typescript-eslint/parser` does not yet support TypeScript 7, and this repository uses `bun lint` rather than ESLint).
- Typecheck each oracle file after you edit it (Vitest strips types without
  checking them).
- Oracle files: `packages/api/src/**/*.oracle.ts`. Gap check: `bunx oracle-gaps --package packages/api --config vitest.oracle.config.ts --seed 1 --source src/features/tryout/domain.ts` (only the last `--source` is used).

<!-- END @tanstack/oracles -->

## Lessons

- When proposing how apps consume workspace package types, keep the packages build-first (apps read `dist/*.d.ts`); never point `types` at `src`, because nested oRPC router types make the editor LSP slow as the project grows.
- When animating a sliding or shrinking container, keep its content at full width and stationary and let the moving edge cover it (see `components/ui/sidebar/shell.tsx`); never resize, hide, or re-pad the content while the container moves.
- When giving feedback on an action, show it where the user is already looking, never in a toast: `useDone` with `Button`'s `isDone` for success, `ActionError` beside the control (in a dialog, its footer) for failure, `saveStatusMeta` for in-place saves, and the changed row or page when that already shows the result.
