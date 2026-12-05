---
type: Quickstart
title: "Quickstart — Task Routing, Invariants and the Verification Loop"
description: "Entry point before changing TVI-CAMS: the copy boundary, the ordered reading path, task → owning-page routing across every page in the set, the invariants that gate a diff by RULES rule number and enforcement level, the typecheck → lint → test → build loop and what it cannot prove, and the live-database permission gate."
tags: [quickstart, routing, invariants, verification, workflow]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-05T03:58:21.008Z
sources:
  - id: openwiki-source-10906e03e3f3530d2d51e5ab
    resource: repo://.claude/hooks/protect-static-dirs.sh
  - id: openwiki-source-1fe463fcf07912e5cdbb5a91
    resource: repo://.claude/settings.json
  - id: openwiki-source-5f5b95b3d6a215fa02ceb945
    resource: repo://.env.example
  - id: openwiki-source-164e2da859b5277df81c7d94
    resource: repo://.github/workflows/ci.yml
  - id: openwiki-source-a8f82cfd8b3b550b92770944
    resource: repo://app/(dashboard)/legacy-redirect.tsx
  - id: openwiki-source-e054b37cac907dbf9b531bbf
    resource: repo://app/(dashboard)/report/page.tsx
  - id: openwiki-source-75140e138296a68cc258200e
    resource: repo://app/(dashboard)/schools/new/page.tsx
  - id: openwiki-source-7ded6d9e4b97a5fd4dd6e34e
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/layout.tsx
  - id: openwiki-source-a2371d6362e5db4bc834ad03
    resource: repo://CLAUDE.md
  - id: openwiki-source-39c3295efc089133e87a9c80
    resource: repo://CONTEXT.md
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
  - id: openwiki-source-0d40866d6dce044e0547eef9
    resource: repo://docs/DATA_MODEL.md
  - id: openwiki-source-77b021311c7cb4c8d8432fb2
    resource: repo://e2e/auth.spec.ts
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-e6f02f5d20be6272be761347
    resource: repo://lib/supabase/server.ts
  - id: openwiki-source-4afc6c67d0142492979e14f5
    resource: repo://lib/supabase/service.ts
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
  - id: openwiki-source-b58f839a189d87a7e1f37d39
    resource: repo://vitest.config.mts
generated: { by: "openwiki/0.9.0", at: "2026-12-05T03:58:21.008Z" }
---

# Quickstart — Task Routing, Invariants and the Verification Loop

## What this system is, and the copy boundary that follows

TVI-CAMS is an internal multi-tenant working layer for TVI schools running TESDA TWSP/CFSP scholarship batches: batch lifecycle, documents, attendance, LAMR evidence, and generated billing documents. It never holds official standing — TESDA SIS, T2MIS and BSRS remain authoritative, statuses describe the school's own internal progress, and UI copy must never imply official approval or submission (RULES rule 27, `[review]`). A compliance tool whose copy overstates its own authority is a real operational failure, not a wording preference.

Stack, auth chain and module catalog are on [Architecture Overview](architecture/overview.md); read it before touching a route.

## Read in this order

1. **`RULES.md`** — 37 numbered invariants, each tagged with an enforcement level. Read the whole file before any change; it is short and it is the checklist.
2. **`CLAUDE.md`** — the architecture and the *why* behind those rules.
3. **`docs/adr/`** — binding decisions. Where `RULES.md` and `CLAUDE.md` appear to disagree, `RULES.md` wins and the drift gets fixed (RULES preamble, `CLAUDE.md` header).

Then the page below that owns your task. Then the source.

### Precedence, and the documents that lie

ADR-001 supersedes conflicting "billing = preparation signal only" PRD/TRD wording; ADR-003 amends ADR-001 §4 (packet due dates stay derived) but upholds NoLedger and JJ1; ADR-007 replaced the retired ≥5-absence dropout count with 20% of `total_sessions` or 3 consecutive unexcused absences; ADR-008 amends ADR-003's derived-due-date position for the batch-level `billing_deadline` only; ADR-006 supersedes FR-02's "Super Admin is not implemented". ADR-004 is the document-evidence ADR — it fixes `untracked` as a third state distinct from `missing`, and is not an attendance decision. ADR-002 (the ported prototype is not the target) and ADR-005 (demo-account scoping) stay load-bearing. RULES rule 30 locks this chain and requires an ADR before any schema or billing-math change.

