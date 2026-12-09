---
type: Reference
title: Module Boundaries and the Data Layer Pattern
description: How TVI-CAMS splits code into app/, modules/<domain>/{data,domain,ui}, shared/, and lib/supabase — the lint-enforced import direction and never edges, the private data/ layer and its fetch → map → derive contract, the discriminated snapshot union with the withTenantAccess fold, and the guard ordering and total enum bridge that keep failures visible.
tags: [architecture, module-boundaries, data-layer, ddd, import-direction, eslint, supabase, snapshots, no-tenant-access, enum-bridge, write-path, guard-ordering]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-09T07:19:42.407Z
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
  - id: openwiki-source-886b912a26937e31a540838d
    resource: repo://modules/batches/ui/BatchModal.tsx
  - id: openwiki-source-a2deebc15e6ad791c1a8091d
    resource: repo://modules/batches/ui/dashboard/DocumentStatusDonut.tsx
  - id: openwiki-source-7cb36b33e9628c982ac3ac0f
    resource: repo://modules/batches/ui/TableView.tsx
  - id: openwiki-source-9a24e697708df788c06f44e3
    resource: repo://modules/billing/data/billing.ts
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
generated: { by: "openwiki/0.9.0", at: "2026-12-07T03:53:19.438Z" }
---

# Module Boundaries and the Data Layer Pattern

Code is grouped **by domain, not file type**. Every feature lives in `modules/<domain>/` split into three sub-layers (`data/`, `domain/`, `ui/`), and the whole tree sits inside a four-layer hierarchy with a one-way import direction: `app → modules → shared → lib/supabase`. [`CLAUDE.md`](../../CLAUDE.md) §Architecture explains the *why*; [`RULES.md`](../../RULES.md) §2–§3 states the *what* as checklist rules (7–10 the import graph, 17–19 the data layer), each tagged with its enforcement level (`[lint]`, `[types]`, `[review]`). Where the two disagree, `RULES.md` wins.

Six rules carry most of the weight:

1. **No business logic in `app/`.** Routes are thin Server Components that fetch via a module's `data/` and compose module `ui/` (rule 11, `[review]`).
2. **A module's `data/` is private to that module.** Other code imports its `domain/` or `ui/` surface; only `app/` may fetch from any module's `data/` (rule 8, `[lint]`).
3. **`domain/` is pure** — rules with no I/O (rule 14, `[review]`).
4. **`shared/` never imports `modules/` or `app/`** (rule 9, `[lint]`). Both directions are separate zones, so the prohibition is two entries in the config, not one symmetric check.
5. **No index barrels** — deep imports everywhere (rule 13, `[review]`).
6. **Only module `data/` layers may import `lib/supabase/database.types.ts`** (rule 10, `[lint]`): raw columns never leave the mapper.

The request path these rules protect is [overview.md](overview.md); the schema and RLS functions the snapshot states rest on are [data-model-and-rls.md](data-model-and-rls.md). The four-zone model below is the *shape*; the failure modes it prevents are recapped at the end.

## The four zones

| Zone | Holds | May import |
|---|---|---|
| `app/` | routes, layouts, Server Actions | any modules surface (including `data/`), `shared/`, the Supabase clients — not `database.types.ts` |
| `modules/<domain>/{data,domain,ui}` | one module per PRD FR | its own layers, other modules' `domain/` + `ui/`, `shared/`; from `data/` only, `lib/supabase` including `database.types.ts` |
| `shared/` | leaf types, presentational primitives, vocabulary, text and date helpers | `shared/` itself and `lib/supabase` — nothing under `modules/` or `app/` |
| `lib/supabase/` | the external data boundary | external packages only |

Each rule closes a specific failure. `modules/tenancy/data/tenancy.ts` reaches `profiles` through a mapper no other module can see, while screens import `getBatchesSnapshot` and never `mapBatchRow`. A `shared/ui/` primitive that starts reading data or encoding a module rule has outgrown `shared/` (rule 15) and belongs in the owning module. Raw DB types stay behind the mapper, so a column rename never escapes `data/`.

