# Fixed file names per feature

ADR 0001 sliced the API into feature folders, but the larger features then split each layer by sub-feature: `tryout/` held six services (`admin.service.ts`, `read.service.ts`, `submit.service.ts`, …), five repositories, and loose helper files (`scoring.ts`, `timeline.ts`, `availability.ts`, `question-utils.ts`), and `transaction/` added `composition.ts`, `processor.ts`, `benefits.ts`, `failures.ts`, and `types.ts`. Finding code meant memorizing each feature's private file names. We decided that every feature folder uses the same fixed file names, and that features follow the database schema module that owns their tables.

## Considered Options

- **Keep sub-feature files.** Small files, but every folder has its own vocabulary, and a reader has to learn it before navigating.
- **Split large features into new folders** (`attempt/`, `ranking/`, `scoring/`, `access-code/`). Fixed names inside each, but the folders no longer match the tables: ranking, scoring, and attempts all live in the tryout schema.
- **One feature per schema module, fixed file names inside** (chosen). Large files are accepted in exchange for knowing where everything lives.

## Rules

- A feature folder contains only `router.ts`, `admin-router.ts`, `service.ts`, `repository.ts`, `domain.ts`, their tests (`service.test.ts`, `domain.test.ts`, `integration.test.ts`), `*.oracle.ts` files, and a `providers/` folder.
- A feature follows the tables it owns in `packages/db/src/schema`. Several factories may share one file (`createTryoutRepository`, `createScoringRepository`); they are sections of the feature, not files.
- `domain.ts` holds types, constants, and pure functions. It never imports the database, oRPC, or a service, so unit tests and oracles load it without a database. Business rules that need I/O stay in `service.ts`.
- Transaction helpers (`runInTransaction`) live in `repository.ts`; the wired singletons that used to sit in `composition.ts` live at the bottom of `service.ts`.
- External vendors live in `providers/<vendor>.ts`, each implementing a port declared in `domain.ts` (`PaymentProvider`). Services depend on the port, never on a vendor's types, and `service.ts` picks the vendor in one place.
- Oracle files keep one law block each and are named after the law they own (`scoring.oracle.ts`, `timeline.oracle.ts`), because the law block is the file's opening comment.

## Consequences

- A feature may import another feature's `domain.ts` as well as its repository; never its service.
- Integration tests for a feature live in one file, with each former scenario file wrapped in its own `describe` so hooks keep their scope.
- The oracle gap check covers a feature's owned code in one run: `--source src/features/tryout/domain.ts`.