Checked-in documents are stale on purpose-bearing points, and the ADR chain plus the source outrank all of them:

- **RULES rule 34** and its section heading ("when the runner exists") still say there is no test runner and that `pnpm test` is a placeholder. There is a Vitest suite of 32 files under `tests/unit/`; see [verification](operations/verification-and-test-strategy.md). Rule 35's real-Supabase requirement for RLS tests is *fulfilled by nothing* — there is no `tests/integration/` or `tests/security/`.
- **Any PRD/TRD wording describing billing as a preparation signal only**, and anywhere it says platform admin does not exist. Both were reversed by ADR-001 and ADR-006.
- `README.md`'s Status table still lists CSV import as Planned while `modules/import-export/` is built with no screen; `docs/DATA_MODEL.md` stops at seven migrations and predates ADR-006/007/008. Prefer the module README, the ADR and the migration.
- There is no `design-system.md` anywhere in this repo — not in `docs/`, not in this wiki. UI questions go to `RULES.md` §4 (rules 21–26) and `docs/DESIGN.md` §18.

## Task routing

Each row names the invariant the diff must satisfy. Depth lives on the linked page, not here.

| If the task is… | Read | Must satisfy |
| --- | --- | --- |
| Orient yourself; a new `/t/<code>` screen | [Tenant scoping and role authority](workflows/tenant-scoping-and-role-authority.md), [tenant isolation](architecture/tenant-isolation-and-rls.md) | 1, 2, 5, 24 (all six states), 26 |
| Add a route or move a route group | [Routing and the request path](architecture/nextjs-routing-and-request-path.md) | 26 — and a group outside `(dashboard)` is unguarded until it calls the gate itself |
| Add a module data function, or an entity contract | [Module boundaries and the data pattern](architecture/module-boundaries-and-data-pattern.md) | 7–10, 14, 17, 18, 19 (guard order) |
| Move or rename an import | [Module boundaries and the data pattern](architecture/module-boundaries-and-data-pattern.md) | 7–10 `[lint]`, 13 |
| Change the schema or a policy | [Data model and RLS](architecture/data-model-and-rls.md), [live Supabase and migrations](operations/live-supabase-and-migrations.md) | 1, 20, 30, **36** before touching the project |
| Change billing rates, readiness or a packet transition | [Billing](modules/billing.md), ADR-001 + ADR-003 + ADR-008 | 27, 30 |
| Touch auth, role or a Server Action's authority | [Auth and provisioning](modules/auth-and-provisioning.md), [Tenancy](modules/tenancy.md) | 3, 4, 5, 6 |
| Provision a user or seat a school's first member | [User provisioning and membership](workflows/user-provisioning-and-membership.md), [Tenancy](modules/tenancy.md) | 4, 5, 12, 30 (registry boundary) |
| Extend the platform-admin school registry | [Tenancy](modules/tenancy.md), ADR-006 | 30 — anything past the registry tables is a new ADR |
| Touch attendance or the dropout rule | [Attendance and dropout eligibility](workflows/attendance-and-dropout-eligibility.md), ADR-007 | 14, 30 |
| Add a document state or compliance blocker | [Document compliance and evidence](workflows/document-compliance-and-evidence.md), [Documents module](modules/documents-and-evidence.md), ADR-004 | 16, 24 |
| Touch the batches entity, urgency or dashboard metrics | [Batches and lifecycle](modules/batches-and-lifecycle.md) | 17, 19, 23 |
| Fix a guard state or an empty state | [Module boundaries and the data pattern](architecture/module-boundaries-and-data-pattern.md) | 19 (guard order), 24 |
| Change an export, a report or a `domain/` helper | [Report assembly and export](workflows/reporting-and-export.md), [reports module](modules/reports-and-t2mis-export.md) | 14 (pure `domain/`), 23, 27 |
| Touch the CSV parser, ULI reconciliation or the T2MIS layout | [Import and export](modules/import-export.md) | 14 (pure `domain/`), 27 |
| Add chrome, an analytics chart or a settings toggle | [Analytics, activity, settings, shell](modules/analytics-activity-settings-and-shell.md) | 15, 25 |
| Change any user-facing copy | this page, above | 27 |
| Add or change a unit test, or debug CI | [Verification and test strategy](operations/verification-and-test-strategy.md) | 34 (stale), 35 (fixed as-of dates) |
| Debug a cross-school leak or a `service` client use | [Tenant isolation](architecture/tenant-isolation-and-rls.md), [live Supabase](operations/live-supabase-and-migrations.md) | 1, 2, 3 |
| Edit a design-bundle directory | this page, below | 28 (`assets/`, `preview/`, `screenshots/`, `ui_kits/`, `uploads/` are `[hook]`-protected by `.claude/hooks/protect-static-dirs.sh`, so the hook blocks the edit before you can argue with it — `public/assets/` is *not* among them and is ordinary runtime static) |