The same reasoning covers the `Relationships: []` stubs in `database.types.ts`: supabase-js cannot infer embedded joins from them, so `as unknown as` row casts survive in six `data/` files (`activity.ts`, `batches.ts`, `learners.ts`, `tenancy.ts`, `users.ts` and, for its embedded-select mappers, `documents.ts`). The casts are a boundary seam, not a hole: all of them live in `data/`, and the header names adopting the generator's real `Relationships` as the way out.

## Enforcement, and where it stops

The restrictions live in [`eslint.config.mjs`](../../eslint.config.mjs) under `import/no-restricted-paths`, plus review in PRs (RULES rule 7). The `domains` array at the top of that file generates one `data/`-privacy zone per module, so enforcement is only as complete as the array. The array's fourteen names (`auth`, `tenancy`, `batches`, `documents`, `attendance`, `lamr`, `billing`, `import-export`, `analytics`, `activity`, `notifications`, `settings`, `reports`, `shell`) currently match the fourteen `modules/` folders on disk exactly — a folder absent from the array has **no enforced boundary at all**, so a new module must be added there together with its directory.

Because every per-domain zone is generated from an array entry, `data/**` is private *without a hand-written per-module exception*: the names are the whole policy. A name in the array with no folder, or a folder with no name, fails silently — the zone for a missing folder simply never fires.

The zones are written with `modules/!(${d})/**` as the **target**. A single zone's target set is therefore "any path that is not module `d`", so a module's own `data/` file importing a sibling `data/` file matches and lints clean: the documented rule is effectively *cross-module* only, and a reviewer is the guard for same-module layering. Same-module `data/` → its own `domain/` is legal anyway.

The zones are also enumeration-by-path, not authorization. No zone takes `app/**` as a target, so `app/` may read any module's `data/`; nothing under `shared/` may reach a `data/` folder. The one `app/**` target in the file sits in the `database.types.ts` zone — the *blocked* side — which is what lets a route compose three modules' private `data/` layers while raw row types stay inside them. What the config does **not** say is that `shared/` may reach a client under `lib/supabase`: the zone list's `from` values are `./modules/**`, `./app/**` and the one `database.types.ts` file, never `./lib/**`, so `shared/`'s `lib/supabase` allowance survives as prose in RULES rule 7 and `shared/README.md` rather than as a checked edge.

A red lint error here is the diagnostic, not an obstacle: it means the feature needs another module's rows, and the fix it names is "import its `domain/` or `ui/` surface, or fetch in `app/`". The wrong fix is to paste the mapper across or to widen the zone.

```mermaid
flowchart LR
    APP["app/"] --> MOD["modules/&lt;domain&gt;/{ui,domain,data}"]
    MOD --> SH["shared/"]
    MOD -- "only data/" --> LIB["lib/supabase/"]
    SH -.-x MOD2["another module's data/"]
    MOD2 -.-x APP2["nothing below reaches app/"]
```

Solid arrows are legal directions; the crossed dashed edge is the rejected one. The unenforced `shared/ → lib/supabase` allowance is deliberately not drawn.

### The four forbidden edges

RULES rules 7–10 promise never means never:

| Edge | Why | Signature |
|---|---|---|
| `modules/*/data → another module's data/` | the other mapper is an internal detail; a `domain/` import or a caller parameter beats coupling two private layers | generated zone per domain |
| any layer but `data/ → lib/supabase/database.types.ts` | columns must not leak past the mapper | same, targeted at `app/`, `shared/`, `modules/*/ui`, `modules/*/domain` |
| `shared/ → modules/` | `shared/` would stop being a leaf and start a cycle | same, `shared/**` target |
| `shared/, modules/ → app/` | `app/` is the composition root | same |

Nothing in the config stops `shared/` from importing `lib/supabase` — that direction is legal and unenforced, the opposite problem from the four rows above: no error tells a reviewer whether a helper in `shared/` has quietly become a data layer.

## `data/` — private, and the only fetch layer

`data/` is the only layer that talks to Supabase and the only one allowed to import the generated row types (rule 10). Its job: issue a query whose rows RLS has already scoped, map them to UI domain objects, and return a discriminated snapshot instead of throwing. RLS, not the mapper, does the role omission — `mapBatchRow` stays unaware of the caller and hands full batch records to whoever asked, which is why trainer-facing routes resolve `resolveTrustedRole` and redirect before fetching (rule 5).

