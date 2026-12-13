---
type: "Reference"
title: "Verification And Test Strategy"
description: "The ordered four-step verification loop and what each step uniquely proves, the fixed-as-of-date fixture habits the 33-spec unit suite depends on, why Node 22 is mandatory, what CI runs and omits, the local-only SQL policy and concurrency suites in supabase/tests, and the classes of defect the loop structurally cannot prove."
tags: ["testing", "types", "ci", "verification", "vitest", "playwright", "rls"]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T09:51:35.844Z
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
  - id: openwiki-source-2c2bee480a0d8469c64bf3d6
    resource: repo://docs/security/VERIFICATION_REPORT.md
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
  - id: openwiki-source-acb73c82b90d7c0325351e5f
    resource: repo://supabase/migrations/README.md
  - id: openwiki-source-ab3c62d5452f5df905bfc01d
    resource: repo://supabase/seeds/dev_profile_memberships.sql
  - id: openwiki-source-c60dfc38cf2db74c9a788a69
    resource: repo://supabase/tests/profile_membership_concurrency.test.sh
  - id: openwiki-source-ed98be7f7e2df3acabd22362
    resource: repo://supabase/tests/profile_membership_hardening.test.sql
  - id: openwiki-source-6ed4e46d555aa396c0204adb
    resource: repo://supabase/tests/README.md
  - id: openwiki-source-c25ad52388e27abc8c91b43f
    resource: repo://tests/unit/auth-provisioning.test.ts
  - id: openwiki-source-2020074c6fdeab02aae020b7
    resource: repo://tests/unit/batches.test.ts
  - id: openwiki-source-4b1944144311805b722ef6ef
    resource: repo://tests/unit/dashboard-domain.test.ts
  - id: openwiki-source-4029f22d57710f525e978978
    resource: repo://tests/unit/evidence-path.test.ts
  - id: openwiki-source-d779956f2a715b2e3f40cf22
    resource: repo://tests/unit/learner-import.test.ts
  - id: openwiki-source-5bc4f9b38f499221e4ccd2ab
    resource: repo://tests/unit/oauth-sign-in.test.ts
  - id: openwiki-source-3b1d5b249cfd451f78dd0978
    resource: repo://tests/unit/overview-render.test.ts
  - id: openwiki-source-e251531b107f39bce86744e7
    resource: repo://tests/unit/rqm-action.test.ts
  - id: openwiki-source-a44fada99b4a2a21da27cb2e
    resource: repo://tests/unit/rqm.test.ts
  - id: openwiki-source-5840c4db50eac7206a874ca9
    resource: repo://tests/unit/sign-in-verification.test.ts
  - id: openwiki-source-bd488927017b83e124fb024a
    resource: repo://tests/unit/status-render.test.ts
  - id: openwiki-source-763cabdcd60de0e5da8f9a60
    resource: repo://tests/unit/supabase-server.test.ts
  - id: openwiki-source-0fd3605db2590862922583b6
    resource: repo://tests/unit/tenant-access.test.ts
  - id: openwiki-source-15e8a5a27099d775d1c019e1
    resource: repo://tests/unit/tenant-scope.test.ts
  - id: openwiki-source-98d5ddb014a0fd4d678f6f2a
    resource: repo://tsconfig.json
  - id: openwiki-source-b58f839a189d87a7e1f37d39
    resource: repo://vitest.config.mts
generated: { by: "openwiki/0.9.0", at: "2026-12-13T09:51:35.844Z" }
---

# Verification, Tests and CI

`RULES.md` §9 is headed "Testing (when the runner exists)" and its first rule is stale. Rule 34 still
says there is "no test runner yet" and that `pnpm test` is a placeholder; [`package.json`](../../package.json)
defines `pnpm test` as `vitest run` over 33 specs in `tests/unit/`, and rules 7–10 are already
enforced by `import/no-restricted-paths` in [`eslint.config.mjs`](../../eslint.config.mjs). Read rule
34 as history, not status.

