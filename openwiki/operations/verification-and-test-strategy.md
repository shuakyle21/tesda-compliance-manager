---
type: operations-reference
title: Verification and Test Strategy — What the Checks Prove and the Outstanding RLS Gap
description: The four-step verification loop and what only each stage catches, the manifest limits of the 31 unit specs and the single Playwright spec, the Node 22 rolldown startup trap, the review-only invariants nothing automates, and why a mock-heavy suite can never catch an RLS regression.
tags: [testing, ci, verification, vitest, playwright, rls, rule-35, review-only, node-22]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
sources:
  - id: openwiki-source-5f5b95b3d6a215fa02ceb945
    resource: repo://.env.example
  - id: openwiki-source-164e2da859b5277df81c7d94
    resource: repo://.github/workflows/ci.yml
  - id: openwiki-source-89a62965cacab8710f57d4cf
    resource: repo://.github/workflows/qodana.yml
  - id: openwiki-source-7c03237a6b57ffb3e526a51b
    resource: repo://.nvmrc
  - id: openwiki-source-1f0a12ecb6e407c4e68e28d8
    resource: repo://app/(dashboard)/layout.tsx
  - id: openwiki-source-a2371d6362e5db4bc834ad03
    resource: repo://CLAUDE.md
  - id: openwiki-source-624c50c8276ea1f31b187ca3
    resource: repo://docs/adr/ADR-005-demo-account-tenant-scoping.md
  - id: openwiki-source-dc20addc30fb71fa529c13bd
    resource: repo://docs/IMPLEMENTATION_PLAN.md
  - id: openwiki-source-77b021311c7cb4c8d8432fb2
    resource: repo://e2e/auth.spec.ts
  - id: openwiki-source-2dca4e2a28dbda97e3884837
    resource: repo://e2e/global.setup.ts
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-e6f02f5d20be6272be761347
    resource: repo://lib/supabase/server.ts
  - id: openwiki-source-fa1460427741e716baf8631a
    resource: repo://modules/batches/data/batches.ts
  - id: openwiki-source-927476d5ce1369bdfbff408b
    resource: repo://modules/import-export/data/learnerImport.ts
  - id: openwiki-source-58478215433a32dbc8ee2b3e
    resource: repo://modules/import-export/README.md
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-5e753d9d77984cb67aae1517
    resource: repo://playwright.config.ts
  - id: openwiki-source-bf0c465e02a9ab972575ad35
    resource: repo://qodana.yaml
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-d81538d8891efe37053aeccb
    resource: repo://supabase/config.toml
  - id: openwiki-source-ab3c62d5452f5df905bfc01d
    resource: repo://supabase/seeds/dev_profile_memberships.sql
  - id: openwiki-source-2020074c6fdeab02aae020b7
    resource: repo://tests/unit/batches.test.ts
  - id: openwiki-source-4b1944144311805b722ef6ef
    resource: repo://tests/unit/dashboard-domain.test.ts
  - id: openwiki-source-4029f22d57710f525e978978
    resource: repo://tests/unit/evidence-path.test.ts
  - id: openwiki-source-d779956f2a715b2e3f40cf22
    resource: repo://tests/unit/learner-import.test.ts
  - id: openwiki-source-e251531b107f39bce86744e7
    resource: repo://tests/unit/rqm-action.test.ts
  - id: openwiki-source-e2a37cb1a0f34f036eaac3f3
    resource: repo://tests/unit/rqm.test.ts
  - id: openwiki-source-763cabdcd60de0e5da8f9a60
    resource: repo://tests/unit/supabase-server.test.ts
  - id: openwiki-source-0fd3605db2590862922583b6
    resource: repo://tests/unit/tenant-access.test.ts
  - id: openwiki-source-15e8a5a27099d775d1c019e1
    resource: repo://tests/unit/tenant-scope.test.ts
  - id: openwiki-source-c0e1e4dbbf1c0c1c8e8a3a4c
    resource: repo://tests/unit/status-render.test.ts
  - id: openwiki-source-4b0d1b6e3e6d3b3a0f6a2f5e
    resource: repo://tests/unit/user-access.test.ts
  - id: openwiki-source-98d5ddb014a0fd4d678f6f2a
    resource: repo://tsconfig.json
  - id: openwiki-source-b58f839a189d87a7e1f37d39
    resource: repo://vitest.config.mts
generated: { by: "openwiki/0.9.0", at: "2026-12-05T03:58:21.008Z" }
---