Every read function follows this order, from `modules/batches/data/batches.ts` (rule 17 names it the reference):

1. `if (!isSupabaseConfigured()) return { status: 'unconfigured' }` — **first**, so a missing env var never masquerades as a query failure and no client is constructed without env vars.
2. `try { … }` around `createSupabaseServerClient()` and the query; both can throw.
3. On success, map rows and return `{ status: 'ok', … }` with the mapped rows plus a freshness pair.
4. On a Postgrest `error`, return `{ status: 'sync-failed', error }` — the raw message stays in the snapshot for logs, which is why a screen may only print a generic line and never `error` itself (rule 6).
5. In `catch`, return `sync-failed` with `err instanceof Error ? err.message : 'unknown error'` — the message, not `String(err)`, so a stack frame never reaches the notice.

The `catch` is load-bearing: [`lib/supabase/server.ts`](../../lib/supabase/server.ts) *throws* `NO_CLERK_TOKEN_MESSAGE` from its `accessToken` callback when Clerk issues no token rather than degrading to an anonymous read, so a broken auth chain lands in step 5 instead of a confident empty result. The union's whole purpose is to keep the failure *renderable*: a thrown error becomes a Next digest with nothing for the page to switch on.

Beyond member privacy, `data/` is also where a module keeps contracts that must not be loaded elsewhere. The learner roster is a separate file (`learners.ts`) for that reason: it selects contact and employment columns, so the report route that consumes it is trainer-denied and folds the roster into the batch list at the route. T2MIS projection is the mirror image — `shared/types.ts`'s `ScholarRow` is shaped as a terminal-report row fed from `learner_details`, and `mapLearnerRow` is the only bridge from the DB `LearnerRow`.

Mappers are exported for tests and mark schema gaps with `TODO(contract)` defaults guarded by `orEmpty`/`orZero`, so a runtime null cannot put `NaN` into a progress bar. Derive-layer sentinels keep bad dates out of downstream math: `daysUntil` returns `Number.POSITIVE_INFINITY` for a missing or unparseable date (the "no known deadline" sentinel that sorts last and never trips `urgencyTier`), and display formatters return `''` rather than `Invalid Date`.

## `domain/` — pure rules, the only cross-module surface

`domain/` holds functions and types with no I/O — input in, output out, no `await` (rule 14). `modules/tenancy/domain/access.ts` maps a `Profile` to an access verdict; `modules/batches/domain/metrics.ts` maps a `Batch[]` to `DashboardMetrics`; `modules/documents/domain/compliance.ts` maps records plus a catalog to compliance figures.

`domain/` being the only importable surface shapes design. `deriveDashboardMetrics` needs document compliance from another module, so it sits in `domain/`; because it is pure over a `Batch[]` the caller already loaded, the dashboard route, the trainer page's metrics row and `overview.ts` (per school) all call one function and cannot disagree. `deriveTrainerMetrics` then strips the four billing keys from the returned object itself rather than typing them away (rule 5). The trainer page fetches through `batches/data` with **no** tenant filter at all — RLS already limits batches via `can_read_batch` — proving scope is a selection parameter, present or absent, never authorization (rule 2).

When two modules need one rule, it moves into one `domain/` layer and the other imports it — never into `shared/`, which cannot import modules. `modules/batches/data/learners.ts` importing `ageOn` from `modules/import-export/domain/t2mis` is the runtime example; its entire import list is the Supabase server client, `database.types`, `shared/types` and that one `domain/` file.

Where two private `data/` layers need each other, the join goes to `app/`. `app/(dashboard)/t/[tenantCode]/actions.ts` composes tenancy's scope resolution, `batches` and `activity` — three modules that cannot import each other — and states the write-side form in four parts: **validate through a module's `domain/`, write through its `data/`, return a discriminated state, never throw**. `app/(dashboard)/tenant-access.ts` and `tenant-scope.ts` are the same join on the read side (auth's `getAuthUserId` plus tenancy's `getProfileSnapshot`), encoding no rule themselves.

The alternative is hand-kept duplication: `batches/data/batches.ts` re-implements `documents/data/documents.ts`'s document mapper and says so in its header, because two private `data/` layers may not import each other.