## The invariants that gate every change

Full list and enforcement levels: `RULES.md`. The six an agent breaks most often, by rule number:

- **1–2, RLS is the boundary and a JS tenant check is not** (`[rls]` / `[review]`). Postgres RLS (`app_private.*` helpers) makes every decision; a JS-side tenant check used as access control is a bug even when it returns the right answer, because it signals the query assumes there is no RLS. The one legal JS filter shape is `tenant_id = scope.tenantId`, derived from a validated `TenantScope`, on top of RLS. Both rules are `[review]`, so only a reader catches a violation.
- **3, no auth logic in JS** (`[review]`). The anon-key client carries the Clerk session token through the `accessToken` callback — never a hand-set `Authorization` header, never a JWT template — and a missing token must throw. `lib/supabase/server.ts` throws the exported `NO_CLERK_TOKEN_MESSAGE` so an absent token surfaces as `sync-failed` instead of an empty `anon` read that looks like "no batches". The service-role key lives only in `lib/supabase/service.ts`.
- **18, the enum bridge lives in the mapper** (`[types]`). `DB_TO_UI_STAGE` is a total map: a new DB enum variant fails compilation until its UI treatment is chosen. Adding the variant to the union in `database.types.ts` is *not* enough — the mapper and the domain type need it too.
- **19, snapshot guard order** (`[review]`). `ok` / `sync-failed` / `unconfigured` (plus `no-tenant-access`, folded in only over an `ok` snapshot by `withTenantAccess`) may never be backfilled with mock data, and a guard that tests "empty" before `sync-failed` silently swallows the banner whenever a failure yields zero rows.
- **25 and 15, cross-cutting concerns are not free** (`[review]`). A shell change reaches every screen, so reuse primitives rather than forking them; an analytics or settings change stops being "just a component" the moment it reads data, which pushes it out of `shared/` into its module.

Role rules are load-bearing rather than cosmetic: trainer DTOs omit billing deadline, billing preparation, NTP lag, BSRS and financial fields **server-side** (rule 5), and viewer is server-denied on writes (rule 4). Hiding a field in CSS is not compliance. Server Actions carry the same duty as screens — `setBatchRqmCodeAction` re-resolves the route scope, denies a non-member *and* a viewer before any write, and keeps "could not load the profile" (an error state) distinct from "not a member" (a denial).

## The verification loop

Run from the repo root, in this order. Each step proves a different thing and is blind to the others.

```mermaid
flowchart LR
  A["tsc --noEmit<br/>types"] --> B["pnpm lint<br/>import zones"]
  B --> C["pnpm test<br/>vitest run"]
  C --> D["pnpm build<br/>RSC boundary"]
  D --> E["pnpm test:e2e<br/>opt-in, needs Clerk test keys"]
  C -.->|"none of these read a real<br/>Postgres policy"| F["RLS unproven"]
```

```bash
pnpm exec tsc --noEmit   # [types] enum-bridge totality, strict TS
pnpm lint                # [lint] import direction, data-layer privacy
pnpm test                # behavioural pins (vitest run)
pnpm build               # the only step that catches Server Component compile errors
```

