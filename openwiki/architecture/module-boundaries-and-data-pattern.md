---
type: Reference
title: Module Boundaries and the Data Layer Pattern
description: How TVI-CAMS splits code into app/, modules/<domain>/{data,domain,ui}, shared/, and lib/supabase — the lint-enforced import direction and never edges, the private data/ layer and its fetch → map → derive contract, the discriminated snapshot union with the withTenantAccess fold, and the guard ordering and total enum bridge that keep failures visible.
tags: [architecture, module-boundaries, data-layer, ddd, import-direction, eslint, supabase, snapshots, no-tenant-access, enum-bridge, write-path, guard-ordering]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-11T11:52:07.506Z
instructions:
  - "Ceiling for new or rewritten pages: 200 lines of body and 25 Claims. A page approaching either is over-scoped — cut breadth, not evidence. Pages listed as grandfathered above are exempt and must not be split."
  - "Explain mechanism, invariants, and failure modes. Do not restate table columns, prop lists, token values, or file trees that the source already states plainly."
  - "Ground every Claim in application source, migrations, eslint.config.mjs, tests, or CLAUDE.md/RULES.md/docs/adr/. Never in wiki/, .claude/skills/, or an excluded directory."
  - "Cite invariants by their RULES.md rule number and the ADR that locks them."
  - "Stay inside your own page's topic. Link a neighbour rather than re-explaining it."
  - "Prefer 5–10 targeted greps and partial reads over whole-file reads of large files."
  - "Never grow a page past its ceiling to absorb new material, and never widen a page's purpose. The four-page set is the budget and it is already spent."