## `ui/` — domain-aware, query-free

`ui/` renders domain types and may read domain helpers, but performs no queries. It may import its own module's `domain/` and `shared/ui/` primitives — real and load-bearing, since `StatusBadge`, `ProgressBar`, `EmptyState` and `Icon` are all reached from `modules/*/ui/` — never a `data/` layer, and never `database.types.ts`. A `ui/` file typing props with a `Database['public']['Tables']…Row` has re-exported the schema to every caller. Cross-module reads from `ui/` go to the other module's `domain/` (`TableView.tsx` importing `documents/domain/compliance` and `billing/domain/readiness`), never its `data/`. Once a screen exists, its visual rules are RULES §4, rules 21–26.

## `shared/` — leaf level, never module-aware

`shared/` is a fixed set: `shared/types.ts` (the single hand-written UI domain type file, with `Batch` a hub referencing several other domains), `shared/ui/` (props-only primitives), `shared/vocab.ts` (closed TESDA vocabulary), `shared/text.ts` (`pluralize`), `shared/dates.ts` (ISO parsing and display, each form carrying the year and pinned to UTC so a date never shifts). Rule 9 blocks `modules/` and `app/`; rule 10 additionally keeps `database.types.ts` out. `shared/` may import `lib/supabase` and nothing deeper, though it currently imports nothing from `lib/` at all.

Two pieces of drift sit in `shared/`: `README.md` still lists a `mocks/` directory that the mock-data retirement deleted, and `types.ts`'s header still calls the types a contract with the removed seed dataset (`lib/data/seed.ts` and the design handoff's `data/seed.js`) while every mapper now binds them to generated rows. Rule 16's blocker (the seed dataset) is gone, so a per-module split is unblocked; `Batch`'s hub role is the remaining argument for one file.

## The snapshot union: `ok` | `sync-failed` | `unconfigured` (plus `no-tenant-access`)

Every data function returns a discriminated union the caller must narrow before touching rows:

- `ok` — mapped rows plus the freshness pair.
- `sync-failed` — the query errored or the client threw; `error` kept for logging only.
- `unconfigured` — no Supabase env; not an error, just "nothing wired yet".
- `no-tenant-access` — **never returned by a query**, because RLS answers an unattached caller with a *successful empty read*; it is only ever folded in downstream.

No branch returns fixture data, so `selectBatchesForDisplay` collapses every non-`ok` status to `[]` and the route must inspect status before choosing which empty-looking screen to render. `ok` carries `dataAsOf` (newest `updated_at`, i.e. edit recency) and `fetchedAt` (the moment of the read, which is what the "Data as of" label prints, since recency is not staleness); a non-`ok` snapshot carries neither and the label degrades to "not available". `ActivitySnapshot`'s `ok` carries only `events` and `hasMore`, so a feed has no stamp at all.

### `withTenantAccess`, the fold

`no-tenant-access` is folded in at the route by `withTenantAccess(snapshot, access)` in `modules/tenancy/domain/access.ts`. It replaces **only** an `ok` snapshot, so a real `sync-failed`/`unconfigured` is never rewritten, and it treats access `unknown` ("could not check") as a no-op. That asymmetry is the whole point: "you belong to no school" is the tidier story, and substituting it for a broken fetch would bury the real error.

The fold lives in a *module's* `domain/` precisely so any contract consumer may import it — another module's `data/` is private (rule 8), and only `domain/` crosses a boundary. It is a separate argument rather than something a `data/` layer computes because the entity contract owning the rows knows nothing about membership and cannot reach tenancy's `data/`. The generic is loose on purpose: `S extends { status: string }` lets one fold serve every contract without requiring a shared snapshot base, and the caller keeps its own narrow type.

Membership is never a new union member at the query level, but `BatchesSnapshot` and `LearnersSnapshot` both declare `no-tenant-access` in their own type so the fold's result type-checks. A genuinely different *kind* of answer earns its own member instead: `not-found` on a profile snapshot, `validation-failed` on an import, `partial` on a write that saved some rows. `getBatches()` survives beside the snapshot for callers that cannot render a state; it narrows and throws, discarding the distinction — including throwing on `no-tenant-access`.

