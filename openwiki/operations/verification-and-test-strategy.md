---
type: "Reference"
title: "Verification Loop and Test Strategy"
description: "The ordered verification loop and what each step uniquely proves, the fixture style to copy for fixed as-of dates, why Node 22 is mandatory, what CI runs and omits, and the four things the loop structurally cannot prove — RLS coverage first."
tags: ["testing", "ci", "verification", "vitest", "playwright", "rls", "rls-gap"]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-08T07:57:49.887Z
---

# Verification Loop and Test Strategy

`RULES.md` §9 is headed "Testing (when the runner exists)" and its first rule is stale. Rule 34 still
says there is "no test runner yet" and that `pnpm test` is a placeholder; [`package.json`](../../package.json)
defines `pnpm test` as `vitest run` over 31 specs in `tests/unit/`, and rules 7–10 are already
enforced by `import/no-restricted-paths` in [`eslint.config.mjs`](../../eslint.config.mjs). Read rule
34 as history, not status. Rule 35's substance — fixed as-of dates, no mocks for RLS — is the
governing rule and is what this page documents.

## The loop, in order, and what each step defends

Run every step before calling a change done. Order is cheapest-signal first: a boundary breach or an
impossible enum is reported before a test wastes a minute proving it, and the build comes last so it
is not spent on a diff that lint would reject. Both static checks run before the one expensive step,
and a change is not done until both are green on the final code. Cognitive complexity is deliberately
*not* a loop step — `complexity: ["warn", 15]` only ever prompts.