sources:
  - id: openwiki-source-1f0a12ecb6e407c4e68e28d8
    resource: repo://app/(dashboard)/layout.tsx
  - id: openwiki-source-0555213af97e8aa00bf4b119
    resource: repo://app/(dashboard)/schools/new/actions.ts
  - id: openwiki-source-75140e138296a68cc258200e
    resource: repo://app/(dashboard)/schools/new/page.tsx
  - id: openwiki-source-f58ae64a916f7cb6fffb67c4
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/analytics/page.tsx
  - id: openwiki-source-b20398739f9d1bb1e83b20b2
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/batch-cards/page.tsx
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-b2197972d3af51fefd258a4a
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/documents/page.tsx
  - id: openwiki-source-79e2020a0930b43798845956
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx
  - id: openwiki-source-377995b97e2edfb728fa1c9e
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/table-view/page.tsx
  - id: openwiki-source-ce194fb513f902915fafa99b
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/actions.ts
  - id: openwiki-source-fac1d0830b5bfbb903fdd40f
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/dashboard/page.tsx
  - id: openwiki-source-7ded6d9e4b97a5fd4dd6e34e
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/layout.tsx
  - id: openwiki-source-34483bdeb5950b355468581b
    resource: repo://app/(dashboard)/tenant-access.ts
  - id: openwiki-source-20d1ca31256bf756f33f5462
    resource: repo://app/(dashboard)/tenant-scope.ts
  - id: openwiki-source-f8cfb11c14504e1f5bffb66c
    resource: repo://app/(dashboard)/trainer/page.tsx
  - id: openwiki-source-6e6cc525e98e274ad6c10b29
    resource: repo://app/(dashboard)/users/new/actions.ts
  - id: openwiki-source-a2371d6362e5db4bc834ad03
    resource: repo://CLAUDE.md
  - id: openwiki-source-39c3295efc089133e87a9c80
    resource: repo://CONTEXT.md
  - id: openwiki-source-6c5e30490a0c4602d7931405
    resource: repo://docs/adr/ADR-001-billing-and-domain-model.md
  - id: openwiki-source-9c4f624af786337110d6df8a
    resource: repo://docs/adr/ADR-004-untracked-document-semantics.md
  - id: openwiki-source-c9205861c1590a2b4149e28b
    resource: repo://docs/TRD.md
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-bac9ca9767a57004b7fbd175
    resource: repo://lib/supabase/database.types.ts
  - id: openwiki-source-e6f02f5d20be6272be761347
    resource: repo://lib/supabase/server.ts
  - id: openwiki-source-4afc6c67d0142492979e14f5
    resource: repo://lib/supabase/service.ts
  - id: openwiki-source-4976e2df62af98c2fbd74920
    resource: repo://modules/activity/data/activity.ts
  - id: openwiki-source-6787d888d949c1ba35fe2037
    resource: repo://modules/analytics/ui/AnalyticsView.tsx
  - id: openwiki-source-203c5b1d1075c30ddbcc761a
    resource: repo://modules/attendance/README.md
  - id: openwiki-source-2aff630ed0688d80b1b707c8
    resource: repo://modules/auth/data/provisioning.ts
  - id: openwiki-source-fa1460427741e716baf8631a
    resource: repo://modules/batches/data/batches.ts
  - id: openwiki-source-ad910b8b276ad30bfcde3f16
    resource: repo://modules/batches/data/learners.ts
  - id: openwiki-source-9244ced37838980939ffbdc8
    resource: repo://modules/batches/domain/alerts.ts
  - id: openwiki-source-6af3f09918cb46eabe775144
    resource: repo://modules/batches/domain/metrics.ts
  - id: openwiki-source-f395ba62d0eeb11fc4865d2f
    resource: repo://modules/batches/domain/overview.ts
  - id: openwiki-source-32dfb5a166a94c373955fb2b
    resource: repo://modules/batches/domain/rqm.ts
  - id: openwiki-source-886b912a26937e31a540838d
    resource: repo://modules/batches/ui/BatchModal.tsx
  - id: openwiki-source-a2deebc15e6ad791c1a8091d
    resource: repo://modules/batches/ui/dashboard/DocumentStatusDonut.tsx
  - id: openwiki-source-7cb36b33e9628c982ac3ac0f
    resource: repo://modules/batches/ui/TableView.tsx
  - id: openwiki-source-9a24e697708df788c06f44e3
    resource: repo://modules/billing/data/billing.ts
  - id: openwiki-source-24135802ec9b42acc8123951
    resource: repo://modules/billing/domain/packets.ts
  - id: openwiki-source-59b33492a169d8eadf1c8ad1
    resource: repo://modules/billing/domain/readiness.ts
  - id: openwiki-source-fed00d96acb205744511b2bb
    resource: repo://modules/documents/data/documents.ts
  - id: openwiki-source-05b5b2c042bb4f3b47496b1f
    resource: repo://modules/documents/data/evidence.ts
  - id: openwiki-source-764eda3eb972fdc48c5584a5
    resource: repo://modules/documents/domain/compliance.ts
  - id: openwiki-source-be3f0a5796d4e999957e9c91
    resource: repo://modules/documents/domain/evidencePath.ts
  - id: openwiki-source-fddaa3a3b7b0306dccc1c813
    resource: repo://modules/documents/ui/DocumentsView.tsx
  - id: openwiki-source-927476d5ce1369bdfbff408b
    resource: repo://modules/import-export/data/learnerImport.ts
  - id: openwiki-source-4bbff9da266e44025f34a633
    resource: repo://modules/import-export/domain/learnerImport.ts
  - id: openwiki-source-58478215433a32dbc8ee2b3e
    resource: repo://modules/import-export/README.md
  - id: openwiki-source-96569cd493431d4555cdd1d9
    resource: repo://modules/import-export/ui/ImportCsvModal.tsx
  - id: openwiki-source-3f1f3f4919f6d868d27df2e3
    resource: repo://modules/tenancy/data/platform.ts
  - id: openwiki-source-2e2d8e1af455c1b26b721663
    resource: repo://modules/tenancy/data/schools.ts
  - id: openwiki-source-6d398bd6713150c971d852b0
    resource: repo://modules/tenancy/data/tenancy.ts
  - id: openwiki-source-5b30b77204ee0533570c731e
    resource: repo://modules/tenancy/data/users.ts
  - id: openwiki-source-4a6c5a1d0a57f700524b0a69
    resource: repo://modules/tenancy/domain/access.ts
  - id: openwiki-source-5be4fd1a47d9a6f2741928aa
    resource: repo://modules/tenancy/domain/profile.ts
  - id: openwiki-source-d3e84a9ace1c1da681c2a858
    resource: repo://modules/tenancy/domain/userAccess.ts
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-2e8379a4bf1745c859be64a8
    resource: repo://shared/dates.ts
  - id: openwiki-source-a4e0261d1d83ecd919690ff7
    resource: repo://shared/README.md
  - id: openwiki-source-00554adab84d9a98131a68ed
    resource: repo://shared/text.ts
  - id: openwiki-source-d9a6154810528b0710445f92
    resource: repo://shared/types.ts
  - id: openwiki-source-eb30361b2d93d2c44af8dc85
    resource: repo://shared/vocab.ts
  - id: openwiki-source-03656dd9cbbc89345a506c19
    resource: repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql
  - id: openwiki-source-bee9a19811f0683a75a227f5
    resource: repo://supabase/migrations/20260705070510_add_trainer_credentials.sql
  - id: openwiki-source-76fe323aec348484b7584741
    resource: repo://supabase/migrations/20260717054607_migrate_akb_tenant_and_drop_rogue_table.sql
  - id: openwiki-source-6d151b9adff3e78556c9a327
    resource: repo://supabase/migrations/20260904120000_add_user_admin_write_policies.sql
  - id: openwiki-source-fc8bca54fd802af39662de6c
    resource: repo://supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql
  - id: openwiki-source-13117a840913dd27670d0422
    resource: repo://supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql
  - id: openwiki-source-9db8826ef803807be7854211
    resource: repo://supabase/migrations/20260910120000_add_adr001_billing_domain.sql
  - id: openwiki-source-10f9f8c998debff047489862
    resource: repo://supabase/migrations/20261111120000_add_t2mis_terminal_report_fields.sql
  - id: openwiki-source-d888b22083376431bb299336
    resource: repo://supabase/seeds/20260831120000_seed_dev_operational_data.sql
  - id: openwiki-source-a05cedbd998904c07b2c5395
    resource: repo://supabase/seeds/README.md
  - id: openwiki-source-2020074c6fdeab02aae020b7
    resource: repo://tests/unit/batches.test.ts
  - id: openwiki-source-e1c58fb209c8aac5e0abb15d
    resource: repo://tests/unit/display-role.test.ts
  - id: openwiki-source-892600aba8a4baaca4ccc7a9
    resource: repo://tests/unit/doc-blockers.test.ts
  - id: openwiki-source-dcc0272e0da8a35716ea3b26
    resource: repo://tests/unit/doc-compliance.test.ts
  - id: openwiki-source-a018d6d3e536cc944d75e8a4
    resource: repo://tests/unit/documents.test.ts
  - id: openwiki-source-4029f22d57710f525e978978
    resource: repo://tests/unit/evidence-path.test.ts
  - id: openwiki-source-d779956f2a715b2e3f40cf22
    resource: repo://tests/unit/learner-import.test.ts
  - id: openwiki-source-e251531b107f39bce86744e7
    resource: repo://tests/unit/rqm-action.test.ts
  - id: openwiki-source-0fd3605db2590862922583b6
    resource: repo://tests/unit/tenant-access.test.ts
  - id: openwiki-source-15e8a5a27099d775d1c019e1
    resource: repo://tests/unit/tenant-scope.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-11T11:52:07.506Z" }
---

# Module Boundaries and the Data Layer Pattern