Rule 35 is the governing rule and is what this page documents: **fixed as-of dates for mappers and
`domain/` layers, and RLS/tenant-isolation tests against real Supabase with no mocks.** Half of it is
satisfied by the unit suite (see the clock and fixture sections); the other half is satisfied only
outside `tests/`, by the two plain-SQL suites in `supabase/tests/` — hand-run against a throwaway local
database, never the hosted project.

## The loop, in order, and what each step defends

Run every step before calling a change done. Order is cheapest-signal first: a boundary breach or an
impossible enum is reported before a test wastes a minute proving it, and the build comes last so it
is not spent on a diff that lint would reject.

1. **`pnpm exec tsc --noEmit`** — rule 18 (`[types]`). `DB_TO_UI_STAGE` in
   [`modules/batches/data/batches.ts`](../../modules/batches/data/batches.ts) is typed
   `Record<DbLifecycleStage, …>` and is deliberately total, so a new DB enum variant fails
   compilation until someone chooses its UI treatment. The typecheck is also the only thing standing
   behind every "typed against real Supabase" claim in the data layer, since no test resolves a live
   schema. **There is deliberately no npm script for it** ([`CLAUDE.md`](../../CLAUDE.md) lists it as
   `pnpm exec`): typecheck is a step in a sequence, not a product command, and a `typecheck` alias
   would read like a build. [`tsconfig.json`](../../tsconfig.json) is `strict`, `noEmit`, and includes
   `**/*.mts`, so the Vitest config is typechecked too.
2. **`pnpm lint`** — rules 7–10 (`[lint]`; the script is bare `eslint` over the flat config). The
   `import/no-restricted-paths` zones put `app → modules → shared → lib/supabase` in the linter:
   another module's `data/` is private, `shared/` may not import `modules/` or `app/`, and
   `database.types.ts` is data-layer only. This block is the only automated defence of those rules,
   which is why the rule tags read `[lint]` and not `[review]`. See
   [Module Boundaries and the Data Layer Pattern](../architecture/module-boundaries-and-data-pattern.md).
   The config also carries a `complexity: ["warn", 15]` audit — a warn-only prompt, never a red.