The verdict reaching the fold comes from one of two helpers and never from the screen: `tenantAccessOf(profile)` (pure, for a page holding a resolved scope) or `deriveTenantAccess(profileSnapshot)` (mapping `not-found` to `none` but `sync-failed`/`unconfigured` to `unknown`). `tenantAccessOf` cannot return `unknown` — a scope exists only for a caller with a membership — so a page using it is trusting `requireScope`, while a caller of `deriveTenantAccess` can yield `unknown`. `requireScope` is the universal first statement of every office page, returns the validated scope or `null`, and performs the one hard trainer redirect to `/trainer`; on `null` the `/t/[tenantCode]` segment layout renders the reason from `resolveRouteScope` in the order `ok` → `no-tenant-access` → `unknown` → `not-a-member`, giving only `unknown` a retry state.

## Guard ordering — the first failure mode

A screen holds only narrowed rows by the time it renders, so a mis-guard is silent: `sync-failed` and `no-tenant-access` both look exactly like "zero rows". The fixed order is:

1. **denied** — a hard role redirect first; nothing else matters.
2. **`sync-failed` with zero rows** — the retry banner must beat "no batches yet".
3. **`no-tenant-access`** — an import action is useless without a school.
4. **empty** — a real fact about a reachable school.
5. **no-results** — the client island's filtered-to-nothing state, not a snapshot fact.

`…/(sections)/batch-cards/page.tsx` folds the verdict first, then returns the sync-failed `InfoCallout` **before** `NoTenantAccessState` **before** `EmptyState` — the callout deliberately inside the zero-row branch so a stale-but-populated screen keeps its rows. `dashboard/page.tsx`'s `guardState` runs the `?state=denied` preview → `syncFailed && batchCount === 0` → `noTenantAccess || forcedState === 'no-tenant-access'` → empty. `billing` and `report` hold the profile snapshot they already fetched for their trainer redirect and call `deriveTenantAccess` on it, deriving `syncFailed` from `snapshot.status === 'sync-failed' || forcedState === 'sync-failed'` (and ORing the roster status on `report`) so a preview cannot outrun the real status. `analytics` is the one departure: the callout and the access state are independent conditions and the chart grid is gated on `status !== 'no-tenant-access' && !(syncFailed && batches.length === 0)`, so rendered precedence is still failure-before-empty without relying on the fold trick.

Rule 19 is satisfied by *wrapping* the fetch in the fold, not by ordering alone — which is exactly why the order is the layer rule 19 warns about: the fold guarantees a real failure survives as `sync-failed` even for a caller with no school, and a clause list trimmed to `EmptyState` first would swallow the banner in every route. Nothing type-enforces the order and no test renders the pages, so a mis-order is caught only in review.

## The enum bridge — totality, not the map

