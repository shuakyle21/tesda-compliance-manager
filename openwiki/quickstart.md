---
type: Quickstart
title: "Quickstart: Routing a Task, the Verification Loop, the Gating Invariants"
description: "Entry point before changing TVI-CAMS: which page owns a task shape, the docs-precedence order that puts the ADRs above PRD/TRD wording, the lint/typecheck/test loop and what it cannot prove, and the six hard gates — RLS, import direction, the data-layer contract, type regeneration, the live-Supabase permission rule — that decide every diff."
tags: [quickstart, routing, invariants, verification, workflow, agent-onboarding]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-12T12:02:17.805Z
sources:
  - id: openwiki-source-10906e03e3f3530d2d51e5ab
    resource: repo://.claude/hooks/protect-static-dirs.sh
  - id: openwiki-source-1fe463fcf07912e5cdbb5a91
    resource: repo://.claude/settings.json
  - id: openwiki-source-5f5b95b3d6a215fa02ceb945
    resource: repo://.env.example
  - id: openwiki-source-164e2da859b5277df81c7d94
    resource: repo://.github/workflows/ci.yml
  - id: openwiki-source-1f0a12ecb6e407c4e68e28d8
    resource: repo://app/(dashboard)/layout.tsx
  - id: openwiki-source-a8f82cfd8b3b550b92770944
    resource: repo://app/(dashboard)/legacy-redirect.tsx
  - id: openwiki-source-e054b37cac907dbf9b531bbf
    resource: repo://app/(dashboard)/report/page.tsx
  - id: openwiki-source-75140e138296a68cc258200e
    resource: repo://app/(dashboard)/schools/new/page.tsx
  - id: openwiki-source-7ded6d9e4b97a5fd4dd6e34e
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/layout.tsx
  - id: openwiki-source-20d1ca31256bf756f33f5462
    resource: repo://app/(dashboard)/tenant-scope.ts
  - id: openwiki-source-a2371d6362e5db4bc834ad03
    resource: repo://CLAUDE.md
  - id: openwiki-source-39c3295efc089133e87a9c80
    resource: repo://CONTEXT.md
  - id: openwiki-source-6c5e30490a0c4602d7931405
    resource: repo://docs/adr/ADR-001-billing-and-domain-model.md
  - id: openwiki-source-aa73e0f7c001cde7c90e254e
    resource: repo://docs/adr/ADR-003-billing-packet-queue.md
  - id: openwiki-source-9c4f624af786337110d6df8a
    resource: repo://docs/adr/ADR-004-untracked-document-semantics.md
  - id: openwiki-source-852d3a9765c4d719dcd1ae2c
    resource: repo://docs/adr/ADR-006-platform-admin-and-school-registry.md
  - id: openwiki-source-a201158b72d575d540d15779
    resource: repo://docs/adr/ADR-007-attendance-based-dropout-rule.md
  - id: openwiki-source-6274a82a4962ca0eff3e198d
    resource: repo://docs/adr/ADR-008-recorded-batch-billing-deadline.md
  - id: openwiki-source-8758b08542d46f2287a41256
    resource: repo://docs/security/REMEDIATION_PLAN.md
  - id: openwiki-source-2c2bee480a0d8469c64bf3d6
    resource: repo://docs/security/VERIFICATION_REPORT.md
  - id: openwiki-source-77b021311c7cb4c8d8432fb2
    resource: repo://e2e/auth.spec.ts
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-e6f02f5d20be6272be761347
    resource: repo://lib/supabase/server.ts
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-5e753d9d77984cb67aae1517
    resource: repo://playwright.config.ts
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-bde01a456257d0b7caf19920
    resource: repo://supabase/migrations/20261024110000_add_dashboard_operational_fields.sql
  - id: openwiki-source-10f9f8c998debff047489862
    resource: repo://supabase/migrations/20261111120000_add_t2mis_terminal_report_fields.sql
  - id: openwiki-source-acb73c82b90d7c0325351e5f
    resource: repo://supabase/migrations/README.md
  - id: openwiki-source-2020074c6fdeab02aae020b7
    resource: repo://tests/unit/batches.test.ts
  - id: openwiki-source-e251531b107f39bce86744e7
    resource: repo://tests/unit/rqm-action.test.ts
  - id: openwiki-source-763cabdcd60de0e5da8f9a60
    resource: repo://tests/unit/supabase-server.test.ts
  - id: openwiki-source-0fd3605db2590862922583b6
    resource: repo://tests/unit/tenant-access.test.ts
  - id: openwiki-source-b58f839a189d87a7e1f37d39
    resource: repo://vitest.config.mts