3. **`pnpm test`** — rules 19 and 35. `vitest run` over `tests/unit/**/*.test.ts` in a `node`
   environment, aliasing `@/` so specs import application source directly
   ([`vitest.config.mts`](../../vitest.config.mts)). The suite is mostly fixture-in/function-out: it
   covers `domain/` layers, mappers, `shared/ui` render output, and the pure halves of `data/`
   functions. Rule 19's guard ordering is pinned where it lives —
   [`tests/unit/tenant-access.test.ts`](../../tests/unit/tenant-access.test.ts#L91-L98) asserts that
   `withTenantAccess` never overwrites a `sync-failed` or `unconfigured` snapshot with the tidier
   `no-tenant-access` story (and, in the same file's header, that `unknown` never behaves like
   `none`), so a refactor to `status === 'ok' ? … : …` goes red instead of silently swallowing the
   banner.
4. **`pnpm build`** — the only step that renders the App Router tree the way Next does. `tsc` does
   not cover the Server Component boundary, so a page can typecheck and still fail here. **CI does
   not run it**, which makes it a local obligation on any diff touching a Server Component or a route
   file.

Two out-of-band steps sit beside the loop and are not part of CI either: the Playwright spec
(`pnpm test:e2e`, below) and the SQL policy/concurrency suites in `supabase/tests` (further down),
both of which need a running server or database and therefore a decision to start one.

## What CI does and does not run

[`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) is the only workflow that gates code. It
fires on every `pull_request` and every push to `main`, holds a `concurrency` group of
`ci-${{ github.ref }}` with `cancel-in-progress: true` so superseded runs die with the old commit,
and runs one `check` job under a 15-minute timeout with `permissions: contents: read`:

1. `actions/checkout@v4`, then `pnpm/action-setup@v4` (version read from `packageManager`), then
   `actions/setup-node@v4` with `node-version: 22` and `cache: pnpm`;
2. `pnpm install --frozen-lockfile`;
3. **`pnpm lint`** → **`pnpm exec tsc --noEmit`** → **`pnpm test`**, in that order, any of which
   fails the job.

The comment at the top of the file states the reason the job needs no secrets: the unit suite makes
no Supabase or Clerk call. The order matters as much as the set — lint runs before typecheck, so a
boundary breach is reported as the architecture violation it is rather than behind a type error in
the same change, and both run before the suite so a run is never paid for on a diff the linter
already rejects.

Everything else in `.github/workflows/` is noise for a code review. `openwiki-update.yml` commits
regenerated wiki pages, `claude.yml`/`claude-code-review.yml` post agent commentary, `stale.yml`
closes idle issues, and `qodana.yml` runs the JetBrains `qodana-js` starter profile — which reports
findings but, because `qodana.yaml` leaves `failureConditions` commented out, has no severity
threshold to fail a run. `ci.yml` is the only file whose red blocks a merge.

Three things the job deliberately leaves out, and one it cannot do:

- **`pnpm build` is not a CI step.** Only App Router compilation catches some Server Component
  errors, so a green PR proves `tsc` and the suite, never that the app builds.
- **`pnpm test:e2e` is not a CI step.** It boots a dev server and needs Clerk testing keys and
  Supabase env; nothing in the workflow provides them. It remains a permission-gated local run.
- **`supabase/tests/**` is not a CI step.** The policy and concurrency suites need a local Postgres
  with every migration applied; the workflow starts no database and installs no Supabase CLI.
- **No CI step can prove RLS.** Everything the job runs is offline against `database.types.ts`; the
  policies underneath are never consulted (see the gap section below). The `supabase/tests` suites do
  consult them — they just run on your machine, not on the PR.

So "CI is green" means lint, types and units — a real claim, and a narrower one than "it works".
Log a red test's exact command and output in the PR rather than asserting it passed, and run the
loop locally before you push: CI reports a breach, it does not replace the habit.

## Node 22 is a startup requirement, not a style preference

`engines` pins `>=22`, [`.nvmrc`](../../.nvmrc) holds `22`, and the workflow's `setup-node` step is
commented with the reason. Use that version; `nvm use` in the repo root reads the file.

The mechanism matters because the failure is unrecognisable. Vitest 4's bundler, rolldown, calls
`util.styleText` with an **array** argument while formatting its startup output. On Node 21 or
older `styleText` accepts only a string, so the call throws `ERR_INVALID_ARG_VALUE` **before a
single test file loads**. What reaches the terminal is a bundler trace from inside rolldown, with
no test counts and no failing spec — read as a test failure, it sends you looking at the spec you
just edited. If `pnpm test` dies with no summary at all, check `node -v` first.

## Pinning the clock: fixed as-of dates

A domain rule that compares a deadline to *now* reads the real clock if the spec lets it, so the
spec turns red on an unrelated Tuesday and green again on Wednesday. Rule 35 (`[review]`) names
fixed as-of dates as the pin, and the shape to copy is
[`tests/unit/dashboard-domain.test.ts`](../../tests/unit/dashboard-domain.test.ts#L13-L46): it says
outright that `daysToBilling` is precomputed by the mapper, then builds every case from a
`dated(days)` helper with `daysToBilling` baked in — `-5` for overdue, `BILLING_DUE_WINDOW_DAYS + 1`
for just past the window. No clock is read anywhere in that file.

The mapper is the one place a real clock *is* read (`daysUntil` calls `Date.now()` downstream), so
the one spec that exercises it freezes time instead of accepting it:
[`tests/unit/batches.test.ts`](../../tests/unit/batches.test.ts#L142-L160) calls
`vi.setSystemTime(new Date('2026-06-01T00:00:00.000Z'))` in `beforeEach` — with no
`vi.useFakeTimers()`, which would throw on its own — and restores with `vi.useRealTimers()` in
`afterEach`. Its assertion is a day count (`19` for a `2026-06-20` deadline) derived from two fixed
calendar dates, never from "about 19 days from whenever". It is the only `setSystemTime` call in the
whole suite, which is a measure of how much of the code takes its as-of date as input instead. The
same describe block pins the sentinel outcomes as hard as the number: a `null` or unparseable
`billing_deadline` must yield `Number.POSITIVE_INFINITY`, never `NaN` and never a countdown
([`tests/unit/batches.test.ts`](../../tests/unit/batches.test.ts#L161-L175)).

Two habits follow. **Prefer the domain shape to the timer shape**: if a function can take the
as-of date as input, fixtures become literals with no setup to forget. **Pin holiday and boundary
dates, not today's**: [`tests/unit/status-render.test.ts`](../../tests/unit/status-render.test.ts#L22-L26)
asserts `-313` renders `313D OVERDUE` and `0` renders `TODAY` — calendar truths that stay true.

The SQL suites obey the same rule in their own idiom: every persona is a fixed fake UUID
(`11111111-…`-style, `conc.admin.a@example.test`) and every email ends `@example.test`, so nothing
depends on who happens to be signed up.

## Fixtures: derive the shape, do not invent one

Rule 35 covers fixture *shape* as much as the clock. Copy the nearest `fixtureRow` helper
([`tests/unit/batches.test.ts`](../../tests/unit/batches.test.ts#L8-L40)) or the `batch`/`dated`
builders in `dashboard-domain.test.ts` rather than inventing a sparse object literal: a sparse
object invites a type-assert that skips fields the mapper reads, so the spec passes against a row
shape the database never returns.

`fixtureRow` is worth copying for two mechanical reasons, both visible in its header comment. Its
return type is derived from `Parameters<typeof mapBatchRow>[0]` — the mapper keeps its join-row
type module-private, so deriving beats duplicating and a change to the mapper's private type breaks
the fixture instead of drifting from it. And it is populated with every column the mapper touches,
so an override names the one field the case is about (`fixtureRow({ billing_deadline: null })`)
instead of omitting the other thirty.

The same derive-don't-invent instinct makes a deliberate omission legible. One case deletes a column
([`tests/unit/batches.test.ts`](../../tests/unit/batches.test.ts#L233-L240)):

```ts
const row = fixtureRow();
delete (row as Partial<BatchRowWithProgram>).billing_deadline;
```

An *absent* key and a key set to `null` reach the mapper differently, and the case pins the
pre-migration state where the column does not exist yet. A fresh literal cannot express that
distinction at all.

## What the unit suite does and does not prove

It proves pure logic and the *decision* a function makes. It does not prove the database, and it
does not prove a call chain. Seven of the 33 specs mock something; the rest are pure.

Those seven fall into two groups. [`tests/unit/supabase-server.test.ts`](../../tests/unit/supabase-server.test.ts#L17-L30)
and `auth-provisioning` mock a client (`createClient`, the service client); `sign-in-verification`,
`sidebar` and `oauth-sign-in` mock the surrounding runtime, `oauth-sign-in` via a hand-written fake
Clerk `signIn` whose `reset()` only clears `status` once its promise resolves, so an un-awaited
`reset()` reproduces the real stale-status window
([`tests/unit/oauth-sign-in.test.ts`](../../tests/unit/oauth-sign-in.test.ts#L9-L31)). The remaining
two, [`tests/unit/rqm-action.test.ts`](../../tests/unit/rqm-action.test.ts#L4-L19) and
[`tests/unit/tenant-scope.test.ts`](../../tests/unit/tenant-scope.test.ts#L7-L14), mock the
dependencies of a *decision* — the action's scope/role/activity collaborators, and, in
`tenant-scope`, `@/modules/auth/data/auth` with an admin role in Clerk metadata specifically so that
a `resolveTrustedRole` which quietly consulted Clerk would fail. A green mock spec proves the branch,
never the chain.

`supabase-server` states its own ceiling in its header: it is a test of how
[`lib/supabase/server.ts`](../../lib/supabase/server.ts) chooses to call them, "not an integration
test against real Supabase/Clerk". What it pins is the `accessToken` callback receiving no template
argument ([`lines 79-86`](../../tests/unit/supabase-server.test.ts#L79-L86)) and a missing token
rejecting with `NO_CLERK_TOKEN_MESSAGE` instead of degrading to an `anon` client
([`lines 97-113`](../../tests/unit/supabase-server.test.ts#L97-L113)) — the last one load-bearing
because `app/api/debug/auth-check` matches on that exact exported constant.

`rqm-action` is the sharpest example of the second group because it mocks the whole *environment* of
a Server Action: `next/cache`, `resolveRouteScope`, `resolveTrustedRole`, `appendActivity` and both
batch data functions. What it proves is the action's own policy — a non-member gets `denied` and a
`viewer` is refused before any write, while an unreadable profile is `error` rather than `denied`
because the two mean opposite things. It cannot prove that the page passes the action a real scope,
or that the mocked batch module's real `setBatchRqmCode` behaves the same. Read a green mock spec as
"this branch is written correctly", never as "the chain works".

The rendered-output specs (`status-render`, `overview-render`) sit a step below that: they compose
real components over fixed fixtures through `renderToStaticMarkup` and assert copy contracts —
`NOT RECORDED` instead of "Infinity days", a population on every total, no fabricated zero from a
no-source figure ([`tests/unit/overview-render.test.ts`](../../tests/unit/overview-render.test.ts#L12-L14)).
They prove strings, not data.

The `data/` half is less covered than the domain half, and where it is covered the database is
doubled. [`tests/unit/rqm.test.ts`](../../tests/unit/rqm.test.ts#L15-L29) replaces
`@/lib/supabase/server` with a hand-built chain of `update`/`eq`/`is`/`select` spies, so
`setBatchRqmCode`'s statement shape is pinned but no row ever comes back from Postgres.
`importLearnersCsv` has no test at all — nothing exercises its client construction, its re-read of
the batch's tenant, its inserts and updates, or the catch that turns a thrown
`NO_CLERK_TOKEN_MESSAGE` into `sync-failed`. Its `domain/` half (parse, validate, reconcile) and its
pure `summariseWrites` do
([`tests/unit/learner-import.test.ts`](../../tests/unit/learner-import.test.ts#L108-L124)).
Where a suite looks thin, check whether the missing coverage is I/O before assuming regression.

## The one e2e spec, and the permission it needs

`pnpm test:e2e` runs Playwright with one spec. [`playwright.config.ts`](../../playwright.config.ts)
starts the app itself through `webServer: { command: 'pnpm dev' }` and reuses a server already on
`PORT` outside CI, so it boots a real Next dev server, not a mock. `global.setup.ts` runs as a
prior project and calls `clerkSetup()` once to obtain a Clerk Testing Token; the spec calls
`setupClerkTestingToken({ page })` to get past bot detection.

[`e2e/auth.spec.ts`](../../e2e/auth.spec.ts) does one thing: `page.goto('/dashboard')`, then
`waitForURL(/\/sign-in/)`. **What it proves is the gate's location.** `proxy.ts` only copies the
pathname into an `x-pathname` header and redirects nothing; the redirect comes from
`requireAuthenticatedUser()` as the first statement of
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
[`app/(dashboard)/layout.tsx`](../../app/(dashboard)/layout.tsx#L12-L13), and the spec's own header
comment names both. A move back to middleware gating — or a route group accidentally placed outside
`(dashboard)` — is exactly what this catches: rule 1 makes RLS the boundary, and
`requireAuthenticatedUser()` is what keeps an unauthenticated caller away from a query in the first
place. It is *not* a journey suite: no signed-in role variant, no upload, no modal focus trap, and no
`tenantCode` segment, so `/t/<school>/…` scoping is untested end to end.
`E2E_CLERK_USER_EMAIL`/`_PASSWORD` are documented in [`.env.example`](../../.env.example) for the
signed-in cases still to be written.

It needs Supabase env plus a Clerk **test** instance, so it is permission-gated: establish the
environment with the operator before running it. [`.env.example`](../../.env.example#L1-L2) documents
the `pk_test_*`/`sk_test_*` pair and says to use nothing else. **Never point it at production Clerk
keys** — the global setup registers real testing tokens, and dev-instance user IDs do not exist in
the production instance, which is the same fact that keeps
[`supabase/seeds/dev_profile_memberships.sql`](../../supabase/seeds/dev_profile_memberships.sql#L3-L11)
a seed rather than a migration ([ADR-005](../../docs/adr/ADR-005-demo-account-tenant-scoping.md#L26-L32)).
Because no CI job supplies the secrets, an e2e run is always a local, announced act, never something
a PR check will do for you.

## The SQL policy and concurrency suites in `supabase/tests`

This is the only place in the repository where real RLS policies, column privileges and triggers are
executed — rule 35's "no mocks" satisfied seriously, if not conveniently. Two files, both run by
hand:

- [`supabase/tests/profile_membership_hardening.test.sql`](../../supabase/tests/profile_membership_hardening.test.sql)
  covers migration `20261117120000_harden_profile_and_membership_policies.sql` (security remediation
  item 1.1, findings F-01/F-02): profile and membership read/write policies, column privileges on
  `public.profiles`, the identity-column trigger and the one-default-per-profile index.
- [`supabase/tests/profile_membership_concurrency.test.sh`](../../supabase/tests/profile_membership_concurrency.test.sh)
  covers section 8 of the same migration: the first-membership race between two admins adding the
  same unassigned person at once.

**Both run against a throwaway local database and must never touch the hosted project** (rule 36).
The reason is not tidiness: the SQL file commits nothing but *does* assume a database built by
`supabase db reset`, and the shell script commits its own fixture rows (tenants `CONC_A`/`CONC_B`,
three `*.example.test` profiles) before deleting them on exit. Neither cleans up sensibly against the
one production project, and neither will record the migration in its history.

The SQL file is plain SQL, not pgTAP — pgTAP is not installed on the local test cluster — and its
idiom is one `PASS:`/`FAIL:` notice per case plus a summary that raises `FAIL: % of % cases failed`
so `psql -v ON_ERROR_STOP=1` exits non-zero
([`summary`](../../supabase/tests/profile_membership_hardening.test.sql#L527-L543)). Each case
impersonates a persona exactly as PostgREST would: `set_config('request.jwt.claims', …)` then
`set local role authenticated` or `service_role`, so the real policies and column privileges are
what decide, inside a sub-transaction that is always rolled back. `sees_exactly` compares the *set*
of selectable profile ids against an expected array, which is how it catches under- and
over-permission in one assertion. A denial has to be of the expected **kind** — `deny_zero` for a row
hidden by a `USING` clause, `deny_rls` for a `WITH CHECK` refusal (`42501` "row-level security"),
`deny_perm` for a missing column/table privilege, `deny_unique` for `23505` — *and* has to leave
`profiles` and `profile_tenant_memberships` byte-identical to a snapshot taken before the cases ran,
so a policy that refuses the second statement of a half-applied write cannot pass.

The script is the part a single psql session cannot express, and it takes no timing guesses. A third
session (`conc_gate`) holds an advisory lock; session A inserts as school A's admin and parks on that
gate with its insert uncommitted; B inserts as school B's admin. The script polls `pg_stat_activity`
until B is seen blocked **on A specifically** (`pg_blocking_pids`), then kills the gate and lets A
commit ([`wait_until_blocked`](../../supabase/tests/profile_membership_concurrency.test.sh#L74-L80)).
What it asserts is that exactly one membership exists, that A succeeded, and that B failed with
SQLSTATE `42501` and the trigger's message. Every wait gives up after 10 s and reports `TIMEOUT` —
"setup problem, rerun", not "trigger broken" — and every probe call is capped at 5 s so a dead
connection cannot hang the failure path.

The self-proof in both files is the reason to trust them: run the SQL file against a database built
*without* `20261117120000` and every security case must fail, or drop the trigger and the concurrency
script must report two memberships. [`docs/security/VERIFICATION_REPORT.md`](../../docs/security/VERIFICATION_REPORT.md#L131-L133)
records the measured numbers (91 cases, 48 pass / 43 fail without the migration; three consecutive
script passes) and also its limits: plain Postgres 16 at READ COMMITTED with small `auth`/`storage`
stand-ins, never a real local Supabase stack. [`supabase/tests/README.md`](../../supabase/tests/README.md)
carries the full run recipe for both the local stack and the stand-in cluster; read it before
running either file, not after.

## Three things the loop structurally cannot prove

Each is a property of the loop's reach, not a missing assertion someone forgot to write.

**1. RLS has no automated coverage in the PR path.** Rule 35 requires real-Supabase RLS and
tenant-isolation tests with **no mocks** — two tenants, two users, prove user A cannot read tenant B.
[`docs/IMPLEMENTATION_PLAN.md`](../../docs/IMPLEMENTATION_PLAN.md#L112-L121) reserves them twice:
§0.4's acceptance criteria name cross-tenant read denial, trainer unassigned-batch denial and viewer
write denial "all against real Supabase", and §5.3 plans `tests/integration/`, `tests/e2e/` and
`tests/security/` with "security tests prove isolation" and "CI runs the suite" as the acceptance
criterion ([§5.3](../../docs/IMPLEMENTATION_PLAN.md#L489-L497)). None of it exists: `tests/` holds
only `unit/`, `e2e/` is a sibling of `tests/` holding one auth spec, and neither `supabase/tests`
file is wired into `ci.yml`. Green CI means domain and mapper correctness only; **a tenant leak ships
green.** [`tests/unit/tenant-scope.test.ts`](../../tests/unit/tenant-scope.test.ts) is the closest
thing to a tenant test and it is pure — it pins the JS selection layer, not the policies underneath
it. The storage path spec is nearer the boundary, because the first path segment *is* the tenant
check `can_access_tenant` reads
([`tests/unit/evidence-path.test.ts`](../../tests/unit/evidence-path.test.ts#L1-L11)) — but it
proves the string the app builds, not that the policy accepts it. Concretely, whatever eventually
lands in those reserved directories (or in CI calling `supabase/tests`) has to cover: a cross-tenant
read (tenant A's session, tenant B's row), a role a policy should refuse, a storage path outside the
caller's folder, and a service-key client used where no RLS sits above it. Today the hardening file
covers the first two for `profiles` and memberships only; there is no suite for the
`compliance-evidence` bucket's `storage.objects` policies (select/insert/update/delete), even though
`storage.foldername(name)` is what every one of them keys on.

Two things follow. Any test that does call the hosted project walks through rule 36 (`[deny]`): no
statement against live Supabase without explicit permission, read-only `select` included. And
because there is no staging and one hosted project, the tests that would prove the security
boundary are the ones with the highest setup cost — the honest reason the gap persists, and the
reason the answers were put in throwaway local SQL instead. The policies themselves live in
[Data Model and RLS](../architecture/data-model-and-rls.md); setup costs are in
[Live Supabase and Migrations](live-supabase-and-migrations.md), where missing variables make an RLS
test fail in a way that reads like a policy bug.

**2. Every mock boundary is a place a test can pass while the feature is broken.** See the mock
list above. When you touch a mocked dependency the spec still tells you the code calls the mock the
same way; it never tells you the real client behaves as the mock pretends.

**3. The file tree is part of the proof.** Owners and extension points read these directories, and
the absent `tests/integration/` is a visible promise, broken. The reserved homes are
`tests/integration/<module>.test.ts` (real client, seeded tenants, no mocks) and
`tests/security/<area>.test.ts` (RLS refusals), and most of what they would prove needs no app
change. A PR that adds the first one against the hosted project should say so in its description.

There is a fourth hazard specific to the checked-in types rather than to coverage: every green test
resolves imports through `tsconfig.json`, so `database.types.ts` is assumed true. After a migration
the file is stale until regenerated (rule 20), and a *hand-copied fixture* containing a column that
does not exist is invisible to `tsc`; it only shows up as a `sync-failed` in a real run. The SQL
suites have the mirror image of the problem: they run against a database built from migrations that
the hosted project may not have, so their green is evidence about the *intended* schema. That is the
third reason the fixture habits above matter.

## Writing a spec that will hold

- **Assert the behaviour, not the call.** `tenant-scope.test.ts` mocks `@/modules/auth/data/auth`
  with an **admin** role in metadata specifically so that a `resolveTrustedRole` which quietly
  consulted Clerk would fail.
- **Pin the silent failure first.** Rule 19's guard-order bug produces a page, not an error. The
  test that matters asserts the banner survives, not that the page renders.
- **Write the header comment for the next reader.** Several specs open with the failure mode they
  exist to prevent; keep it, and update it when the reason changes. The SQL file and the script both
  do this — including the exact command that makes each one *fail*, which is the only way a future
  reader can tell a passing suite from a suite that stopped asserting anything.
- **Test the refusal, not the happy path.** [`tests/unit/user-access.test.ts`](../../tests/unit/user-access.test.ts#L1-L12)
  says outright that its `parseInvitationGrant` assertions are load-bearing because the webhook runs
  with the service-role client and no RLS above it; `evidence-path.test.ts` exists mostly for
  separator injection. A fixture that only proves a good input passes proves the least interesting
  thing.

## What a diff must pass before review

Lint, typecheck, tests and — if any Server Component or route changed — `pnpm build`, all on
Node 22. Run them yourself: rule 37's reviewers keep `Bash` precisely so they can reproduce the
command and check a claim rather than take yours, so an unverifiable "tests pass" in the PR costs the
reviewer a full local run. Where a change is only defended by a `[review]` rule — the guard ordering
in a screen (rule 19), viewer being server-denied on a write (rule 4), error shaping at the action
boundary (rule 6) — say which rule you satisfied and how; no automated step will say it for you. A
change to a policy, a trigger or a column privilege additionally owes a case in
`profile_membership_hardening.test.sql` (and a concurrency run if it touches the first-membership
path), with the with-migration and without-migration results both pasted into the PR.

A green loop is a floor, not a proof. It says the domain logic is right and the branches are written
as intended; it says nothing about the database underneath, both because nothing in the suite reaches
one and because the test tree has no integration or security directory to put one in.

## Where to go next

Rules 7–10 in detail: [Module Boundaries and the Data Layer Pattern](../architecture/module-boundaries-and-data-pattern.md).
Rule 19's guard ordering belongs with the snapshot union there; the policies the SQL suite exercises:
[Data Model and RLS](../architecture/data-model-and-rls.md) and
[Tenant Isolation and RLS](../architecture/tenant-isolation-and-rls.md). Rule 36 and the run recipes
for the local stack: [Live Supabase and Migrations](live-supabase-and-migrations.md). Which findings
these tests close and which are still open: [Audit and Remediation Status](../security/audit-and-remediation-status.md).
Sign-in, provisioning and the mocked Clerk specs: [Auth and Provisioning](../modules/auth-and-provisioning.md).
The untested write path behind `importLearnersCsv`: [Import-Export](../modules/import-export.md).
UI-side rules that no test covers are in `RULES.md` §4.