1. **tsc** — rule 18 `[types]`. Nothing else catches a `DB_TO_UI_STAGE` map missing a variant, because the union lives in generated types, not in a lint rule.
2. **lint** — rules 7–10 `[lint]`, implemented as `import/no-restricted-paths` zones in `eslint.config.mjs`: no `app/` or `shared/` imports into `shared/`/`modules/`, and every `modules/<d>/data/**` is closed to all other modules (`app/` may still fetch from any module's `data/`). The same config *warns* at cyclomatic complexity 15 — a refactor prompt, not a gate. The PostToolUse hook lint-edits each file you save; that is not a substitute for the full run.
3. **test** — `vitest run` over `tests/unit/**/*.test.ts` (the include glob is the only guard against a spec placed elsewhere), pinning domain rules, guard ordering and rendered markup. Time-dependent behavior is frozen with `vi.setSystemTime` on a fixed as-of date (`batches.test.ts` uses `2026-06-01`), never the wall clock. Copy the nearest `fixtureRow`/`fixtureBatch` helper's shape rather than inventing a sparse one.
4. **build** — the only step that compiles Server Components. A page can typecheck perfectly and still break the RSC boundary.

CI (`.github/workflows/ci.yml`) runs steps 1–3 on every PR and on `main`, on Node 22, needing no secrets. Node 22 is mandatory: Vitest 4's rolldown throws `ERR_INVALID_ARG_VALUE` at startup on Node 21 or older, which looks nothing like a test failure. CI does **not** run `pnpm build` and does **not** run Playwright.

### What the loop cannot prove

- **No RLS coverage.** Nothing under `tests/integration/` or `tests/security/` exists, so every authorization claim rests on reading the migration (rule 35). A green suite says nothing about whether a policy admits the wrong row — the single most valuable missing test class.
- **Mocks at the boundary.** `supabase-server.test.ts` mocks `createClient` and Clerk's `auth`; it pins how the client is *called*, not that Supabase accepts the call.
- **The schema you actually have.** Unit tests run against `database.types.ts`, which can disagree with the live database.
- **Route wiring.** `rqm-action.test.ts` mocks `resolveRouteScope` outright, so it proves the action's own policy — not that the page hands it a real scope.

`pnpm test:e2e` (Playwright, `e2e/auth.spec.ts`: `/dashboard` must redirect to `/sign-in`) needs `pk_test_*`/`sk_test_*` keys and a seeded Clerk test user from `.env.example`, and boots the app with `pnpm dev`. It exercises the `requireAuthenticatedUser()` gate, not `proxy.ts`.

## The live-database trap

There is **one hosted Supabase project and no staging**. RULES rule 36 is `[deny]` in `.claude/settings.json`, so an agent cannot request an exception mid-session. Blocked: `execute_sql` — **read-only `select`s included**, because the tool is denied rather than the statement kind — plus `apply_migration`, every branch operation, edge-function deploys, `supabase db push` / `db reset` / `migration up`, and `psql`.

The workflow is therefore: answer the schema question from the checked-in migrations and `database.types.ts` first; if that is not enough, state exactly what will run and why, then wait for explicit permission. `list_tables`, `list_migrations`, `get_advisors` and `search_docs` stay open — but `list_tables` row counts are `reltuples` planner estimates that have been wrong here by orders of magnitude.

A header line is a claim, not evidence, and two checked-in files are the proof. `20261024110000` (ADR-008 `billing_deadline`) still says `NOT APPLIED` while its column is live and the rest of its objects were never checked; `20261111120000` (T2MIS terminal-report fields) says `APPLIED 2026-11-11` because it went in piecemeal and was repair-recorded afterwards, and its file is not re-runnable. Neither shape survives a replay, so confirm with `list_migrations` plus the named objects before any push. Regenerating `database.types.ts` cuts both ways too: today it would drop `batches.billing_deadline` (live, unrecorded) and *gain* the ADR-007 `max_absence_percent` / `attendance_records.excused` columns that a hand-carried file still omits. Details: [live Supabase and migrations](operations/live-supabase-and-migrations.md).

Local dev is `pnpm install` then `pnpm dev`. Unset Supabase env means `isSupabaseConfigured()` is false and data functions return `unconfigured` snapshots; that is the honest empty state, not a bug to paper over.

## Before you open a PR

- Issue on the Linear team `TES` only — it two-way syncs with this repo, so creating on both duplicates (rule 32). Branch `klynejoshua13/tes-NN-…` (rule 33).
- After a migration: regenerate `database.types.ts`, then update affected mappers and domain types (rule 20).
- Reviewers are read-only agents committed under `.claude/agents/` (rule 37) — `tools:` without `Edit`/`Write` is what enforces it. They keep `Bash` deliberately so they can run this loop themselves: a claim a reviewer cannot reproduce is worth less than the command output.