generated: { by: "openwiki/0.9.0", at: "2026-12-12T12:02:17.805Z" }
---

# Quickstart: Routing a Task, the Verification Loop, the Gating Invariants

TVI-CAMS is an internal multi-tenant working layer for TVI schools running TESDA TWSP/CFSP
scholarship batches. It never holds official standing — TESDA SIS/T2MIS/BSRS remain
authoritative — so UI copy must never imply official approval or submission (rule 27,
`[review]`).

This page is the entry point a coding agent reads first. It routes a task to the page that
owns the mechanism, states the loop that proves a change, and lists the invariants that gate
every edit. The stack, the auth chain and the module catalog belong to
[Architecture Overview](architecture/overview.md); read that before touching a route.

## Read before any change

1. **`RULES.md`** — 37 numbered invariants, each carrying an enforcement level. It is short
   and it is the checklist.
2. **`CLAUDE.md`** — the architecture and the *why* behind those rules, plus the role rules
   that are load-bearing.
3. **`docs/adr/`** — binding decisions. Where `RULES.md` and `CLAUDE.md` appear to disagree,
   `RULES.md` wins and the drift gets fixed (RULES preamble, `CLAUDE.md` header).

### Docs precedence — ADRs beat the PRD and the TRD

The chain runs one way and cannot be reversed by prose in a spec (RULES §7, rule 31):

```
docs/adr/  >  docs/MASTER_PRD_SRS.md  >  docs/TRD.md  >  docs/IMPLEMENTATION_PLAN.md
```

Concretely, [ADR-001](../../docs/adr/ADR-001-billing-and-domain-model.md),
[ADR-003](../../docs/adr/ADR-003-billing-packet-queue.md),
[ADR-006](../../docs/adr/ADR-006-platform-admin-and-school-registry.md) and
[ADR-007](../../docs/adr/ADR-007-attendance-based-dropout-rule.md) outrank *any* PRD, TRD or
`docs/DATA_MODEL.md` wording they contradict — billing as preparation signal only, "Super
Admin is not implemented", the retired ≥5-absence dropout count. ADR-003 amends ADR-001 §4;
[ADR-008](../../docs/adr/ADR-008-recorded-batch-billing-deadline.md) (still `Proposed`)
amends ADR-003 for the recorded batch deadline only; ADR-006 stops platform-admin reach at
the school registry. Read the ADRs before writing schema or billing math (rule 30).

Checked-in docs also drift from the tree in ways that mislead: rule 34 and its "Testing (when
the runner exists)" heading still say no test runner exists while `tests/unit/` holds 32
specs and `package.json` wires `"test": "vitest run"`; the README Status table calls CSV
import planned while `modules/import-export/` is built with no screen. When a doc and the
source disagree, the ADR chain and the source win.

### The enforcement vocabulary

`RULES.md` labels every rule, and the label is the difference between a hard gate and a hope:

- **`[hook]`** — a PreToolUse hook blocks the edit. Rule 28 is the only one: `assets/`,
  `preview/`, `screenshots/`, `ui_kits/`, `uploads/` are refused by
  `.claude/hooks/protect-static-dirs.sh` *before* you can argue with it; `public/assets/` is
  explicitly carved out and stays ordinary runtime static.
- **`[deny]`** — `permissions.deny` in `.claude/settings.json`; an agent cannot request an
  in-session exception. Rule 36 is the one that matters daily.
- **`[lint]` / `[types]`** — fails `pnpm lint` or `pnpm exec tsc --noEmit`.
- **`[rls]`** — enforced by Postgres row-level security, not application code.
- **`[review]`** — nothing automated catches it. Most security rules are here.

### Where UI rules live

There is no `design-system.md` — not in this wiki and not in the repo. UI questions route to
**`RULES.md` §4 (rules 21–26)**: no emoji, semantic tokens, status by text + icon, six states
on every data screen, reuse the existing primitives, Server Components by default.

## Task routing

Each row names the page that owns the mechanism and the invariant cluster the diff must
satisfy. Depth lives on the linked page, not here.