Every DB `Row` field a domain type names differently is translated in the mapper through a **total (non-`Partial`) map**, so a new DB enum variant fails compilation until its UI treatment is settled (rule 18). `DB_TO_UI_STAGE` in `batches.ts`, typed `Record<DbLifecycleStage, LifecycleStageKey | null>`, is the canonical example and the one rule 18 names; the sibling maps are declared explicitly too — `Record<DbAssessmentResult, string>` and `Record<DbProfileRole, UserRole>`. `null` is itself a decision, and its two entries differ — `deriveLifecycle` reads `completed` as everything done and `blocked` as nothing active. The same file handles the bridge asymmetries: `entre` is a UI-only stage present in `UI_PIPELINE` and absent from the map (so it renders `done` for every batch past `training`, which the comment above the map's "omitted" wording understates), and DB `blocked` surfaces as UI `pending` through a hand-written `normalizeStatus` ternary with a `TODO(contract)`.

The discipline repeats in three flavours — DB → UI label/role maps (`ASSESSMENT_RESULT_TO_UI`, `DB_TO_UI_ROLE`, activity's action→tone map), a UI → DB write map (`UI_TO_DB_ROLE`, keyed on `AssignableRole`, which is why the UI-only `owner` role cannot be written at all), and coverage maps inside `domain/` (`EVIDENCE_REJECTION_COPY`, so a new rejection reason cannot ship without copy). Direction is a decision: a total DB → UI map accepts the DB enum as the contract's vocabulary, while a total UI → DB map puts the burden on the new UI value; a `Partial` there would silently drop it.

The deliberate exception is configured data rather than a closed enum: `DOCUMENT_ICONS` is a `Partial` map with a generic fallback because `document_key` is per-program configured, and `Record<string, …>` is the right type for the qualification-keyed billing tables.

## Writing data

Writes cannot return rows, so they use a *result union* with the same discipline: an outcome discriminant plus payload, never a throw. `WriteFailure` classification is explicit — `UserAssignmentSnapshot` and `CreateSchoolResult` translate Postgres `42501` to `denied` and a zero-row update to `denied` too, so an RLS refusal never reads as a broken connection, and only genuine transport failures become `sync-failed`. `PlatformAdminSnapshot` has no `denied` at all, because "not an operator" is a legitimate `ok` answer; `isPlatformAdmin()` collapses both failure states to `false` for the sidebar, while `schools/new`'s page and action call the snapshot directly to keep three separate screens. `LearnerImportSnapshot` uses `partial` when some rows saved, since its two tables are written in separate requests with no rollback.

A `data/`-layer write can also report a combined state: `setBatchRqmCode` marks a `select('id')` that returns no row as `{ status: 'conflict-or-denied' }` — one status for two causes, a concurrent edit and an RLS refusal, deliberately indistinguishable because both are resolved by reloading. The action's copy names both readings, so a policy that matched nothing surfaces as a state the form explains rather than an error or a silent success. `duplicate` comes from Postgres `23505`, not a pre-check.

The action behind it re-resolves the school from the URL code against the caller's own memberships (no tenant id is read from the form) and returns `SAVE_FAILED` on an `unknown` scope but `DENIED` on any other non-`ok`, so "could not check" is never a refusal; validate runs through `checkRqmCode` in `batches/domain/` before the write; the activity append happens after it and a failure degrades to `logFailed` on a `saved` state. Both checks are defence in depth — the `batches` UPDATE policy remains the boundary (rule 2: a `.eq('tenant_id', …)` selects, it never grants). The write never trusts the read: an `ok` snapshot from the same request is display input, and the action re-derives the scope it will act on.

Form states are declared in `domain/`, not in the action, because a `ui/` form needs the type and `ui/` may not reach into `app/` (`CreateUserFormState`). Import and export details are [report build and export](../workflows/reporting-and-export.md).

## ULI is a key by value, not by row

`learners` stays tenant-scoped: the same person at two schools is two `learners` rows carrying the same `uli`, so cross-school double-enrollment detection is not a property of this model. What `20261111120000` adds is narrower — a partial unique index on `(tenant_id, batch_id, uli) where uli is not null`, one learner once per batch. `learner_identities` (uli primary key, deliberately unpopulated) is only the planned cross-tenant seam. Because the index is partial it is not a legal `on conflict` target for a supabase-js upsert, so reconciliation is application code; the import reconciles inside one batch and rejects a ULI repeated in the file, so the index is never what fails. Schema details are in [data-model-and-rls.md](data-model-and-rls.md).

## The reference implementation, and its tests

`modules/batches/data/batches.ts` is the file to copy: a private join-row type, a pure exported `mapBatchRow` as the only place a column name appears, the date and lifecycle helpers, the `cache()`d snapshot with an optional `tenantId` (selection on top of RLS), the display adapter, and the write half beside the mapper that reads the same column. `cache()` matters because a layout and its page may both ask within one request; it keys on the argument, so a page must not assume the unscoped call warmed its school's snapshot. `getProfileSnapshot` and `getPlatformAdminSnapshot` are cached for the same reason, and the latter is asked at two resolutions in that one request — a boolean for the nav, the full status on `schools/new`'s page and action — so the helper's docblock forbids the boolean form in those two places. Neither cache makes an answer trustworthy for a write: actions re-read through `authorizePlatformAdmin` or `resolveRouteScope`, and RLS stays the boundary.

[`tests/unit/batches.test.ts`](../../tests/unit/batches.test.ts) exercises the reference end to end: a fixture typed `Parameters<typeof mapBatchRow>[0]` so it follows the signature, per-field assertions, an unavailable value asserted `null` rather than a fabricated zero, both halves of the `completedSessions` contract, and `selectBatchesForDisplay` asserted to return `[]` for `unconfigured`/`sync-failed` while an `ok` snapshot with zero rows stays authoritative. `tenant-access.test.ts` pins the fold directly — `none` folds an `ok` snapshot, `granted`/`unknown` return it by identity, and `sync-failed`/`unconfigured` survive `none` untouched. `rqm-action.test.ts` drives the action with each module's `data/` mocked and pins the refusal ordering and the `logFailed` degradation, though it stubs the write so `conflict-or-denied` is never exercised.

What is *not* pinned is the guard order: no test renders a page, and no adapter test covers `no-tenant-access`. That is the second failure mode this page exists for.

## Failure modes recap

| Failure | Symptom | Guard |
|---|---|---|
| `empty` checked before `sync-failed` | retry banner swallowed behind "no batches yet" | status checked first; rows collapse to `[]` |
| `empty` before `no-tenant-access` | caller told to import with no school | fold runs before rendering |
| `withTenantAccess` rewriting a non-`ok` snapshot | real failure hidden behind "no school" | fold rewrites `ok` only |
| `unknown` access rendered as `none` | "no school" when the check merely failed | `unknown` untouched |
| throwing from a data function | digest-only error, nothing to render | union instead of throw |
| a `Partial` enum map | new DB variant silently `undefined` | total maps, compile error |
| `isPlatformAdmin()` on a route or action | `sync-failed` and "not an operator" collapse | call `getPlatformAdminSnapshot` and branch |
| treating a zero-row write as success | RLS refusal reads as saved | `denied` / `conflict-or-denied` states |
| relying on the partial ULI index as an upsert target | `on conflict` never fires | reconcile in JS, index as backstop |
| trusting the zone for same-module `data/` imports | sibling `data/` → `data/` lints clean | treat the rule as cross-module; `domain/` is the surface |
| a new module missing from the `domains` array | its `data/` is silently importable everywhere | add the name with the folder |
| a `shared/` file reaching for a client | lints clean (no zone names `lib/supabase/server`), yet `shared/` gains a data layer | rule 15 review; prefer a `domain/` move |
| `ui/` typing a prop with a generated `Row` | schema re-exported; mapper stops being the only column name | import `shared/types.ts` or `domain/` |

## Extending the pattern

**New read contract:** add the type to `shared/types.ts`; create `modules/<domain>/data/<entity>.ts` following the reference; add a union member only if it is distinct in kind, keep the freshness pair on `ok` only, never produce `no-tenant-access` from the query but declare it so the fold type-checks; test with a `Parameters<typeof map…>[0]` fixture and guard failure-before-empty in the route ([verification and test strategy](../operations/verification-and-test-strategy.md) covers where those tests live).

**New enum column:** add a total map in the direction the data moves and let the compiler drive the call sites; use a `Partial`/`Record<string, …>` with a fallback and say so in a comment when the column is configured data.

**New write path:** return a result union, keep raw errors server-side, check `denied` distinctly, name a combined state where an RLS refusal and a concurrent change are indistinguishable, validate in `domain/`, re-resolve school and role on the server, and put the action in `app/` if it touches more than one module's `data/`.

**New module:** create `modules/<name>/{data,domain,ui}` **and** add the name to the `domains` array, since the array entry is the only thing that generates the boundary. `RULES.md` rule 12 puts the new code in an owning module rather than a new top-level folder; a module with no behaviour yet holds a README naming its FR.

## Related

- [Data model and RLS](data-model-and-rls.md) — schema, the ULI index, the RLS helpers the snapshot states rest on, and the `database.types.ts` regeneration contract (rule 20).
- [Overview](overview.md) — where these layers sit in a request.
- [Tenant isolation and RLS](tenant-isolation-and-rls.md) — why an unattached caller reads empty rather than failing.
- [Batches and lifecycle](../modules/batches-and-lifecycle.md) — the reference implementation in context.
- [Tenant scoping and role authority](../workflows/tenant-scoping-and-role-authority.md) — the rendering side of the guard order.
- [User provisioning and membership](../workflows/user-provisioning-and-membership.md) — the admin write path and its result unions.