Code is grouped **by domain, not file type**. Every feature lives in `modules/<domain>/` split into three sub-layers (`data/`, `domain/`, `ui/`), and the whole tree sits inside a four-layer hierarchy with a one-way import direction: `app → modules → shared → lib/supabase`. [`CLAUDE.md`](../../CLAUDE.md) §Architecture explains the *why*; [`RULES.md`](../../RULES.md) §2–§3 states the *what* as checklist rules, each tagged with its enforcement level (`[lint]`, `[types]`, `[review]`). Where the two disagree, `RULES.md` wins.

Five rules carry most of the weight (six, counting the enum/provenance rule below, which the same section turns on):

- **No business logic in `app/`.** Routes are thin Server Components that fetch via a module's `data/` and compose module `ui/` (RULES rule 11, `[review]`).
- **A module's `data/` is private to that module.** Other code imports its `domain/` or `ui/` surface; `app/` is the intended composition point that fetches across modules (RULES rule 8, `[lint]`) — and `app/` is also the only place that actually does (see §*Enforcement*).
- **`domain/` is pure** — rules with no I/O (RULES rule 14, `[review]`).
- **`shared/` never imports `modules/` or `app/`** (RULES rule 9, `[lint]`), and `modules/` never imports `app/`. Both are separate zones, so they are separate rules in the config, not one symmetric check — and the second is weaker in the config than the rule reads (see §The four forbidden edges).
- **No index barrels** — deep imports everywhere (RULES rule 13, `[review]`).
- **Only module `data/` layers may import `lib/supabase/database.types.ts`** (RULES rule 10, `[lint]`): raw columns never leave the mapper.

The request path these rules protect is [overview.md](overview.md); the schema and RLS functions the snapshot states rest on are [data-model-and-rls.md](data-model-and-rls.md).

## The four zones

| Zone | Holds | May import |
|---|---|---|
| `app/` | routes, layouts, Server Actions | any modules surface (including `data/`), `shared/`, the Supabase clients — not `database.types.ts` |
| `modules/<domain>/{data,domain,ui}` | one module per PRD FR | its own layers, other modules' `domain/` + `ui/`, `shared/`; from `data/` only, `lib/supabase` including `database.types.ts` |
| `shared/` | leaf types, presentational primitives, vocabulary, text and date helpers | `shared/` itself; nothing under `modules/` or `app/` |
| `lib/supabase/` | the external data boundary | external packages only |

Each rule closes a specific failure. `modules/tenancy/data/tenancy.ts` reaches `profiles` and `profile_tenant_memberships` through a mapper no other module can see, while screens import `getProfileSnapshot` and never `mapProfileRow`. A `shared/ui/` primitive that starts reading data or encoding a module rule has outgrown `shared/` (rule 15) and belongs in the owning module. Raw DB types stay behind the mapper, so a column rename never escapes `data/`.

The same reasoning covers the `Relationships: []` stubs in `database.types.ts`: supabase-js cannot infer embedded joins from them, so `as unknown as` row casts survive on **every** embedded join — `activity.ts`, `batches.ts` (`mapBatchRow`), `learners.ts` (both branches), `tenancy.ts` (`mapProfileRow`) and `users.ts`. The casts are a boundary seam, not a hole: all of them live in `data/`, and the header records adopting the generator's real `Relationships` as the way to retire them.

## Enforcement, and where it stops

The restrictions live in [`eslint.config.mjs`](../../eslint.config.mjs) under `import/no-restricted-paths`, plus review in PRs (RULES rule 7). The `domains` array at the top of that file generates one `data/`-privacy zone per module, so enforcement is only as complete as the array. The array's fourteen names (`auth`, `tenancy`, `batches`, `documents`, `attendance`, `lamr`, `billing`, `import-export`, `analytics`, `activity`, `notifications`, `settings`, `reports`, `shell`) currently match the fourteen `modules/` folders on disk exactly — a folder absent from the array has **no enforced boundary at all**, so a new module must be added there together with its directory. No test reads the array, so the match is kept by hand.

Because every per-domain zone is generated from an array entry, `data/**` is private *without a hand-written per-module exception*: the names are the whole policy.

The zones are written with `modules/!(${d})/**` as the **target**. A single zone's target set is therefore "any path that is not module `d`", so a module's own `data/` file importing a sibling `data/` file matches and lints clean, and same-module `data/` → its own `domain/` is legal anyway.

The consequence is larger than same-module layering. In [`eslint.config.mjs`](../../eslint.config.mjs) the per-domain zones, the `modules/`-from-`app/` zone and the `shared/`-from-`app/` zone all have a `from` and no `app/**` target; only the `database.types.ts` zone names `./app/**`, and there it is one of four targets alongside `./shared/**` and the module non-`data/` layers. So nothing a zone names is ever checked *against* code under `app/`: `app/` may read any module's `data/`, and it may also reach anything else a zone restricts. The per-domain restriction is likewise scoped to `modules/**`, so nothing under `shared/` may reach a `data/` folder. The `app/**` entry on the `database.types.ts` zone is the *blocked* side, which is what lets a route compose three modules' private `data/` layers while raw row types stay inside them.

The picture to hold is that the lint zones encode **import direction between layers and cross-module privacy**, not a containment rule for `app/`. `app/` is where the rules are *paid off*: it is the layer allowed to join modules, so it is the layer that composes.

A red lint error here is the diagnostic, not an obstacle: it means the feature needs another module's rows, and the fix it names is "import its `domain/` or `ui/` surface, or fetch in `app/`". The wrong fix is to paste the mapper across or to widen the zone.

