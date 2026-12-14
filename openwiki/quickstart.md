---
type: Quickstart
title: "Quickstart: Routing a Task, the Verification Loop, the Gating Invariants"
description: "Entry point before changing TVI-CAMS: which page owns a task shape, the docs-precedence order that puts the ADRs above PRD/TRD wording, the tsc → lint → test → build loop and what a green run cannot prove, and the hard gates — RLS, import direction, the data-layer contract, type regeneration, the live-Supabase permission rule — with the RULES.md number and enforcement level behind each."
tags: [quickstart, routing, invariants, verification, workflow, agent-onboarding]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T09:51:35.844Z
sources:
  - id: openwiki-source-970a43f99633d4751bf6a710
    resource: repo://.claude/hooks/lint-edited-file.sh
  - id: openwiki-source-10906e03e3f3530d2d51e5ab
    resource: repo://.claude/hooks/protect-static-dirs.sh
  - id: openwiki-source-1fe463fcf07912e5cdbb5a91
    resource: repo://.claude/settings.json
  - id: openwiki-source-5f5b95b3d6a215fa02ceb945
    resource: repo://.env.example
  - id: openwiki-source-164e2da859b5277df81c7d94
    resource: repo://.github/workflows/ci.yml
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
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
  - id: openwiki-source-cebb8a381f810b2ffea84318
    resource: repo://docs/adr/ADR-002-design-prototype-portrays-adr-001-target.md
  - id: openwiki-source-aa73e0f7c001cde7c90e254e
    resource: repo://docs/adr/ADR-003-billing-packet-queue.md
  - id: openwiki-source-9c4f624af786337110d6df8a
    resource: repo://docs/adr/ADR-004-untracked-document-semantics.md
  - id: openwiki-source-624c50c8276ea1f31b187ca3
    resource: repo://docs/adr/ADR-005-demo-account-tenant-scoping.md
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
  - id: openwiki-source-5daac74a025cc0c7c162bd20
    resource: repo://supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql
  - id: openwiki-source-acb73c82b90d7c0325351e5f
    resource: repo://supabase/migrations/README.md
  - id: openwiki-source-6ed4e46d555aa396c0204adb
    resource: repo://supabase/tests/README.md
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
generated: { by: "openwiki/0.9.0", at: "2026-12-13T09:51:35.844Z" }
---

# Quickstart: Routing a Task, the Verification Loop, the Gating Invariants

TVI-CAMS is an internal multi-tenant working layer for TVI schools running TESDA TWSP/CFSP
scholarship batches. It never holds official standing — TESDA SIS/T2MIS/BSRS remain
authoritative — so UI copy must never imply official approval or submission (rule 27,
`[review]`).

This page is what a coding agent reads first: it routes a task to the page that owns the
mechanism, states the loop that proves a change, and lists the invariants that gate every
edit. The stack, the auth chain and the module catalog belong to
[Architecture Overview](architecture/overview.md); read that before touching a route.

`AGENTS.md` confirms the posture this page exists to serve: source and tests are
authoritative, and an OpenWiki page is just-in-time context — a brief's unknowns are
verification gaps, not requirements.

## Read before any change

1. **`RULES.md`** — 37 numbered invariants, each carrying an enforcement level. It is short
   and it is the checklist.
2. **`CLAUDE.md`** — the architecture and the *why* behind those rules, plus the role rules
   that are load-bearing.
3. **`docs/adr/`** — binding decisions. Where `RULES.md` and `CLAUDE.md` appear to disagree,
   `RULES.md` wins and the drift gets fixed (RULES preamble, `CLAUDE.md` header).

### Docs precedence — ADRs beat the PRD and the TRD

The chain runs one way and cannot be reversed by prose in a spec (rule 31):

```
docs/adr/  >  docs/MASTER_PRD_SRS.md  >  docs/TRD.md  >  docs/IMPLEMENTATION_PLAN.md
```

Each ADR that reverses a document is rule 30's business, and each names what it retires:

- [ADR-001](../../docs/adr/ADR-001-billing-and-domain-model.md) — billing is a
  document-generating engine, not the PRD/TRD's passive "preparation signal".
- [ADR-003](../../docs/adr/ADR-003-billing-packet-queue.md) — the packet queue, amending
  ADR-001 §4. Packet identity is derived, the `draft → ready → generated → submitted →
  settled` marks are user assertions, and P5 keeps `due_date` derived.
- [ADR-006](../../docs/adr/ADR-006-platform-admin-and-school-registry.md) — FR-02's "Super
  Admin is not implemented" is retired; a platform admin exists, reachable only through the
  school registry.