# Verification and Test Strategy

`RULES.md` §9 is headed "Testing (when the runner exists)" and its first rule is stale. Rule 34 still
says there is **no test runner yet** and that `pnpm test` is a placeholder — that claim is retracted
here: [`package.json`](../../package.json) defines `pnpm test` as `vitest run` over 31 specs in
`tests/unit/`, and rules 7–10 are already enforced by `import/no-restricted-paths` in
[`eslint.config.mjs`](../../eslint.config.mjs). Read rule 34 as history, not status. **Rule 35 stands**
and is what this page documents: fixed as-of dates for mappers and `domain/`, and RLS/tenant-isolation
tests against real Supabase with no mocks.

## The loop, in order, and what only each stage catches

Run every step before calling a change done. The order is cheapest signal first: a boundary breach or an
impossible enum is reported before a test wastes a minute proving it, and the build comes last so it is
not spent on a diff lint would already reject.

| # | Stage | Command | What *only* it catches | What it cannot prove |
| - | ----- | ------- | ---------------------- | -------------------- |
| 1 | Types (`[types]`, rule 18) | `pnpm exec tsc --noEmit` | A new DB enum variant with no chosen UI treatment: `DB_TO_UI_STAGE` is a total map, so the omission fails compilation | Anything runtime — no schema is resolved, no request is made |
| 2 | Lint (`[lint]`, rules 7–10) | `pnpm lint` | Import-zone breaches: another module's `data/`, `shared/` importing upward, a component reading `database.types.ts` | Whether the imported function behaves; `complexity` is a `warn`, never a red |
| 3 | Units (rules 19, 35) | `pnpm test` | A pure rule broken — guard ordering, mapper degeneracy, rendered markup | The database, the policies, a real call chain: every dependency is a literal or a mock |
| 4 | Build | `pnpm build` | App Router and Server Component compile errors `tsc` does not model | Anything functional; it renders nothing for a user |