**`lib/supabase/` is the external data boundary, and it has two clients.** [`lib/supabase/server.ts`](../../lib/supabase/server.ts) builds the anon-key client and attaches the caller's Clerk session token through the `accessToken` callback, throwing `NO_CLERK_TOKEN_MESSAGE` (exported so a caller can tell "not signed in" from "token rejected") instead of degrading to an anonymous query that RLS would answer with zero rows and no error. [`lib/supabase/service.ts`](../../lib/supabase/service.ts) holds the RLS-bypassing service-role client, reserved for trusted server-to-server work with no session to scope by — `modules/auth/data/provisioning.ts` is its only importer. Every `modules/*/data/` file, including the write halves (`tenancy/data/users.ts`, `tenancy/data/schools.ts`) and `import-export/data/learnerImport.ts`, stays on the anon client so RLS decides.

```mermaid
flowchart LR
    APP["app/"] --> MOD["modules/&lt;domain&gt;/{ui,domain,data}"]
    MOD --> SH["shared/"]
    MOD -- "only data/" --> LIB["lib/supabase/ (server | service)"]
    SH -.-x MOD2["another module's data/"]
    MOD -.-x APP2["app/ (no zone; nothing imports it)"]
```

Solid arrows are legal directions; the crossed dashed edges are the rejected ones — the `app/` one only because nothing below `app/` does it today, not because a zone blocks it.

### The four forbidden edges

RULES rules 7–10 promise never means never:

| Edge | Why | Signature |
|---|---|---|
| `modules/*/data → another module's data/` | the other mapper is an internal detail; a `domain/` import or a caller parameter beats coupling two private layers | generated zone per domain, `modules/**` only |
| any layer but `data/ → lib/supabase/database.types.ts` | columns must not leak past the mapper | the target set lists `./app/**`, `./shared/**` and both module non-`data/` layers |
| `shared/ → modules/` | `shared/` would stop being a leaf and start a cycle | same, `shared/**` target |
| `shared/, modules/ → app/` | `app/` is the composition root | same `from`, no `app/**` target (below) |