- [ADR-007](../../docs/adr/ADR-007-attendance-based-dropout-rule.md) — supersedes ADR-001's
  **Elig** row: >20% of `total_sessions` or 3 consecutive unexcused absences, replacing the
  ≥5-absence count.
- [ADR-008](../../docs/adr/ADR-008-recorded-batch-billing-deadline.md) — amends ADR-003 P5
  for the **batch-level** recorded `billing_deadline` only; packet due dates stay derived.

ADR-002 and ADR-005 stay accepted and load-bearing for scope: the prototype portrays the
ADR-001 target, and the dev blanket-membership seed is why multi-membership is out of scope.
Read the ADR before writing schema or billing math (rule 30).

Checked-in docs also drift from the tree. Rule 34 and its "Testing (when the runner exists)"
heading still say no test runner exists, while `tests/unit/` holds 33 specs and
`package.json` wires `"test": "vitest run"`. When a doc and the source disagree, the ADR
chain and the source win.

### The enforcement vocabulary

Every rule is labelled, and the label is the difference between a hard gate and a hope:

- **`[hook]`** — a PreToolUse hook blocks the edit. Rule 28 is the only one: `.claude/hooks/protect-static-dirs.sh` refuses `assets/`, `preview/`, `screenshots/`, `ui_kits/`, `uploads/` before you can argue, carving out `public/assets/` as ordinary runtime static.
- **`[deny]`** — `permissions.deny` in `.claude/settings.json`; an agent cannot ask for an in-session exception. Rule 36 is the one that matters daily.
- **`[lint]` / `[types]`** — fails `pnpm lint` or `pnpm exec tsc --noEmit`.
- **`[rls]`** — enforced by Postgres, not application code.
- **`[review]`** — nothing automated catches it. Most security rules are here.

### Where UI rules live

There is no `design-system.md` — not in this wiki, not in the repo. UI questions route to
**`RULES.md` §4 (rules 21–26)**: no emoji, semantic tokens, status by text + icon, six states
on every data screen, reuse the existing primitives, Server Components by default.

## Task routing

Each row names the page that owns the mechanism and the invariant cluster the diff must
satisfy. Depth lives on the linked page, not here.

| If the task is… | Read | Must satisfy |
| --- | --- | --- |
| Start a `/t/<code>` screen or touch scope resolution | [Tenant scoping and role authority](workflows/tenant-scoping-and-role-authority.md) | 1, 2, 5, 24 |
| Add a route or move a route group | [Routing and the request path](architecture/nextjs-routing-and-request-path.md) | 26 — a group outside `(dashboard)` is unguarded until it calls the gate itself |
| Add or repair a trainer-facing refusal on an office page | [Routing and the request path](architecture/nextjs-routing-and-request-path.md), [audit status](security/audit-and-remediation-status.md) | 4, 5; remediation 1.11 is unapplied |
| Add a module data function or an entity contract | [Module boundaries and the data pattern](architecture/module-boundaries-and-data-pattern.md) | 7–10, 14, 17–19 |
| Move or rename an import | [Module boundaries and the data pattern](architecture/module-boundaries-and-data-pattern.md) | 7–10 `[lint]`, 13 |
| Add code to a module, or scaffold a README-only module | [Module boundaries and the data pattern](architecture/module-boundaries-and-data-pattern.md) | 11, 12, 14 |
| Change the schema, a policy or a migration | [Data model and RLS](architecture/data-model-and-rls.md), [live Supabase](operations/live-supabase-and-migrations.md), [audit status](security/audit-and-remediation-status.md) | 1, 20, 30, **36** |
| Change billing rates, readiness or a packet transition | [Billing](modules/billing.md) | 27, 30 |
| Touch auth, a role decision or a Server Action's authority | [Auth and provisioning](modules/auth-and-provisioning.md), [Tenancy](modules/tenancy.md) | 3, 4, 5, 6 |
| Provision a user or seat a school's first member | [User provisioning and membership](workflows/user-provisioning-and-membership.md) | 4, 5, 12 |
| Extend the platform-admin school registry | [Tenancy](modules/tenancy.md) | 30 |
| Touch attendance or the dropout rule | [Attendance and dropout eligibility](workflows/attendance-and-dropout-eligibility.md) | 14, 30 |
| Add a document state, a record type or a compliance blocker | [Document compliance and evidence](workflows/document-compliance-and-evidence.md), [Documents module](modules/documents-and-evidence.md) | 16, 24 |
| Touch batches, urgency, alerts or dashboard metrics | [Batches and lifecycle](modules/batches-and-lifecycle.md) | 17, 19, 23 |
| Change an export, a T2MIS row or a `domain/` helper | [Report build and export](workflows/reporting-and-export.md), [reports module](modules/reports-and-t2mis-export.md) | 14, 23, 27 |
| Touch the CSV parser, header mapping or ULI reconciliation | [Import and export](modules/import-export.md) | 14, 27 |
| Add chrome, an analytics chart or a settings toggle | [Analytics, activity, settings, shell](modules/analytics-activity-settings-and-shell.md) | 15, 25 |
| Add or change a unit test, or debug red CI | [Verification and test strategy](operations/verification-and-test-strategy.md) | 34 (stale prose), 35 |
| Debug a cross-school leak or a `service`-client use | [Tenant isolation](architecture/tenant-isolation-and-rls.md) | 1, 2, 3 |
| Change user-facing copy, or edit a design-bundle directory | this page | 27; 28 `[hook]` |