| If the task is… | Read | Must satisfy |
| --- | --- | --- |
| Orient yourself; start a `/t/<code>` screen | [Tenant scoping and role authority](workflows/tenant-scoping-and-role-authority.md), [Tenant isolation](architecture/tenant-isolation-and-rls.md) | 1, 2, 5, 24 (all six states), 26 |
| Add a route or move a route group | [Routing and the request path](architecture/nextjs-routing-and-request-path.md) | 26 — a group outside `(dashboard)` is unguarded until it calls the gate itself |
| Add or repair the trainer-facing refusal on an office page | [Routing and the request path](architecture/nextjs-routing-and-request-path.md), [audit status](security/audit-and-remediation-status.md) | 4, 5, 19 — remediation 1.11 is unapplied |
| Add a module data function or an entity contract | [Module boundaries and the data pattern](architecture/module-boundaries-and-data-pattern.md) | 7–10, 14, 17, 18, 19 (guard order) |
| Move or rename an import | [Module boundaries and the data pattern](architecture/module-boundaries-and-data-pattern.md) | 7–10 `[lint]`, 13 |
| Add code to a module, or scaffold a README-only module | [Module boundaries and the data pattern](architecture/module-boundaries-and-data-pattern.md), [overview](architecture/overview.md) | 11, 12, 14 |
| Change the schema, a policy or a migration | [Data model and RLS](architecture/data-model-and-rls.md), [live Supabase and migrations](operations/live-supabase-and-migrations.md), [audit status](security/audit-and-remediation-status.md) | 1, 20, 30, **36** before touching the project |
| Change billing rates, readiness or a packet transition | [Billing](modules/billing.md), ADR-001 + ADR-003 + ADR-008 | 27, 30 |
| Touch auth, a role decision or a Server Action's authority | [Auth and provisioning](modules/auth-and-provisioning.md), [Tenancy](modules/tenancy.md), [tenant scoping](workflows/tenant-scoping-and-role-authority.md) | 3, 4, 5, 6 |
| Provision a user or seat a school's first member | [User provisioning and membership](workflows/user-provisioning-and-membership.md), [Tenancy](modules/tenancy.md) | 4, 5, 12, 30 |
| Extend the platform-admin school registry | [Tenancy](modules/tenancy.md), ADR-006 | 30 — anything past the registry tables needs its own ADR |
| Touch attendance or the dropout rule | [Attendance and dropout eligibility](workflows/attendance-and-dropout-eligibility.md), ADR-007 | 14, 30 |
| Add a document state, a record type or a compliance blocker | [Document compliance and evidence](workflows/document-compliance-and-evidence.md), [Documents module](modules/documents-and-evidence.md), ADR-004 | 16, 24 |
| Touch the batches entity, urgency, alerts or dashboard metrics | [Batches and lifecycle](modules/batches-and-lifecycle.md) | 17, 19, 23 |
| Fix a guard state or an empty state | [Module boundaries and the data pattern](architecture/module-boundaries-and-data-pattern.md) | 19 (guard order), 24 |
| Change an export, a T2MIS terminal row or a `domain/` helper | [Report build and export](workflows/reporting-and-export.md), [reports module](modules/reports-and-t2mis-export.md) | 14 (pure `domain/`), 23, 27 |
| Touch the CSV parser, header mapping or ULI reconciliation | [Import and export](modules/import-export.md) | 14 (pure `domain/`), 27 |
| Add chrome, an analytics chart or a settings toggle | [Analytics, activity, settings, shell](modules/analytics-activity-settings-and-shell.md) | 15, 25 |
| Change user-facing copy | this page, above | 27 |
| Add or change a unit test, or debug red CI | [Verification and test strategy](operations/verification-and-test-strategy.md) | 34 (stale prose), 35 (fixed as-of dates) |
| Debug a cross-school leak or a `service`-client use | [Tenant isolation](architecture/tenant-isolation-and-rls.md), [live Supabase](operations/live-supabase-and-migrations.md) | 1, 2, 3 |
| Edit a design-bundle directory | this page, above | 28 `[hook]` |

Route by the owning system and runtime domain — routing, data layer, schema/RLS, billing,
documents, reporting, tenancy and roles — not by the path you happen to be editing. A file
under `app/` that fires a billing computation is a billing task.

### Billing and trainer work: read the ADR and the role rules first

Two task shapes are misrouted often enough to name. Billing work starts at ADR-001 (billing
is a document-generating engine, not a preparation signal) and ADR-003 (the packet queue,
amending ADR-001 §4), with ADR-008 for the recorded `billing_deadline` — before any data
function is touched. Trainer-facing and viewer-facing work starts at the role rules in
`CLAUDE.md`: trainer DTOs omit billing deadline, billing preparation, NTP lag, BSRS and
financial fields **server-side**, and viewer writes are denied **server-side** (rules 4–5).
The refusal lives in `requireScope` and in the two pages that re-derive the trusted role,
never in the `[tenantCode]` layout, because a layout does not re-run on every navigation.
The `(dashboard)` layout only derives an `isTrainerRoute` flag for chrome; it refuses nobody.

## The invariants that gate every change