Stage 1 has **no npm script on purpose** ([`CLAUDE.md`](../../CLAUDE.md#L22) lists it as `pnpm exec`):
typecheck is a step in a sequence, not a product command, and a `typecheck` alias would read like a
build. `tsconfig.json` is `strict`, `noEmit`, and includes `**/*.mts`, so the Vitest config is
typechecked too. Stage 2 is the bare `eslint` script over the flat config, whose
`import/no-restricted-paths` zones put `app → modules → shared → lib/supabase` in the linter — see
[Module Boundaries and the Data Layer Pattern](../architecture/module-boundaries-and-data-pattern.md).

Stage 3 is the one most easily mistaken for proof. It is 31 specs under `tests/unit/`, run in a `node`
environment with an `@/` alias so specs import application source directly
([`vitest.config.mts`](../../vitest.config.mts)). They cover pure `domain/` rules (urgency, billing
readiness, document compliance, RQM parsing, reports, evidence paths), mapper behaviour, rendered
`shared/ui` output, and the pure halves of `data/` functions. Seven files mock a module with `vi.mock`;
the rest take literals. Seven of thirty-one is why "the suite is green" is a narrower claim than it
sounds.

**Narrowest check that proves the behaviour, and keep failure output whole.** Run the one file
(`pnpm test tests/unit/tenant-access.test.ts`) while iterating, then the full suite before pushing. When
something goes red, paste the command and the untruncated failure into the PR; a summary like "tests
fail" costs the reviewer a local run.

## Node 22 is a startup requirement

`engines` pins `>=22`, [`.nvmrc`](../../.nvmrc) holds `22`, and the workflow's `setup-node` step is
commented with the reason. Use that version; `nvm use` in the repo root reads the file.

The trap is the failure's disguise. Vitest 4's bundler, rolldown, calls `util.styleText` with an
**array** argument while formatting startup output. On Node 21 or older that throws
`ERR_INVALID_ARG_VALUE` **before a single test file loads**. What reaches the terminal is a bundler
trace from inside rolldown, with no test counts and no failing spec — read as a test failure, it sends
you looking at the spec you just edited. If `pnpm test` dies with no summary at all, check `node -v`
first.

## What CI runs, and the two steps it leaves out

[`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) is the only workflow that gates code. It
fires on every `pull_request` and every push to `main`, holds a `concurrency` group of
`ci-${{ github.ref }}` with `cancel-in-progress: true`, and runs one `check` job under a 15-minute
timeout with `permissions: contents: read`: checkout, `pnpm/action-setup@v4` (version from
`packageManager`), `actions/setup-node@v4` on `node-version: 22` with `cache: pnpm`, then
`pnpm install --frozen-lockfile`, then **`pnpm lint` → `pnpm exec tsc --noEmit` → `pnpm test`**. Its
header comment states why no secrets are needed: the unit suite makes no Supabase or Clerk call.

Note CI's order (lint, then typecheck) differs from the local table above (typecheck, then lint). Both
put a boundary breach ahead of a wasted suite run; locally the compiler is the cheaper signal, in the
gate the architectural finding is reported before a type error in the same diff muddies it.

Everything else in `.github/workflows/` is noise for a review. `openwiki-update.yml` commits
regenerated wiki pages, `claude.yml`/`claude-code-review.yml` post agent commentary, `stale.yml` closes
idle issues, and `qodana.yml` runs the `qodana.starter` profile — which reports findings but, because
`qodana.yaml` leaves `failureConditions` commented out, has no severity threshold to fail a run.

Two steps are deliberately not CI steps:

- **`pnpm build`** — only App Router compilation catches some Server Component errors, so a green PR
  proves `tsc` and the suite, never that the app builds. It is a local obligation on any diff touching
  a Server Component or a route file.
- **`pnpm test:e2e`** — it boots a dev server and needs Clerk and Supabase env; nothing in the workflow
  provides them, so an e2e run is always a local, announced act.

## The Playwright spec, and the permission it needs

`pnpm test:e2e` runs Playwright with one spec. [`playwright.config.ts`](../../playwright.config.ts)
starts the app itself through `webServer: { command: 'pnpm dev' }` and reuses a server already on
`PORT` outside CI. A `global setup` project calls `clerkSetup()` once to obtain a Clerk Testing Token
before the `Main tests` project runs, and each spec calls `setupClerkTestingToken({ page })` to get past
bot detection.

[`e2e/auth.spec.ts`](../../e2e/auth.spec.ts) does one thing: `page.goto('/dashboard')`, then
`waitForURL(/\/sign-in/)`. **What it proves is the gate's location.** `proxy.ts` only copies the
pathname into an `x-pathname` header and redirects nothing; the redirect comes from
`requireAuthenticatedUser()` as the first statement of [`app/(dashboard)/layout.tsx`](../../app/%28dashboard%29/layout.tsx#L12-L13),
and the spec's header comment names both. A move back to middleware gating — or a route group
accidentally placed outside `(dashboard)` — is exactly what this catches. It is *not* a journey suite:
no signed-in role variant, no upload, no modal focus trap, and no `tenantCode` segment, so `/t/<school>/…`
scoping is untested end to end. `E2E_CLERK_USER_EMAIL`/`_PASSWORD` are documented in
[`.env.example`](../../.env.example) for the signed-in cases still to be written.

It needs Supabase env plus a Clerk **test** instance, so establish the environment with the operator
first. `.env.example` documents the `pk_test_*`/`sk_test_*` pair and says to use nothing else. **Never
point it at production Clerk keys** ([ADR-005](../../docs/adr/ADR-005-demo-account-tenant-scoping.md)).

## The RLS gap: a mock-heavy suite cannot catch a policy regression

Rule 35 requires real-Supabase RLS and tenant-isolation tests with **no mocks** — two tenants, two
users, prove user A cannot read tenant B. `docs/IMPLEMENTATION_PLAN.md` §5.3 reserves
`tests/integration/` and `tests/security/` for exactly that ("security tests prove isolation", the
suite in CI as the acceptance criterion; §0.4 adds cross-tenant, unassigned-batch and viewer-write
refusals as its own bullets). `tests/` holds only `unit/`, so **a tenant leak ships green.**

Why mocks cannot close it: every authorization decision is made in Postgres (`app_private.*` helpers,
rule 1), and no unit spec ever opens a connection. Even [`tests/unit/rqm.test.ts`](../../tests/unit/rqm.test.ts#L13-L25),
which is the closest a mock gets to the database, *is* a fake `.from()` chain — it pins the request
shape, not the policy's answer. The nearest real outputs are weaker still:
[`tests/unit/tenant-scope.test.ts`](../../tests/unit/tenant-scope.test.ts) pins the JS selection layer,
and [`tests/unit/evidence-path.test.ts`](../../tests/unit/evidence-path.test.ts#L1-L11) proves the
storage *string* whose first segment `can_access_tenant` will read — not that the policy accepts it.

**So a policy change needs a live check, planned on
[Live Supabase and Migrations](live-supabase-and-migrations.md).** Any such test walks rule 36
(`[deny]`): no statement against live Supabase without explicit permission, read-only `select`
included. Say what will run and why, get the yes, then run it. Missing variables make the run fail in a
way that reads like a policy bug, so confirm the environment before diagnosing. A future suite has to
cover a cross-tenant read, a role a policy should refuse, a storage path outside the caller's folder,
and a service-key client used where no RLS sits above it. The policies themselves live in
[Data Model and RLS](../architecture/data-model-and-rls.md).

## Review-only invariants: what a human must eyeball

When automation is silent, these are still owed — and a green run says nothing about any of them. Name
the rule in the PR and say how you satisfied it; rule 37's reviewers keep `Bash` precisely so they can
reproduce the command.

- **Guard ordering in a screen (rule 19).** Checking "empty" before `sync-failed` silently swallows the
  banner. Pin it where it lives — `tenant-access.test.ts` asserts `withTenantAccess` never overwrites a
  failure, so a refactor to `status === 'ok' ? … : …` goes red instead of hiding the error.
- **Viewer server-denied on a write (rule 4)**, with the refusal in the action, not only in the UI.
- **Error shaping at the action boundary (rule 6)**: no raw Supabase message, table name or internal id
  reaches the user.
- **A total enum bridge** (rule 18) really covering every DB variant.
- **The I/O half of a `data/` function**, which no mock spec reaches.
- **A hand-copied fixture against the live schema**, and `database.types.ts` regenerated after a
  migration (rule 20) — a stale type file only shows up as a `sync-failed` in a real run.

**A thin-looking spec is not necessarily a regression.** The write path of
`importLearnersCsv` ([`modules/import-export/data/learnerImport.ts`](../../modules/import-export/data/learnerImport.ts#L175-L218))
has no test at all — client construction, the tenant re-read, the inserts and the catch that maps a
throw to `sync-failed` — while its `domain/` half and the pure `summariseWrites` do
([`tests/unit/learner-import.test.ts`](../../tests/unit/learner-import.test.ts#L117-L136)). Check
whether the missing coverage is I/O before reaching for blame.

## Fixtures and the clock

Rule 35's substance is the fixture *shape* as much as the date. Copy the nearest `fixtureRow` helper
([`tests/unit/batches.test.ts`](../../tests/unit/batches.test.ts#L9-L45)) rather than inventing a sparse
literal: its return type derives from `Parameters<typeof mapBatchRow>[0]`, so a mapper change breaks the
fixture instead of drifting from it, and an override names the one field under test. A deliberate
omission must be spelled out — deleting a column expresses a pre-migration row that `null` cannot.

Prefer the domain shape to the timer shape: if a function takes its as-of date, fixtures become
literals. `dashboard-domain.test.ts` builds every case from a `dated(days)` helper with `daysToBilling`
baked in (`-5` overdue, `BILLING_DUE_WINDOW_DAYS + 1` just past). The one spec that must read the clock
freezes it with `vi.setSystemTime(new Date('2026-06-01T00:00:00.000Z'))` and restores with
`vi.useRealTimers()` — the only such call in the suite. Pin calendar truths too: `-313` renders
`313D OVERDUE`, `0` renders `TODAY` ([`tests/unit/status-render.test.ts`](../../tests/unit/status-render.test.ts#L23-L26)).

## What a green run means, and where to go next

"Green" means lint, types and units — a real claim, and a narrower one than "it works". Assert the
behaviour, not the call; test the refusal, not the happy path
([`tests/unit/user-access.test.ts`](../../tests/unit/user-access.test.ts#L1-L12) is load-bearing because
the webhook runs with the service-role client and no RLS above it); keep the header comment that names
the failure mode the spec exists to prevent.

Rules 7–10 in detail: [Module Boundaries and the Data Layer Pattern](../architecture/module-boundaries-and-data-pattern.md).
The policies the missing RLS suite would exercise: [Data Model and RLS](../architecture/data-model-and-rls.md).
Rule 36 and planning a live check: [Live Supabase and Migrations](live-supabase-and-migrations.md).
Sign-in, provisioning and the mocked Clerk specs: [Auth and Provisioning](../modules/auth-and-provisioning.md).