The `app/` row is the one target set that is *not* written down: **no zone targets `./app/**` as a target** — the whole config names `app/` only as the `from` of the `shared/`-imports-`app/` and `modules-imports-`app/` zones — so any file under `app/` may import anything any other zone restricts and still lint clean. Concretely: `app/` reads `modules/*/data/**` directly all over (the dashboard layout, both `tenant-access.ts` and `tenant-scope.ts`, `overview`, `trainer`, the `/t/[tenantCode]` action, `users/new/actions.ts`, `schools/new` and its action) — exactly the composition RULES rule 8 permits. **No file under `modules/` imports `@/app/` at all**, so the `modules → app` zone is currently a backstop rather than a constraint anything bumps into. Treat "nothing below imports `app/`" as review-only.

One more edge is written down and unenforced: `shared/ → lib/supabase/server` (a client, distinct from the row types). [`shared/README.md`](../../shared/README.md) and RULES rule 7 state the `shared → lib/supabase` direction, but no zone in `shared/`'s `from` set names `lib/supabase/server.ts`, and no `shared/` file imports it — the only `shared/` imports are relative siblings (`./Icon`, `./EmptyState`) plus `shared/types` in `vocab.ts` — so a primitive that started querying would lint clean.

## `data/` — private, and the layer every fetch goes through

`data/` is the layer that talks to Supabase and the only one allowed to import the generated row types (rule 10); `lib/supabase/` builds the clients, so a `data/` function's whole job is a query whose rows RLS has already scoped, a mapper to UI domain objects, and a discriminated snapshot instead of a throw. RLS, not the mapper, does the role omission — `mapBatchRow` stays unaware of the caller and hands full batch records to whoever asked, which is why trainer-facing routes resolve `resolveTrustedRole` and redirect before fetching (rule 5).

Every read function follows this order, from `modules/batches/data/batches.ts` (rule 17 names it the reference):

1. `if (!isSupabaseConfigured()) return { status: 'unconfigured' }` — **first**, so a missing env var never masquerades as a query failure and no client is constructed without env vars.
2. `try { … }` around `createSupabaseServerClient()` and the query; both can throw.
3. On success, map rows and return `{ status: 'ok', … }` with the mapped rows plus a freshness pair.
4. On a Postgrest `error`, return `{ status: 'sync-failed', error }` with the raw message kept server-side.
5. In `catch`, return `sync-failed` with `err instanceof Error ? err.message : 'unknown error'` — the message, not `String(err)`, so a stack frame never reaches the notice.

The `catch` is load-bearing: [`lib/supabase/server.ts`](../../lib/supabase/server.ts) *throws* `NO_CLERK_TOKEN_MESSAGE` from its `accessToken` callback when Clerk issues no token rather than degrading to an anonymous read, so a broken auth chain lands in step 5 instead of a confident empty result.

Beyond member privacy, `data/` is also where a module keeps contracts that must not be loaded elsewhere. The learner roster is a separate file (`learners.ts`) for that reason: it selects contact and employment columns, so the report route that consumes it is trainer-denied and folds the roster into the batch list at the route. T2MIS projection is the mirror image — `shared/types.ts`'s `ScholarRow` is shaped as a terminal-report row, and the mapper is the only bridge from a `learner_details` row. The same roster also shows the line visually: `learners.ts`'s entire import list is the Supabase server client, `database.types`, `shared/types` and one `domain/` file (`import-export/domain/t2mis` for `ageOn`) — exactly the shape a `data/` file may have.

Mappers are exported for tests and mark schema gaps with `TODO(contract)` defaults guarded by `orEmpty`/`orZero`, so a runtime null cannot put `NaN` into a progress bar. Derive-layer sentinels keep bad dates out of downstream math: `daysUntil` returns `Number.POSITIVE_INFINITY` for a missing or unparseable date (the "no known deadline" sentinel that sorts last and never trips `urgencyTier`), and `completedSessions` — the other half of the same contract — returns `null` rather than `0` while either half is missing (`total_sessions`, or any attendance row), because PostgREST answers an empty embed with `[]` and "not recorded" must not scroll as "nothing done".

## `domain/` — pure rules, the only cross-module surface

`domain/` holds functions and types with no I/O — input in, output out, no `await` (rule 14). `modules/tenancy/domain/access.ts` maps a `Profile` to an access verdict; `modules/batches/domain/metrics.ts` maps a `Batch[]` to `DashboardMetrics`; `modules/documents/domain/compliance.ts` maps records plus a catalog to compliance figures.

`domain/` being the only importable surface shapes design. `deriveDashboardMetrics` needs document compliance from another module, so it sits in `domain/`; because it is pure over a `Batch[]` the caller already loaded, the dashboard route and any other caller of it cannot disagree. `deriveTrainerMetrics` then strips the four billing keys from the returned object itself rather than typing them away (rule 5). The trainer dashboard fetches through `batches/data` with **no** tenant filter at all — RLS already limits batches to the caller's schools — proving scope is a selection parameter, present or absent, never authorization (rule 2).

When two modules need one rule, it moves into one `domain/` layer and the other imports it — never into `shared/`, which cannot import modules. `modules/batches/data/learners.ts` importing `ageOn` from `modules/import-export/domain/t2mis` is the runtime example. ADR-004 D6 applies the same rule to document compliance: it lives only in `modules/documents/domain/compliance.ts`, and both `modules/billing/data/billing.ts` and `modules/billing/domain/packets.ts` import `isDocOnFile` from there rather than re-deriving it. In the other direction `billing/data/billing.ts` pulls `billingGate` from its own `domain/readiness`, which is also what `batches/ui` reaches for — a `data/` file importing a sibling `domain/` is legal and lint-clean.

Where two private `data/` layers need each other, the join goes to `app/`. `app/(dashboard)/t/[tenantCode]/actions.ts` composes auth, `batches` and `activity` — three modules that cannot import each other — and states the write-side form in four parts: **validate through a module's `domain/`, write through its `data/`, return a discriminated state, never throw**. `app/(dashboard)/tenant-access.ts` and `tenant-scope.ts` are the same join on auth plus tenancy. The `app/` join is also where tenancy's field becomes plural: the roster (`learners.ts`), `documents/domain/compliance.ts` and `billing/data/billing.ts` all absorb one school through a single `tenantId` parameter rather than each growing its own resolver.

The alternative is hand-kept duplication: `batches/data/batches.ts` re-implements `documents/data/documents.ts`'s document mapper and says so in its header, because two private `data/` layers may not import each other.

## `ui/` — domain-aware, query-free

`ui/` renders domain types and may read domain helpers, but performs no queries. It may import its own module's `domain/` and `shared/ui/` primitives — real and load-bearing, since `StatusBadge`, `ProgressBar`, `EmptyState` and `Icon` are all reached from `modules/*/ui/` — never `database.types.ts`, and in principle never a `data/` layer. Cross-module reads from `ui/` go to the other module's `domain/` — `BatchCard` and `BatchModal` importing `billing/domain/readiness`, `TableView` and `DocumentStatusDonut` importing `documents/domain/compliance` — which is what keeps `ui/` query-free.

One caveat on the "never a `data/` layer" half: lint does not enforce it from `ui/`, and `BillingQueueView` and `BillingStatementModal` in fact import the `BillingCard` **type** from `billing/data/billing`. That is a type-only import on the already-mapped shape, not a query, so the invariant is intact in substance — but it means a `data/` file's exported type is a de-facto `ui/` surface, and a future non-type import there would move a fetch into a component. A `ui/` file that names a `Database['public']['Tables']…Row` in its own signature has re-exported the schema to every caller. Once a screen exists, its visual rules are RULES §4, rules 21–26, including rule 24's six states.

## `shared/` — leaf level, never module-aware

`shared/` is a fixed set: `shared/types.ts` (the single hand-written UI domain type file, with `Batch` a hub referencing several other domains), `shared/ui/` (props-only primitives), `shared/vocab.ts` (closed TESDA vocabulary — `EGACE_STAGES` and `EMPLOYMENT_STATUSES` live there), `shared/text.ts` (`pluralize`, `initials`), `shared/dates.ts` (ISO parsing and display, each form carrying the year, with a date-only string pinned to UTC so it never shifts a day). Its total import list is relative `shared/ui/` siblings, `react`/`next` packages and one `@/shared/types` — no module, no `app/`, no `database.types.ts`, and nothing from `lib/` at all, so the `shared → lib/supabase` arrow in the general rule is aspirational rather than exercised.

`shared/vocab.ts`'s header is the clearest statement of *why* `shared/` exists at all: `EMPLOYMENT_STATUSES` has consumers in `modules/reports` (`domain/employment.ts`, two `ui/` files) and `EGACE_STAGES` in both `modules/reports/ui` and `modules/batches/ui/dashboard`, so a module `domain/` home would invert the import direction — and `shared/` cannot import `modules/` to reach one. It holds terms only; the rules operating on them belong in a module `domain/`.

Two pieces of drift sit in `shared/`: `README.md` still lists a `mocks/` directory that the mock-data retirement deleted and still frames rule 16's per-module type split as blocked, and `types.ts`'s header still calls the types a contract with the removed seed dataset while every mapper now binds them to generated rows. Rule 16 is marked resolved, so a per-module split is unblocked; `Batch`'s hub role is the remaining argument for one file.

## The snapshot union: `ok` | `sync-failed` | `unconfigured` (plus `no-tenant-access`)

Every data function returns a discriminated union the caller must narrow before touching rows:

- `ok` — mapped rows plus the freshness pair.
- `sync-failed` — the query errored or the client threw; `error` kept for logging only.
- `unconfigured` — no Supabase env; not an error, just "nothing wired yet".
- `no-tenant-access` — **never returned by a query** (rule 19 names only three), because RLS answers an unattached caller with a *successful empty read*.

No branch returns fixture data, so `selectBatchesForDisplay` collapses every non-`ok` status to `[]` and the route must inspect status before choosing which empty-looking screen to render. `ok` carries `dataAsOf` (newest `updated_at`, i.e. edit recency) and `fetchedAt` (the moment of the read, which is what the "Data as of" label prints, since recency is not staleness); a non-`ok` snapshot carries neither and the label degrades to "not available". `ActivitySnapshot`'s `ok` carries only `events` and `hasMore`, so a feed has no stamp at all.

### `withTenantAccess`, the fold

`no-tenant-access` is folded in at the route by `withTenantAccess(snapshot, access)` in `modules/tenancy/domain/access.ts`. It replaces **only** an `ok` snapshot, so a real `sync-failed`/`unconfigured` is never rewritten, and it treats access `unknown` ("could not check") as a no-op. That asymmetry is the whole point: "you belong to no school" is the tidier story, and substituting it for a broken fetch would bury the real error.

The fold lives in a *module's* `domain/` precisely so any contract consumer may import it — another module's `data/` is private (rule 8), and only `domain/` crosses a boundary. It is a separate argument rather than something a `data/` layer computes because the entity contract owning the rows knows nothing about membership and cannot reach tenancy's `data/`.

Membership is never a new union member at the query level, but the tenant-scoped snapshots — `BatchesSnapshot`, `LearnersSnapshot`, `BatchDocumentsSnapshot`, `ActivitySnapshot` — declare `no-tenant-access` in their own type so the fold's result type-checks. Tenant-independent ones omit it: `DocumentRequirementsSnapshot` is program reference data, so an empty catalog there is a seeding gap, and `PlatformAdminSnapshot` has no membership dimension at all. A genuinely different *kind* of answer earns its own member instead: `not-found` on a profile snapshot, `validation-failed` on an import, `partial` on a write that saved some rows. `getBatches()` survives beside the snapshot for callers that cannot render a state; it narrows and throws, discarding the distinction — including throwing on `no-tenant-access`.

The verdict reaching the fold comes from one of two helpers and never from the screen: `tenantAccessOf(profile)` (pure, for a page holding a resolved scope) or `deriveTenantAccess(profileSnapshot)` (mapping `not-found` to `none` but `sync-failed`/`unconfigured` to `unknown`). `tenantAccessOf` cannot return `unknown` — a scope exists only for a caller with a membership. `requireScope` resolves the route scope, returns `null` for every non-`ok` status (deliberately not `notFound()`, because layouts and pages render in parallel and a thrown 404 could race the layout's friendlier state), and hard-redirects a role `trainer` to `/trainer` before any office page fetches — checked in the page path rather than the layout, since a layout does not re-run on every navigation. The `/t/[tenantCode]` segment layout runs `resolveRouteScope` on the same cached read and, for every non-`ok` status, renders that reason in the order `ok` (children) → `no-tenant-access` → `unknown` → `not-a-member`, giving only `unknown` a retry state.

## Guard ordering — the first failure mode

A screen holds only narrowed rows by the time it renders, so a mis-guard is silent: `sync-failed` and `no-tenant-access` both look exactly like "zero rows". The fixed order is:

1. **denied** — a hard role redirect first; nothing else matters.
2. **`sync-failed` with zero rows** — the retry banner must beat "no batches yet".
3. **`no-tenant-access`** — an import action is useless without a school.
4. **empty** — a real fact about a reachable school.
5. **no-results** — the client island's filtered-to-nothing state, not a snapshot fact.

`…/(sections)/batch-cards/page.tsx` and `table-view/page.tsx` fold the verdict first, then return the sync-failed `InfoCallout` **before** `NoTenantAccessState` **before** `EmptyState` — the callout deliberately inside the zero-row branch so a stale-but-populated screen keeps its rows. `dashboard/page.tsx`'s `guardState` runs the `?state=denied` preview → `syncFailed && batchCount === 0` → `noTenantAccess || forcedState === 'no-tenant-access'` → empty. `billing` and `report` hold the profile snapshot they already fetched for their trainer redirect and call `deriveTenantAccess` on it, deriving `syncFailed` from `snapshot.status === 'sync-failed' || forcedState === 'sync-failed'` (and ORing the roster status on `report`) so a preview cannot outrun the real status.

`report` is the exception to "callout inside the zero-row branch": it renders `SyncFailedCallout` above its content in the populated branch too, because loaded batches with a dead roster is a `sync-failed` *second* snapshot the batch status does not cover — and it still orders the callout before the `no-tenant-access`/`EmptyState` pair inside the zero-row branch. Two further routes depart:

- `analytics` keeps the callout and the access state as independent conditions and gates the chart grid on `status !== 'no-tenant-access' && !(syncFailed && batches.length === 0)`, so rendered precedence is still failure-before-empty without relying on the fold trick.
- `…/(sections)/documents/page.tsx` returns `NoTenantAccessState` **unconditionally**, ahead of every other rendering, because the matrix has no honest shape for someone with no school: an all-blank grid reads as "missing every document". It passes `syncFailed` down for the view to surface instead.

Rule 19 is satisfied by *wrapping* the fetch in the fold, not by ordering alone — which is exactly why the order is the layer rule 19 warns about: the fold guarantees a real failure survives as `sync-failed` even for a caller with no school, and a clause list trimmed to `EmptyState` first would swallow the banner in every route. Nothing type-enforces the order and no test renders the pages, so a mis-order is caught only in review.

## The enum bridge — totality, not the map

Every DB `Row` field a domain type names differently is translated in the mapper through a **total (non-`Partial`) map**, so a new DB enum variant fails compilation until its UI treatment is settled (rule 18). `DB_TO_UI_STAGE` in `batches.ts`, typed `Record<DbLifecycleStage, LifecycleStageKey | null>`, is the canonical example and the one rule 18 names: `null` is itself a decision, and its two entries differ — `deriveLifecycle` reads `completed` as everything done and `blocked` as nothing active. The same file handles the bridge asymmetries: `entre` is a UI-only stage present in `UI_PIPELINE` and absent from the map (so it renders `done` for every batch past `training`, which the comment above the map's "omitted" wording understates), and DB `blocked` surfaces as UI `pending` through a hand-written `normalizeStatus` ternary with a `TODO(contract)`.

The discipline repeats in three flavours — DB → UI label/role maps (`ASSESSMENT_RESULT_TO_UI`, `DB_TO_UI_ROLE`, activity's action→tone map), a UI → DB write map (`UI_TO_DB_ROLE`, which is why the UI-only `owner` role cannot be written at all), and coverage maps inside `domain/` (`EVIDENCE_REJECTION_COPY`, so a new rejection reason cannot ship without copy). Direction is a decision: a total DB → UI map accepts the DB enum as the contract's vocabulary, while a total UI → DB map puts the burden on the new UI value; a `Partial` there would silently drop it.

The deliberate exception is configured data rather than a closed enum: `DOCUMENT_ICONS` is a `Partial` map with a generic fallback because `document_key` is per-program configured, and `Record<string, …>` is the right type for the qualification-keyed billing tables.

## Writing data

Writes cannot return rows, so they use a *result union* with the same discipline: an outcome discriminant plus payload, never a throw. Failure classification is done once, in the data layer. `modules/tenancy/data/users.ts` carries `RLS_VIOLATION = '42501'` and funnels both of its writes through a private `writeFailureSnapshot`, which turns a Postgres `insufficient_privilege` (what an RLS `with check` failure raises) into `denied`; an UPDATE that returns no row is also `denied`, because PostgREST does not error on an RLS-blocked UPDATE — the row simply does not match the policy's `using` clause and zero rows come back — which is why the statement chains `.select('id')` and treats an empty result as a refusal rather than a success. `modules/tenancy/data/schools.ts` makes the same `42501` → `denied` call on its `create_school` RPC. Only genuine transport failures become `sync-failed`, so an RLS refusal never reads as a broken connection.

Each union carries the causes that need *different screens* and no others: `UserAssignmentSnapshot` adds `not-registered` (invite instead — the other half of the flow, not an error, and `app/(dashboard)/users/new/actions.ts` treats it as a `null` form state so the action falls through to the Clerk invitation) and `CreateSchoolResult` adds `duplicate-code` for the operator to fix; `schools.ts`'s header says outright that the three failures are told apart because they need three different screens. `PlatformAdminSnapshot` has no `denied` at all, because "not an operator" is a legitimate `ok` answer; `isPlatformAdmin()` collapses both failure states to `false` for the sidebar, while `schools/new`'s page and action call the snapshot directly. `LearnerImportSnapshot` uses `partial` when some rows saved, since its tables are written in separate requests with no rollback.

A `data/`-layer write can also report a combined state: `setBatchRqmCode` marks a `select('id')` that returns no row as `{ status: 'conflict-or-denied' }` — one status for two causes, a concurrent edit and an RLS refusal, deliberately indistinguishable because both are resolved by reloading. The action's copy names both readings, so a policy that matched nothing surfaces as a state the form explains rather than an error or a silent success. `duplicate` comes from `23505` on the write (there is no pre-check), which is why the code has to be unique at the schema rather than by round trip; `sync-failed` on this result carries no `error` field at all and the raw error goes to `console.error` on both the error and the `catch` path.

The action behind it re-resolves the school from the URL code against the caller's own memberships (no tenant id is read from the form) and returns `SAVE_FAILED` on an `unknown` scope, `DENIED` on any other non-`ok` scope and on a non-admin/coordinator trusted role, so "could not check" is never a refusal; validation runs `checkRqmCode` in `batches/domain/` before the write; the activity append happens after it, and a re-save of the same value skips the log entry entirely. Both checks are defence in depth — the `batches` UPDATE policy remains the boundary (rule 2: a `.eq('tenant_id', …)` selects, it never grants).

Form states are declared in `domain/`, not in the action, because a `ui/` form needs the type and `ui/` may not reach into `app/` (`RqmFormState`, `CreateUserFormState`, and `modules/tenancy/domain/userAccess.ts`'s `AssignableRole` — deliberately narrower than `UserRole`, which is why `UI_TO_DB_ROLE` is total over the assignable set only). Import and export details are [reporting-and-export.md](../workflows/reporting-and-export.md).

## ULI is a key by value, not by row

`learners` stays tenant-scoped: the same person at two schools is two `learners` rows carrying the same `uli`, so cross-school double-enrollment detection is not a property of this model. What `20261111120000` adds is narrower — a partial unique index on `(tenant_id, batch_id, uli) where uli is not null`, one learner once per batch. `learner_identities` (uli primary key, deliberately unpopulated) is only the planned cross-tenant seam. Because the index is partial it is not a legal `on conflict` target for a supabase-js upsert, so reconciliation is application code; the import reconciles inside one batch and rejects a ULI repeated in the file, so the index is never what fails. Schema details are in [data-model-and-rls.md](data-model-and-rls.md).

## The reference implementation, and its tests

`modules/batches/data/batches.ts` is the file to copy: a private join-row type, a pure exported `mapBatchRow` as the only place a column name appears, the date and lifecycle helpers, the `cache()`d snapshot with an optional `tenantId` (selection on top of RLS), the display adapter, and the write half beside the mapper that reads the same column. `cache()` matters because a layout and its page may both ask within one request; it keys on the argument, so a page must not assume the unscoped call warmed its school's snapshot. `getProfileSnapshot` and `getPlatformAdminSnapshot` are cached for the same reason, and the latter is asked at two resolutions in that one request — a boolean for the layout's nav, the full status on `schools/new`'s page and its action — so the boolean helper's docblock forbids it in those two places. Neither cache makes an answer trustworthy for a write: actions re-read through `getPlatformAdminSnapshot` or `resolveRouteScope`, and RLS stays the boundary.

[`tests/unit/batches.test.ts`](../../tests/unit/batches.test.ts) exercises the reference end to end: a fixture typed `Parameters<typeof mapBatchRow>[0]` so it follows the signature, per-field assertions, an unavailable value asserted `null` rather than a fabricated zero, both halves of the `completedSessions` contract, and `selectBatchesForDisplay` asserted to return `[]` for `unconfigured`/`sync-failed` while an `ok` snapshot with zero rows stays authoritative. `tenant-access.test.ts` pins the fold directly — `not-found` → `none`, failures → `unknown`, and a real failure left untouched. `rqm-action.test.ts` drives the action with each module's `data/` mocked and pins the refusal ordering — `not-a-member` and a `viewer` both deny without writing, and `unknown` yields an error rather than a denial — plus the `saved` path and the `logFailed` degradation. It stubs `setBatchRqmCode` itself, so `conflict-or-denied` and `duplicate` are never exercised; the same is true of the `users.ts` write half, whose only indirect coverage is `escapeLikePattern` in `user-access.test.ts` (the wildcard escaping that stops a lookup assigning access to the wrong person).

What is *not* pinned is the guard order: no test renders a page, and the adapter tests never reach `no-tenant-access`. That is the failure mode this page exists for.

## Failure modes recap

| Failure | Symptom | Guard |
|---|---|---|
| `empty` checked before `sync-failed` | retry banner swallowed behind "no batches yet" | status checked first; rows collapse to `[]` |
| `empty` before `no-tenant-access` | caller told to import with no school | fold runs before rendering; `documents` returns it unconditionally |
| `withTenantAccess` rewriting a non-`ok` snapshot | real failure hidden behind "no school" | fold rewrites `ok` only |
| `unknown` access rendered as `none` | "no school" when the check merely failed | `unknown` untouched |
| throwing from a data function | digest-only error, nothing to render | union instead of throw |
| a `Partial` enum map | new DB variant silently `undefined` | total maps, compile error |
| `isPlatformAdmin()` on a route or action | `sync-failed` and "not an operator" collapse to one `false` | call `getPlatformAdminSnapshot` and branch (both `schools/new` files do) |
| a `data/` or `ui/` import of `database.types.ts` | schema reaches a component and the mapper stops being the only column name | rule 10's zone: only a `data/` layer may import it |
| treating a zero-row write as success | RLS refusal reads as saved or as a broken connection | `denied` / `conflict-or-denied` states, keyed off `42501` and the empty `select` |
| relying on the partial ULI index as an upsert target | `on conflict` never fires | reconcile in JS, index as backstop |
| trusting the zone for same-module `data/` imports | sibling `data/` → `data/` lints clean because the target set excludes the module | treat rule 8 as cross-module; `domain/` is the surface |
| a new module missing from the `domains` array | its `data/` is silently importable everywhere, and there is no test that would say so | add the name with the folder |
| something below `app/` importing `app/` | still lints clean; the graph inverts quietly | review it — nothing under `modules/` does today |
| a `shared/` file reaching for a client | lints clean, yet `shared/` gains a data layer | keep `shared/` to types, vocab, text, dates |
| `ui/` typing a prop with a generated `Row` | schema re-exported; mapper stops being the only column name | import `shared/types.ts` or `domain/` (a type imported from a `data/` file lints clean, so it is review) |
| `app/` treated as lint-restricted | a `shared/` or module file imports `app/` and still lints clean | no zone targets `app/**`; review the rest |

## Extending the pattern

**New read contract:** add the type to `shared/types.ts`; create `modules/<domain>/data/<entity>.ts` following the reference; add a union member only if it is distinct in kind, keep the freshness pair on `ok` only, never produce `no-tenant-access` from the query but declare it on tenant-scoped snapshots so the fold type-checks; test with a `Parameters<typeof map…>[0]` fixture and guard failure-before-empty in the route.

**New enum column:** add a total map in the direction the data moves and let the compiler drive the call sites; use a `Partial`/`Record<string, …>` with a fallback and say so in a comment when the column is configured data.

**New write path:** return a result union, keep raw errors server-side, check `denied` distinctly, name a combined state where an RLS refusal and a concurrent change are indistinguishable, validate in `domain/`, re-resolve school and role on the server, and put the action in `app/` if it touches more than one module's `data/`.

**New module:** create `modules/<name>/{data,domain,ui}` **and** add the name to the `domains` array, since the array entry is the only thing that generates the boundary.

**New module value consumed by two modules:** put it in `shared/vocab.ts` (or `shared/types.ts`) only if it is a term or a leaf type — `shared/` may not import `modules/`, so a module home would invert the direction; put the rule that *operates* on it in one module's `domain/` and let the other import that.

## Related

- [Data model and RLS](data-model-and-rls.md) — schema, the ULI index, the RLS helpers the snapshot states rest on, and the `database.types.ts` regeneration contract (rule 20).
- [Overview](overview.md) — where these layers sit in a request.
- [Tenancy](../modules/tenancy.md) — the module that owns membership, the access verdict and the fold.
- [Quickstart](../quickstart.md) — how to exercise a `data/` layer and its tests locally.
- [Batches and lifecycle](../modules/batches-and-lifecycle.md) — the reference implementation in context.
- [User provisioning and membership](../workflows/user-provisioning-and-membership.md) — the admin write path, its result unions and its form states.
- [`RULES.md` §4](../../RULES.md) — the visual rules (rules 21–26) that govern a screen once one exists; there is no separate design-system page any more.