1. **`pnpm exec tsc --noEmit`** — rule 18 (`[types]`). `DB_TO_UI_STAGE` in
   `modules/batches/data/batches.ts` is a *total* map, so a new DB enum variant fails compilation
   until someone chooses its UI treatment. The typecheck is also the only thing standing behind
   every "typed against real Supabase" claim in the data layer, since no test resolves a live schema.
   **There is deliberately no npm script for it** ([`CLAUDE.md`](../../CLAUDE.md#L22) lists it as `pnpm
   exec`): typecheck is a step in a sequence, not a product command, and a `typecheck` alias would
   read like a build. `tsconfig.json` is `strict` with `noEmit: true`, and its `include` covers
   `**/*.mts`, so the Vitest config and the specs are typechecked by the same pass as the app — a
   spec that misuses a domain type fails step 1, not step 3.
2. **`pnpm lint`** — rules 7–10 (`[lint]`; the script is bare `eslint` over the flat config). The
   `import/no-restricted-paths` zones put `app → modules → shared → lib/supabase` in the linter:
   another module's `data/` is private, `shared/` may not import `modules/` or `app/`, and
   `database.types.ts` is data-layer only. This block is the only automated defence of those rules,
   which is why the rule tags read `[lint]` and not `[review]`. See
   [Module Boundaries and the Data Layer Pattern](../architecture/module-boundaries-and-data-pattern.md).
3. **`pnpm test`** — rules 19 and 35. `vitest run` over `tests/unit/**/*.test.ts` in a `node`
   environment, aliasing `@/` so specs import application source directly
   ([`vitest.config.mts`](../../vitest.config.mts)). The suite runs mostly fixture-in/function-out: it
   covers `domain/` layers, mappers, `shared/ui` render output, and the pure halves of `data/`
   functions, and it is the only execution proof for the `[review]`-tagged guard rules — rules 4 and
   19 in particular. Rule 19's guard ordering is pinned where it lives:
   [`tests/unit/tenant-access.test.ts`](../../tests/unit/tenant-access.test.ts#L91-L97) asserts that
   `withTenantAccess` never overwrites a `sync-failed` or `unconfigured` snapshot with the tidier
   `no-tenant-access` story, so a refactor to `status === 'ok' ? … : …` goes red instead of
   silently swallowing the banner.
4. **`pnpm build`** — the only step that renders the App Router tree the way Next does. `tsc` does
   not cover the Server Component boundary, so a page can typecheck and still fail here. **CI does
   not run it**, which makes it a local obligation on any diff touching a Server Component or a route
   file.

## What CI does and does not run

[`.github/workflows/ci.yml`](../../.github/workflows/ci.yml#L1-L43) is the only workflow that gates
code: on every `pull_request` and every push to `main`, in one `check` job under a 15-minute timeout
with `permissions: contents: read` (a `concurrency` group of `ci-${{ github.ref }}` cancels superseded
runs):

1. `actions/checkout@v4`, then `pnpm/action-setup@v4` (version read from `packageManager`), then
   `actions/setup-node@v4` with `node-version: 22` and `cache: pnpm`;
2. `pnpm install --frozen-lockfile`;
3. **`pnpm lint`** → **`pnpm exec tsc --noEmit`** → **`pnpm test`**, in that order, any of which
   fails the job.

The comment at the top of the file states why the job needs no secrets: the unit suite makes no
Supabase or Clerk call. The order matters as much as the set — lint runs before typecheck, so a
boundary breach is reported as the architecture violation it is rather than behind a type error, and
both run before the suite so a run is never paid for on a diff the linter already rejects.

Everything else in `.github/workflows/` is noise for a code review — `openwiki-update.yml` commits
regenerated wiki pages, `claude*.yml` posts agent commentary, `stale.yml` closes idle issues — except
`qodana.yml`, which runs the JetBrains `qodana-js` starter profile. It reports findings but has no
gate (`qodana.yaml` leaves `failureConditions` commented out) and asks for write permissions where
`ci.yml` takes `contents: read`. `ci.yml` is the only file whose red blocks a merge.

Two things the job deliberately leaves out, and one it cannot do:

- **`pnpm build` is not a CI step.** Only App Router compilation catches some Server Component
  errors, so a green PR proves `tsc` and the suite, never that the app builds.
- **`pnpm test:e2e` is not a CI step.** It boots a dev server and needs Clerk testing keys and
  Supabase env; nothing in the workflow provides them. It remains a permission-gated local run.
- **No CI step can prove RLS.** Everything the job runs is offline against `database.types.ts`; the
  policies underneath are never consulted (see the gap section below).

So "CI is green" means lint, types and units — a real claim, narrower than "it works". Log a red
test's exact command and output in the PR rather than asserting it passed, and run the loop locally
before you push: CI reports a breach, it does not replace the habit.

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
[`tests/unit/dashboard-domain.test.ts`](../../tests/unit/dashboard-domain.test.ts#L9-L45): it says
outright that `daysToBilling` is precomputed by the mapper, then builds every case from a
`dated(days)` helper with `daysToBilling` baked in. The `batch()` builder beneath it supplies every
`Batch` field, so a case overrides one thing and inherits a complete literal. No clock is read
anywhere in that file.

The mapper is the one place a real clock *is* read (`daysUntil` calls `Date.now()` downstream), so
the spec that exercises it freezes time instead of accepting it:
[`tests/unit/batches.test.ts`](../../tests/unit/batches.test.ts#L145-L160) calls
`vi.setSystemTime(new Date('2026-06-01T00:00:00.000Z'))` in `beforeEach` (`setSystemTime` installs
fake timers implicitly) and restores with `vi.useRealTimers()` in `afterEach`. Its assertion is a
day count derived from two fixed calendar dates. It is the only `setSystemTime` call in the suite —
a measure of how much of the code takes its as-of date as input instead.

Two habits follow. **Prefer the domain shape to the timer shape**: if a function can take the
as-of date as input, fixtures become literals with no setup to forget. **Pin holiday and boundary
dates, not today's**: [`tests/unit/status-render.test.ts`](../../tests/unit/status-render.test.ts#L23-L26)
asserts `-313` renders `313D OVERDUE` and `0` renders `TODAY` — calendar truths that stay true.

## Fixtures: derive the shape, do not invent one

Rule 35 covers fixture *shape* as much as the clock. Copy the nearest `fixtureRow` helper
([`tests/unit/batches.test.ts`](../../tests/unit/batches.test.ts#L9-L45)) or the `batch`/`dated`
builders in `dashboard-domain.test.ts` rather than inventing a sparse object literal: a sparse
invent type-asserts its way past fields the mapper reads, so the spec passes against a row shape the
database never returns.

`fixtureRow` is worth copying for two mechanical reasons, both visible in its header comment. Its
return type is derived from `Parameters<typeof mapBatchRow>[0]` — the mapper keeps its join-row
type module-private, so deriving beats duplicating and a change to the mapper's private type breaks
the fixture instead of drifting from it. And it is populated with every column the mapper touches,
so an override names the one field the case is about (`fixtureRow({ billing_deadline: null })`)
instead of omitting the other thirty.

The same derive-don't-invent instinct makes a deliberate omission legible. One case deletes a column
([`tests/unit/batches.test.ts`](../../tests/unit/batches.test.ts#L227-L229)):

```ts
const row = fixtureRow();
delete (row as Partial<BatchRowWithProgram>).billing_deadline;
```

An *absent* key and a key set to `null` reach the mapper differently: the case pins the
pre-migration state where the column does not exist yet and asserts it reads as "not recorded"
rather than as a broken date. A fresh literal cannot express that distinction — `delete` through the
derived type is the only way to reach it.

## What the unit suite does and does not prove

It proves pure logic and the *decision* a function makes. It does not prove the database, and it
does not prove a call chain.
[`tests/unit/supabase-server.test.ts`](../../tests/unit/supabase-server.test.ts#L1-L19) mocks
`createClient` and Clerk's `auth` outright and says so in its header: it is a test of how
[`lib/supabase/server.ts`](../../lib/supabase/server.ts) chooses to call them — the `accessToken`
callback receives no template argument
([`line 81`](../../tests/unit/supabase-server.test.ts#L72-L81)), and a missing token rejects with
`NO_CLERK_TOKEN_MESSAGE` instead of degrading to an `anon` client
([`lines 93-112`](../../tests/unit/supabase-server.test.ts#L93-L112)) — "not an integration test
against real Supabase/Clerk". The sentinel is also an *API*: the spec notes
[`app/api/debug/auth-check/route.ts`](../../app/api/debug/auth-check/route.ts) matches on that exact
constant to tell "not signed in" from "Supabase rejected the token", so drifting the message turns
the one manual proof-of-chain diagnostic into a liar. The same mocking pattern holds for
`auth-provisioning`, `sign-in-verification`, `tenant-scope` and `sidebar`.

[`tests/unit/rqm-action.test.ts`](../../tests/unit/rqm-action.test.ts#L4-L19) is the sharpest
example because it mocks the whole *environment* of a Server Action: `next/cache`,
`resolveRouteScope`, `resolveTrustedRole`, `appendActivity` and both batch data functions. What it
proves is the action's own policy — a non-member gets `denied` and a `viewer` is refused before any
write, while an unreadable profile is `error` rather than `denied` because the two mean opposite
things. It cannot prove that the page passes the action a real scope, or that the mocked batch
module's real `setBatchRqmCode` behaves the same. Read a green mock spec as "this branch is written
correctly", never as "the chain works" — and note the viewer refusal is the only executed check of
rule 4, so deleting the spec wholesale drops that rule's last test.

Some `data/` functions are only partly covered, and the uncovered half is exactly the I/O half:
[`importLearnersCsv`](../../modules/import-export/data/learnerImport.ts#L175-L217) has no test at
all — nothing exercises its client construction, its re-read of the batch's tenant, its writes, or
the catch that turns a thrown `NO_CLERK_TOKEN_MESSAGE` into `sync-failed`. Only its `domain/` half
and pure `summariseWrites` are covered
([`tests/unit/learner-import.test.ts`](../../tests/unit/learner-import.test.ts#L117-L136)). Where a
suite looks thin, check whether the missing coverage is I/O before assuming regression.

## The one e2e spec, and the permission it needs

`pnpm test:e2e` runs Playwright with one spec. [`playwright.config.ts`](../../playwright.config.ts)
starts the app itself through `webServer: { command: 'pnpm dev' }` and reuses a server already on
`PORT` outside CI, so it boots a real Next dev server, not a mock. `global.setup.ts` is a prior
project that calls `clerkSetup()` once for a Clerk Testing Token; the spec calls
`setupClerkTestingToken({ page })` to get past bot detection.

[`e2e/auth.spec.ts`](../../e2e/auth.spec.ts) does one thing: `page.goto('/dashboard')`, then
`waitForURL(/\/sign-in/)`. **What it proves is the gate's location.** `proxy.ts` only copies the
pathname into an `x-pathname` header; the redirect comes from
[`requireAuthenticatedUser()`](../../modules/auth/data/auth.ts#L18-L22) — a bare `redirect('/sign-in')`
when there is no Clerk user id — called as the first statement of the dashboard layout, and the
spec's own header comment names both. A move back to middleware gating, or a route group placed
outside `(dashboard)` whose layout omits the guard, is exactly what this catches. It is *not* a
journey suite: no signed-in role variant, no upload, no modal focus trap, and no `tenantCode`
segment, so `/t/<school>/…` scoping is untested end to end. `E2E_CLERK_USER_EMAIL`/`_PASSWORD` are
documented in [`.env.example`](../../.env.example) for the signed-in cases still to be written.

It needs Supabase env plus a Clerk **test** instance, so it is permission-gated: establish the
environment with the operator before running it. [`.env.example`](../../.env.example) documents the
`pk_test_*`/`sk_test_*` pair. **Never point it at production Clerk keys** — the global setup
registers real testing tokens, and dev-instance user IDs do not exist in production
([ADR-005](../../docs/adr/ADR-005-demo-account-tenant-scoping.md)). An e2e run is always a local,
announced act, never something a PR check will do for you.

## Four things the loop structurally cannot prove

Each is a property of the loop's reach, not a missing assertion someone forgot to write.

**1. RLS has no automated coverage at all.** Rule 35 requires real-Supabase RLS and tenant-isolation
tests with **no mocks** — two tenants, two users, prove user A cannot read tenant B.
`docs/IMPLEMENTATION_PLAN.md` §5.3 reserves `tests/integration/` and `tests/security/` for them
("security tests prove isolation", with the suite in CI as the acceptance criterion), but `tests/`
holds only `unit/`, so every authorization claim in the wiki rests on reading migrations. Green
means domain and mapper correctness only; **a tenant leak ships green.**
[`tests/unit/tenant-scope.test.ts`](../../tests/unit/tenant-scope.test.ts) is the closest thing to a
tenant test and it is pure — it pins the JS selection layer, not the policies underneath it. The
storage path spec is nearer the boundary, because the first path segment *is* the tenant check
`can_access_tenant` reads ([`tests/unit/evidence-path.test.ts`](../../tests/unit/evidence-path.test.ts#L1-L11))
— but it proves the string the app builds, not that the policy accepts it. `docs/RECOVERY_AUDIT_2026-10-24.md`
grades the boundary "implemented but unverified" for the same reason. Whatever lands there must
cover a cross-tenant read, a refused role, a storage path outside the caller's folder, and a
service-key client used where no RLS sits above it.

One consequence: any test that does call the hosted project walks through rule 36 (`[deny]`) — no
statement against live Supabase without explicit permission, read-only `select` included — and with
no staging the tests that would prove the boundary carry the highest setup cost. The policies
themselves live in [Data Model and RLS](../architecture/data-model-and-rls.md); setup costs are in
[Live Supabase and Migrations](live-supabase-and-migrations.md), where a missing variable makes an
RLS test fail in a way that reads like a policy bug.

**2. Every mock boundary is a place a test can pass while the feature is broken.** See the mock
list above. The spec still proves the code calls the mock the same way; it never proves the real
client behaves as the mock pretends. A green `rqm-action` spec will happily coexist with a batch
module whose real `setBatchRqmCode` writes to the wrong column.

**3. The file tree is part of the proof.** Owners and extension points read these directories, and
the absent `tests/integration/` is a visible promise, broken. The reserved homes are
`tests/integration/<module>.test.ts` (real client, seeded tenants, no mocks) and
`tests/security/<area>.test.ts` (RLS refusals), and most of what they would prove needs no app
change. A PR that adds the first one against the hosted project should say so in its description.
Two habits keep the promise legible until then: do not add a fifth top-level directory under
`tests/` for a one-off, and do not let a spec that mocks Supabase masquerade as an isolation test by
where it is filed.

**4. The generated types you compile against can disagree with the live database.** Every green
test resolves imports through `tsconfig.json`, so `database.types.ts` is assumed true. After a
migration the file is stale until regenerated (rule 20), and a *hand-copied fixture* containing a
column that does not exist is invisible to `tsc`; it only shows up as a `sync-failed` in a real run.
That is the third reason the fixture habits above matter. The reverse holds too: `tsc` against a
stale file rejects a migration's new column in a fixture and reads as a fixture bug — check
`git status` for `database.types.ts` before chasing it.

## Writing a spec that will hold

- **Assert the behaviour, not the call.** `tenant-scope.test.ts` mocks `@/modules/auth/data/auth`
  with an **admin** role in metadata specifically so that a `resolveTrustedRole` which quietly
  consulted Clerk would fail; it also asserts the negative, that a `null` profile resolves `null`
  rather than falling back to Clerk.
- **Pin the silent failure first.** Rule 19's guard-order bug produces a page, not an error; the
  test that matters asserts the banner survives, not that the page renders.
- **Write the header comment for the next reader.** Several specs open with the failure mode they
  exist to prevent; keep it, and update it when the reason changes.
- **Test the refusal, not the happy path.** [`tests/unit/user-access.test.ts`](../../tests/unit/user-access.test.ts#L1-L12)
  says outright that its `parseInvitationGrant` assertions are load-bearing because the webhook runs
  with the service-role client and no RLS above it; `evidence-path.test.ts` exists mostly for
  separator injection, down to `%2f`/`%5c`, which some clients decode just late enough to skip a
  naive check. A fixture that only proves a good input passes proves the least interesting thing.

## What a diff must pass before review

Lint, typecheck, tests and — if any Server Component or route changed — `pnpm build`, all on
Node 22. Run them yourself. The committed reviewer ([`.claude/agents/tvicams-reviewer.md`](../../.claude/agents/tvicams-reviewer.md))
runs `pnpm lint` and `pnpm exec tsc --noEmit` first and reports the result rather than hand-checking
a rule those would have caught; it keeps `Bash` (rule 37) so it can do that and reproduce a failing
command instead of taking your word for it — an unverifiable "tests pass" costs it a full local run.
Where a change is only defended by a `[review]` rule — the guard ordering in a screen (rule 19),
viewer being server-denied on a write (rule 4), error shaping at the action boundary (rule 6) — say
which rule you satisfied and how; no automated step will say it for you.

## Where to go next

Rules 7–10 in detail: [Module Boundaries and the Data Layer Pattern](../architecture/module-boundaries-and-data-pattern.md).
Rule 19's guard ordering belongs with the snapshot union there; the policies the missing RLS suite
would exercise: [Data Model and RLS](../architecture/data-model-and-rls.md). Rule 36 and the hosted
project: [Live Supabase and Migrations](live-supabase-and-migrations.md). Sign-in, provisioning and
the mocked Clerk specs: [Auth and Provisioning](../modules/auth-and-provisioning.md).