The full list is `RULES.md`. These are the clusters that decide most diffs.

- **1–2, RLS is the boundary and a JS tenant check is not** (`[rls]` / `[review]`). Postgres
  RLS over `app_private.*` helpers makes every decision. A JS-side tenant check used *as
  access control* is a bug even when it returns the right answer, because it signals the
  query was written assuming no RLS. The one legal filter shape is `tenant_id = scope.tenantId`,
  derived from a validated `TenantScope`, layered on top of RLS — selection, not
  authorization.
- **3, no auth logic in JS** (`[review]`). The anon-key client carries the Clerk session token
  through the `accessToken` callback — never a hand-set `Authorization` header, never a JWT
  template — and a missing token must throw. `lib/supabase/server.ts` exports
  `NO_CLERK_TOKEN_MESSAGE` and throws it from the callback, so an absent token surfaces as
  `sync-failed` instead of an empty `anon` read that looks like "no batches". The service-role
  key lives only in `lib/supabase/service.ts`.
- **4–6, role authority and error shaping** (`[review]`). Viewer is denied server-side, trainer
  DTOs omit the financial family server-side, and raw SQL errors never reach the UI. CSS
  hiding is not compliance. Server Actions carry the same duty as screens: the `/t/[tenantCode]`
  action re-resolves the route scope and denies a non-member *and* a viewer before any write,
  and keeps "could not load the profile" (an error) distinct from "not a member" (a denial).
- **7–10, import direction** (`[lint]`). `app → modules → shared → lib/supabase`, never
  backwards. `eslint.config.mjs` generates one zone per entry of its 14-name `domains` array
  closing each module's `data/**` to every other module, while `app/` may fetch from any of
  them; `lib/supabase/database.types.ts` is closed to everything but data layers. A module
  folder absent from that array has **no** enforced boundary. Detail:
  [module boundaries](architecture/module-boundaries-and-data-pattern.md).
- **18, the enum bridge lives in the mapper** (`[types]`). `DB_TO_UI_STAGE` is a total map; a
  new DB enum variant fails compilation until its UI treatment is chosen. Adding the variant
  to the generated types is not enough — mapper and domain type need it too.
- **19, snapshot guard order** (`[review]`). `ok` / `sync-failed` / `unconfigured`, plus
  `no-tenant-access`, which `withTenantAccess` folds in over an `ok` snapshot only. A guard
  that tests "empty" before `sync-failed` silently swallows the banner whenever a failure
  yields zero rows; `tests/unit/tenant-access.test.ts` exists solely to stop that.
- **15, 24, 25 — the cross-cutting ones** (`[review]`). Every data screen implements all six
  states; reuse primitives instead of forking them; a `shared/ui` component that starts
  reading data or encoding rules moves into its owning module.
- **20, migrations are additive and types follow** (`[review]`). New migration file, never an
  edit to a recorded one; then regenerate `database.types.ts`; then fix the affected mappers
  and domain types — see the loop below.
- **30, ADRs before schema or billing math** (`[review]`). Granting
  `app_private.is_platform_admin()` any compliance table, or letting it seat itself into a
  tenant, is a boundary change that needs its own ADR.
- **36, the live database is opt-in per statement** (`[deny]`). See the gate below.

## The verification loop

From the repo root, in this order. Each step proves something the others are blind to.

```bash
pnpm exec tsc --noEmit   # [types] strict TS, enum-bridge totality
pnpm lint                # [lint] import zones, data-layer privacy
pnpm test                # vitest run over tests/unit/**
pnpm build               # the only step that compiles Server Components
```

1. **tsc** — rule 18. Nothing else catches a `DB_TO_UI_STAGE` map missing a variant, because
   the union lives in generated types rather than in a lint rule.
2. **lint** — rules 7–10 via `import/no-restricted-paths`. The same config *warns* at
   cyclomatic complexity 15: a refactor prompt, not a gate. The PostToolUse hook lints the one
   file you saved — not a substitute for the full run.
3. **test** — `vitest run`; the `include` glob `tests/unit/**/*.test.ts` in `vitest.config.mts`
   is the only guard against a spec placed elsewhere. Time-dependent behavior is frozen with
   `vi.setSystemTime` on a fixed as-of date (`batches.test.ts` uses `2026-06-01`).
4. **build** — a page can typecheck perfectly and still break the RSC boundary.

**Node 22+ is required or Vitest will not start.** `package.json` pins `engines.node: ">=22"`,
`.nvmrc` says 22, and Vitest 4's rolldown throws `ERR_INVALID_ARG_VALUE` from `util.styleText`
before any test loads on Node 21 or older — a bundler stack trace that looks nothing like a
test failure.