Route by the owning system — routing, data layer, schema/RLS, billing, documents, reporting,
tenancy — not by the path you happen to be editing. A file under `app/` that fires a billing
computation is a billing task.

### Two shapes that get misrouted

**Billing work starts at the ADRs, not the data function.** ADR-001 says billing generates
documents; ADR-003 owns the packet queue; ADR-008 owns the recorded `billing_deadline`. Read
all three before touching a mapper, or you will re-derive what P5 or BD2 already settled.

**Trainer and viewer work starts at the `CLAUDE.md` role rules.** Trainer DTOs omit billing
deadline, billing preparation, NTP lag, BSRS and financial fields *server-side*; viewer writes
are denied *server-side* (rules 4–5). CSS hiding is not compliance. The refusal lives in
`requireScope` and in the pages that re-derive the trusted role, never in the `[tenantCode]`
layout, because a layout does not re-run on every navigation; the `(dashboard)` layout only
derives an `isTrainerRoute` flag for chrome and refuses nobody.

## The invariants that gate every change

The full list is `RULES.md`. These clusters decide most diffs.

- **1–2, RLS is the boundary and a JS tenant check is not** (`[rls]` / `[review]`). Postgres
  RLS over `app_private.*` helpers makes every decision. A JS tenant check used *as access
  control* is a bug even when it returns the right answer, because it signals the query was
  written assuming no RLS. The one legal filter shape is `tenant_id = scope.tenantId` from a
  validated `TenantScope` — selection, not authorization.
- **3, no auth logic in JS** (`[review]`). The anon-key client carries the Clerk session token
  through the `accessToken` callback — never a hand-set `Authorization` header, never a JWT
  template. A missing token must throw: `lib/supabase/server.ts` exports
  `NO_CLERK_TOKEN_MESSAGE` and throws it, so an absent token surfaces as `sync-failed` instead
  of an empty `anon` read that looks like "no batches".
- **4–6, role authority and error shaping** (`[review]`). Server Actions carry the same duty as
  screens: the `/t/[tenantCode]` action re-resolves scope and role and denies a non-member
  *and* a viewer before any write, keeping "could not load the profile" distinct from "not a
  member".
- **7–10, import direction** (`[lint]`). `app → modules → shared → lib/supabase`, never
  backwards. `eslint.config.mjs` emits one zone per name in its `domains` array closing each
  module's `data/**` to every other module; `lib/supabase/database.types.ts` is closed to
  everything but data layers. A module absent from the array has **no** enforced boundary.
- **18, the enum bridge lives in the mapper** (`[types]`). `DB_TO_UI_STAGE` is total; a new DB
  variant fails compilation until its UI treatment is chosen.
- **19, snapshot guard order** (`[review]`). Guard `ok` / `sync-failed` / `unconfigured` plus
  `no-tenant-access`, which `withTenantAccess` folds in over an `ok` snapshot only. A guard
  that tests "empty" before `sync-failed` swallows the banner; `tenant-access.test.ts` exists
  to stop exactly that.
- **15, 24, 25** (`[review]`). Six states on every data screen, reuse primitives, and a
  `shared/ui` component that starts reading data moves into its owning module.
- **20, migrations are additive and types follow** (`[review]`). New file, never an edit to a
  recorded one; then regenerate `database.types.ts`; then fix affected mappers.
- **30, ADRs before schema or billing math** (`[review]`). Giving
  `app_private.is_platform_admin()` a compliance table, or letting it seat itself into a
  tenant, needs its own ADR.
- **36, the live database is opt-in per statement** (`[deny]`) — gate below.

## The verification loop

From the repo root, in this order. Each step proves what the others are blind to.

```bash
pnpm exec tsc --noEmit   # [types] strict TS, enum-bridge totality
pnpm lint                # [lint] import zones, data-layer privacy
pnpm test                # vitest run over tests/unit/**
pnpm build               # the only step that compiles Server Components
```