CI (`.github/workflows/ci.yml`) runs lint, typecheck and unit tests on every PR and on `main`,
on Node 22, needing no secrets. CI runs neither `pnpm build` nor Playwright. `pnpm test:e2e`
is opt-in and local: `playwright.config.ts` boots `pnpm dev` and `e2e/auth.spec.ts` uses a
Clerk testing token to assert `/dashboard` redirects to `/sign-in`, exercising the
`requireAuthenticatedUser()` gate rather than `proxy.ts`.

### What a green loop cannot prove

- **No RLS coverage.** There is no `tests/integration/` or `tests/security/`, so rule 35's
  real-Supabase requirement is fulfilled by nothing and every authorization claim rests on
  reading the migration. Still the most valuable missing test class. The SQL and shell suites
  in `supabase/tests/` are hand-run against a *local* stack, outside `pnpm test` and CI.
- **Mocks at every boundary.** `supabase-server.test.ts` mocks `createClient` and Clerk's
  `auth`; `rqm-action.test.ts` mocks `resolveRouteScope` *and* `resolveTrustedRole`, so it
  pins the action's own branches rather than a real scope or a real role read. Those files
  pin how things are *called*, not that Supabase accepts the call.
- **The schema you actually have.** Unit tests run against `database.types.ts`, which can
  disagree with the live database.

## The live-database gate (rule 36)

There is one hosted Supabase project and no staging. Rule 36 is `[deny]`, so an agent cannot
request an exception mid-session. Blocked by `permissions.deny` are `execute_sql` —
**read-only `select`s included**, because the tool is denied rather than the statement kind —
`apply_migration`, every branch operation, edge-function deploys, `supabase db push`, and
`psql`. `supabase db reset` is likewise denied by the `Bash(supabase db reset:*)` rule even
though it is a local command; treat both as requiring permission. `list_tables`,
`list_migrations`, `get_advisors` and `search_docs` stay open — but `list_tables` counts are
`reltuples` estimates that have been wrong here by orders of magnitude, and a policy-*set*
comparison reads as a match no matter what is missing. Confirm objects by name.

So: answer the schema question from `database.types.ts` and the migrations; if that is not
enough, state exactly what will run and why, then wait. A migration header is a claim, not
evidence — [`supabase/migrations/README.md`](../../supabase/migrations/README.md) records two
files renamed to the versions Supabase assigned and one
([`20261024110000`](../../supabase/migrations/20261024110000_add_dashboard_operational_fields.sql))
whose banner still says `NOT APPLIED` while its column is live and unrecorded. Because
`database.types.ts` is hand-carried, regenerating it today would *drop* that live column and
gain ADR-007 columns it omits. Record the drift first —
[live Supabase and migrations](operations/live-supabase-and-migrations.md).

Security remediation item 1.1
([`20261117120000`](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql))
is written, tested on a throwaway local Postgres and **not applied**: until it is, every other
remediation item stays open, so policy work routes through
[audit status](security/audit-and-remediation-status.md) as well as the migration page.

In the app, `pnpm install` then `pnpm dev`. With the Supabase pair unset,
`isSupabaseConfigured()` is false and data functions return `unconfigured` snapshots — the
honest empty state, not a bug to paper over.

## Before you open a PR

- Issue on the Linear team `TES` only — it two-way syncs with this repo, so creating on both
  duplicates (rule 32). Branch `klynejoshua13/tes-NN-…` (rule 33).
- Report CI, typecheck, lint and test output honestly; a green loop is a floor, not a proof.
- Reviewers are read-only agents committed under `.claude/agents/` whose `tools:` list omits
  `Edit`/`Write` (rule 37) — `tools:` is what enforces it, not the session-wide deny. They
  keep `Bash` deliberately so they can run the loop and reproduce your claim.

## Where to go next

- [Architecture Overview](architecture/overview.md) — what the system is, the auth chain, the
  module catalog, the ADR list.
- [Module Boundaries and the Data Layer Pattern](architecture/module-boundaries-and-data-pattern.md)
  — the enforced import graph, `data/` privacy, fetch → map → derive, the snapshot union.
- [Supabase Data Model and RLS Policies](architecture/data-model-and-rls.md) — tables, enums,
  the `app_private.*` helper chain, the migration ledger, the regeneration contract.
- [Routing, Layout Gates and the Request Path](architecture/nextjs-routing-and-request-path.md),
  [Tenant Isolation](architecture/tenant-isolation-and-rls.md) and
  [Verification and Test Strategy](operations/verification-and-test-strategy.md) for the other
  three mechanisms every change touches.