- **tsc** proves rule 18: nothing else catches a `DB_TO_UI_STAGE` map missing a variant.
- **lint** proves rules 7–10 via `import/no-restricted-paths`; the same config *warns* at
  cyclomatic complexity 15 — a refactor prompt, not a gate.
- **test** runs `vitest run`, whose `include` glob in `vitest.config.mts` is the only guard
  against a spec placed elsewhere; time-dependent behavior freezes the clock with
  `vi.setSystemTime` on a fixed as-of date.
- **build** compiles the RSC boundary — a page can typecheck and still break it.

**Node 22+ is required or Vitest will not start.** `package.json` pins `engines.node: ">=22"`;
Vitest 4's rolldown throws `ERR_INVALID_ARG_VALUE` from `util.styleText` on Node 21 before any
test loads — a bundler stack trace that looks nothing like a test failure.

CI (`.github/workflows/ci.yml`) runs lint, typecheck and unit tests on every PR and on `main`,
on Node 22, needing no secrets. It runs neither `pnpm build` nor Playwright. `pnpm test:e2e` is
opt-in and local: `playwright.config.ts` boots `pnpm dev` and `e2e/auth.spec.ts` asserts
`/dashboard` redirects to `/sign-in`, exercising `requireAuthenticatedUser()` rather than
`proxy.ts`.

### What a green loop cannot prove

- **No RLS coverage.** No `tests/integration/` or `tests/security/` exists, so rule 35's
  real-Supabase requirement is fulfilled by nothing inside `pnpm test` and every authorization
  claim rests on reading the migration. The plain-SQL and shell suites in `supabase/tests/` are
  hand-run against a throwaway local database, never the hosted one.
- **Mocks at every boundary.** `supabase-server.test.ts` mocks `createClient` and Clerk's
  `auth`; `rqm-action.test.ts` mocks `resolveRouteScope` and `resolveTrustedRole`. They pin how
  things are *called*, not that Supabase accepts the call.
- **The schema you actually have.** Every spec runs against `database.types.ts`, which can
  disagree with the live database — see the regeneration trap below.

## The live-database gate (rule 36)

There is one hosted Supabase project and no staging. Rule 36 is `[deny]`, so an agent cannot
request an exception mid-session. `permissions.deny` blocks `execute_sql` — **including
read-only `select`s**, because the tool is denied rather than the statement kind —
`apply_migration`, every branch operation, edge-function deploys, `supabase db push`,
`supabase db reset` and `psql`. `list_tables`, `list_migrations`, `get_advisors` and
`search_docs` stay open, but `list_tables` counts are `reltuples` estimates and a policy-*set*
comparison reads as a match no matter what is missing. Confirm objects by name.

So: answer from `database.types.ts` and the migrations; if that is not enough, state exactly
what will run and why, then wait. A migration header is a claim, not evidence — and because
`database.types.ts` is hand-carried, regenerating it today would *drop* the live-but-unrecorded
`batches.billing_deadline` and gain ADR-007 columns it omits. Record the drift first:
[live Supabase and migrations](operations/live-supabase-and-migrations.md).

Security remediation item 1.1
([`20261117120000`](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql),
which closes findings F-01 and F-02) is written, tested on a throwaway local Postgres and
**not applied**: its own header says so, and until it lands every other remediation item stays
open. Policy work routes through
[audit status](security/audit-and-remediation-status.md) too.

## Before you open a PR

- File the issue on Linear team `TES` only — it two-way syncs with this repo, so creating on
  both duplicates (rule 32). Branch `klynejoshua13/tes-NN-…` (rule 33).
- Report CI, typecheck, lint and test output honestly; a green loop is a floor, not a proof.
- Reviewers are read-only agents under `.claude/agents/` whose `tools:` list omits
  `Edit`/`Write` (rule 37); `tools:` enforces it, not the session-wide deny. They keep `Bash`
  deliberately so they can reproduce your claim.

## Where to go next

- [Architecture Overview](architecture/overview.md) — what the system is, the auth chain, the
  module catalog.
- [Module Boundaries and the Data Layer Pattern](architecture/module-boundaries-and-data-pattern.md)
  — the enforced import graph, `data/` privacy, fetch → map → derive, the snapshot union.
- [Supabase Data Model and RLS](architecture/data-model-and-rls.md) — tables, enums, the
  `app_private.*` helper chain, the migration ledger, the regeneration contract.
- [Routing and the Request Path](architecture/nextjs-routing-and-request-path.md),
  [Tenant Isolation](architecture/tenant-isolation-and-rls.md) and
  [Verification and Test Strategy](operations/verification-and-test-strategy.md).
