---
type: Reference
title: Module Boundaries and the Data Layer Pattern
description: How TVI-CAMS splits code into app/, modules/<domain>/{data,domain,ui}, shared/, and lib/supabase — the lint-enforced import direction and never edges, the private data/ layer and its fetch → map → derive contract, the discriminated snapshot union with the withTenantAccess fold, and the guard ordering and total enum bridge that keep failures visible.
tags: [architecture, module-boundaries, data-layer, ddd, import-direction, eslint, supabase, snapshots, no-tenant-access, enum-bridge, write-path, guard-ordering]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-11T03:35:17.637Z
instructions:
  - "Ceiling for new or rewritten pages: 200 lines of body and 25 Claims. A page approaching either is over-scoped — cut breadth, not evidence. Pages listed as grandfathered above are exempt and must not be split."
  - "Explain mechanism, invariants, and failure modes. Do not restate table columns, prop lists, token values, or file trees that the source already states plainly."
  - "Ground every Claim in application source, migrations, eslint.config.mjs, tests, or CLAUDE.md/RULES.md/docs/adr/. Never in wiki/, .claude/skills/, or an excluded directory."
  - "Cite invariants by their RULES.md rule number and the ADR that locks them."
  - "Stay inside your own page's topic. Link a neighbour rather than re-explaining it."
  - "Prefer 5–10 targeted greps and partial reads over whole-file reads of large files."
  - "Never grow a page past its ceiling to absorb new material, and never widen a page's purpose. The four-page set is the budget and it is already spent."
---

# Module Boundaries and the Data Layer Pattern

Code is grouped **by domain, not file type**. Every feature lives in `modules/<domain>/` split into three sub-layers (`data/`, `domain/`, `ui/`), and the whole tree sits inside a four-layer hierarchy with a one-way import direction: `app → modules → shared → lib/supabase`. [`CLAUDE.md`](../../CLAUDE.md) §Architecture explains the *why*; [`RULES.md`](../../RULES.md) §2–§3 states the *what* as checklist rules, each tagged with its enforcement level (`[lint]`, `[types]`, `[review]`). Where the two disagree, `RULES.md` wins.

Five rules carry most of the weight:

- **No business logic in `app/`.** Routes are thin Server Components that fetch via a module's `data/` and compose module `ui/` (RULES rule 11, `[review]`).
- **A module's `data/` is private to that module.** Other code imports its `domain/` or `ui/` surface; `app/` is the intended composition point that fetches across modules (RULES rule 8, `[lint]`) — and `app/` is also the only place that actually does (see §*Enforcement*, where the lint zone turns out weaker than the rule).
- **`domain/` is pure** — rules with no I/O (RULES rule 14, `[review]`).
- **`shared/` never imports `modules/` or `app/`** (RULES rule 9, `[lint]`), and `modules/` never imports `app/` (rule 7's direction). Both are separate zones, so they are separate rules in the config, not one symmetric check — and the second is weaker in the config than the rule reads (see §The four forbidden edges).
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

The restrictions live in [`eslint.config.mjs`](../../eslint.config.mjs) under `import/no-restricted-paths`, plus review in PRs (RULES rule 7). The `domains` array at the top of that file generates one `data/`-privacy zone per module, so enforcement is only as complete as the array. The array's fourteen names (`auth`, `tenancy`, `batches`, `documents`, `attendance`, `lamr`, `billing`, `import-export`, `analytics`, `activity`, `notifications`, `settings`, `reports`, `shell`) currently match the fourteen `modules/` folders on disk exactly — a folder absent from the array has **no enforced boundary at all**, so a new module must be added there together with its directory.

Because every per-domain zone is generated from an array entry, `data/**` is private *without a hand-written per-module exception*: the names are the whole policy.

The zones are written with `modules/!(${d})/**` as the **target**. A single zone's target set is therefore "any path that is not module `d`", so a module's own `data/` file importing a sibling `data/` file matches and lints clean, and same-module `data/` → its own `domain/` is legal anyway.

The consequence is larger than same-module layering. In [`eslint.config.mjs`](../../eslint.config.mjs) only the `database.types.ts` zone takes `./app/**` as a target; the `shared/`-from-modules, `shared/`-from-`app/`, `modules/`-from-`app/` and per-domain zones all have a `from` and no `app/**` target. So nothing a zone names is ever checked *against* code under `app/`: `app/` may read any module's `data/`, and it may also reach anything else a zone restricts. The per-domain restriction is likewise scoped to `modules/**`, so nothing under `shared/` may reach a `data/` folder. The one `app/**` target is on the `database.types.ts` zone — the *blocked* side — which is what lets a route compose three modules' private `data/` layers while raw row types stay inside them.

The picture to hold is that the lint zones encode **import direction between layers and cross-module privacy**, not a containment rule for `app/`. `app/` is where the rules are *paid off*: it is the layer allowed to join modules, so it is the layer that composes.

A red lint error here is the diagnostic, not an obstacle: it means the feature needs another module's rows, and the fix it names is "import its `domain/` or `ui/` surface, or fetch in `app/`". The wrong fix is to paste the mapper across or to widen the zone.

```mermaid
flowchart LR
    APP["app/"] --> MOD["modules/&lt;domain&gt;/{ui,domain,data}"]
    MOD --> SH["shared/"]
    MOD -- "only data/" --> LIB["lib/supabase/"]
    SH -.-x MOD2["another module's data/"]
    MOD -.-x APP2["app/ (convention only)"]
```

Solid arrows are legal directions; the crossed dashed edges are the rejected ones.

### The four forbidden edges

RULES rules 7–10 promise never means never:

| Edge | Why | Signature |
|---|---|---|
| `modules/*/data → another module's data/` | the other mapper is an internal detail; a `domain/` import or a caller parameter beats coupling two private layers | generated zone per domain, `modules/**` only |
| any layer but `data/ → lib/supabase/database.types.ts` | columns must not leak past the mapper | the one zone that also targets `app/**` |
| `shared/ → modules/` | `shared/` would stop being a leaf and start a cycle | same, `shared/**` target |
| `shared/, modules/ → app/` | `app/` is the composition root | same `from`, no `app/**` target (below) |

The `app/` row is the one to read twice. `modules/` does not currently import `app/` anywhere, and `shared/` could not without a cycle; but setting `app/**` as a `from` without also targeting it means either **can** import `app/` without a lint error today. Treat "nothing below imports `app/`" as a review rule, not a guarantee (rule 11).

One more edge is written down and unenforced: `shared/ → lib/supabase/server` (a client, distinct from the row types). [`shared/README.md`](../../shared/README.md) and RULES rule 7 state the `shared → lib/supabase` direction, but no zone pairs `./shared/**` with `lib/supabase/server.ts` and no `shared/` file imports it — so a primitive that started querying would lint clean.

## `data/` — private, and the only fetch layer

`data/` is the only layer that talks to Supabase and the only one allowed to import the generated row types (rule 10). Its job: issue a query whose rows RLS has already scoped, map them to UI domain objects, and return a discriminated snapshot instead of throwing. RLS, not the mapper, does the role omission — `mapBatchRow` stays unaware of the caller and hands full batch records to whoever asked, which is why trainer-facing routes resolve `resolveTrustedRole` and redirect before fetching (rule 5).

Every read function follows this order, from `modules/batches/data/batches.ts` (rule 17 names it the reference):

1. `if (!isSupabaseConfigured()) return { status: 'unconfigured' }` — **first**, so a missing env var never masquerades as a query failure and no client is constructed without env vars.
2. `try { … }` around `createSupabaseServerClient()` and the query; both can throw.
3. On success, map rows and return `{ status: 'ok', … }` with the mapped rows plus a freshness pair.
4. On a Postgrest `error`, return `{ status: 'sync-failed', error }` with the raw message kept server-side.
5. In `catch`, return `sync-failed` with `err instanceof Error ? err.message : 'unknown error'` — the message, not `String(err)`, so a stack frame never reaches the notice.

The `catch` is load-bearing: [`lib/supabase/server.ts`](../../lib/supabase/server.ts) *throws* `NO_CLERK_TOKEN_MESSAGE` from its `accessToken` callback when Clerk issues no token rather than degrading to an anonymous read, so a broken auth chain lands in step 5 instead of a confident empty result.

Beyond member privacy, `data/` is also where a module keeps contracts that must not be loaded elsewhere. The learner roster is a separate file (`learners.ts`) for that reason: it selects contact and employment columns, so the report route that consumes it is trainer-denied and folds the roster into the batch list at the route. T2MIS projection is the mirror image — `shared/types.ts`'s `ScholarRow` is shaped as a terminal-report row fed from `learner_details`, and `mapLearnerRow` is the only bridge from the DB `LearnerRow`. The same roster also shows the line visually: `learners.ts` is the one `data/` file whose imports reach another module, and only to its `domain/`.

Mappers are exported for tests and mark schema gaps with `TODO(contract)` defaults guarded by `orEmpty`/`orZero`, so a runtime null cannot put `NaN` into a progress bar. Derive-layer sentinels keep bad dates out of downstream math: `daysUntil` returns `Number.POSITIVE_INFINITY` for a missing or unparseable date (the "no known deadline" sentinel that sorts last and never trips `urgencyTier`), and `completedSessions` — the other half of the same contract — returns `null` rather than `0` while either half is missing (`total_sessions`, or any attendance row), because PostgREST answers an empty embed with `[]` and "not recorded" must not scroll as "nothing done".

## `domain/` — pure rules, the only cross-module surface

`domain/` holds functions and types with no I/O — input in, output out, no `await` (rule 14). `modules/tenancy/domain/access.ts` maps a `Profile` to an access verdict; `modules/batches/domain/metrics.ts` maps a `Batch[]` to `DashboardMetrics`; `modules/documents/domain/compliance.ts` maps records plus a catalog to compliance figures.

`domain/` being the only importable surface shapes design. `deriveDashboardMetrics` needs document compliance from another module, so it sits in `domain/`; because it is pure over a `Batch[]` the caller already loaded, the dashboard route and any other caller of it cannot disagree. `deriveTrainerMetrics` then strips the four billing keys from the returned object itself rather than typing them away (rule 5). The trainer dashboard fetches through `batches/data` with **no** tenant filter at all — RLS already limits batches to the caller's schools — proving scope is a selection parameter, present or absent, never authorization (rule 2).

When two modules need one rule, it moves into one `domain/` layer and the other imports it — never into `shared/`, which cannot import modules. `modules/batches/data/learners.ts` importing `ageOn` from `modules/import-export/domain/t2mis` is the runtime example; its entire import list is the Supabase server client, `database.types`, `shared/types` and that one `domain/` file — exactly the shape a `data/` file may have. ADR-004 D6 applies the same rule to document compliance: it lives only in `modules/documents/domain/compliance.ts`, and both `modules/billing/data/billing.ts` and `modules/billing/domain/packets.ts` import `isDocOnFile` from there rather than re-deriving it.

Where two private `data/` layers need each other, the join goes to `app/`. `app/(dashboard)/t/[tenantCode]/actions.ts` composes tenancy's scope resolution, `batches` and `activity` — three modules that cannot import each other — and states the write-side form in four parts: **validate through a module's `domain/`, write through its `data/`, return a discriminated state, never throw**. `app/(dashboard)/tenant-access.ts` and `tenant-scope.ts` are the same join on the read side (auth's `getAuthUserId` plus tenancy's `getProfileSnapshot`), encoding no rule themselves. The `app/` join is also where tenancy's field can be plural: the roster (`learners.ts`), `documents/domain/compliance.ts` and `billing/data/billing.ts` all absorb one school through that single `tenantId` parameter rather than each growing its own resolver.

Where two private `data/` layers need each other, the join goes to `app/`. `app/(dashboard)/t/[tenantCode]/actions.ts` composes tenancy's scope resolution, `batches` and `activity` — three modules that cannot import each other — and states the write-side form in four parts: **validate through a module's `domain/`, write through its `data/`, return a discriminated state, never throw**. `app/(dashboard)/tenant-access.ts` and `tenant-scope.ts` are the same join on the read side (auth's `getAuthUserId` plus tenancy's `getProfileSnapshot`), encoding no rule themselves. The `app/` join is also where tenancy's field can be plural: the roster (`learners.ts`), `documents/domain/compliance.ts` and `billing/data/billing.ts` all absorb one school through that single `tenantId` parameter rather than each growing its own resolver.

The alternative is hand-kept duplication: `batches/data/batches.ts` re-implements `documents/data/documents.ts`'s document mapper and says so in its header, because two private `data/` layers may not import each other.

## `ui/` — domain-aware, query-free

`ui/` renders domain types and may read domain helpers, but performs no queries. It may import its own module's `domain/` and `shared/ui/` primitives — real and load-bearing, since `StatusBadge`, `ProgressBar`, `EmptyState` and `Icon` are all reached from `modules/*/ui/` — never a `data/` layer, and never `database.types.ts`. A `ui/` file typing props with a `Database['public']['Tables']…Row` has re-exported the schema to every caller. Cross-module reads from `ui/` go to the other module's `domain/` (`BatchCard` importing `billing/domain/readiness`; `TableView` and `DocumentStatusDonut` importing `documents/domain/compliance`) — the approved shape, and the one zone actually allows. Once a screen exists, its visual rules are RULES §4, rules 21–26, including rule 24's six states.

## `shared/` — leaf level, never module-aware

`shared/` is a fixed set: `shared/types.ts` (the single hand-written UI domain type file, with `Batch` a hub referencing several other domains), `shared/ui/` (props-only primitives), `shared/vocab.ts` (closed TESDA vocabulary — `EGACE_STAGES` and `EMPLOYMENT_STATUSES` live there), `shared/text.ts` (`pluralize`, `initials`), `shared/dates.ts` (ISO parsing and display, each form carrying the year, with a date-only string pinned to UTC so it never shifts a day). It imports no module, no `app/`, no `database.types.ts` and — despite the model's arrow — nothing from `lib/`.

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

The verdict reaching the fold comes from one of two helpers and never from the screen: `tenantAccessOf(profile)` (pure, for a page holding a resolved scope) or `deriveTenantAccess(profileSnapshot)` (mapping `not-found` to `none` but `sync-failed`/`unconfigured` to `unknown`). `tenantAccessOf` cannot return `unknown` — a scope exists only for a caller with a membership — so a page using it is trusting `requireScope`, while a caller of `deriveTenantAccess` can yield `unknown`. `requireScope` returns the validated scope or `null`, hard-redirects a trainer to `/trainer`, and is called first by every scoped page; the `/t/[tenantCode]` segment layout runs `resolveRouteScope` on the same cached read and, for every non-`ok` status, renders that reason in the order `ok` (children) → `no-tenant-access` → `unknown` → `not-a-member`, giving only `unknown` a retry state.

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

Writes cannot return rows, so they use a *result union* with the same discipline: an outcome discriminant plus payload, never a throw. Failure classification is done once, in the data layer — `UserAssignmentSnapshot` and `CreateSchoolResult` translate Postgres `42501` (`insufficient_privilege`, what an RLS `with check` failure raises) to `denied`, so an RLS refusal never reads as a broken connection, and only genuine transport failures become `sync-failed`. Each union carries the causes that need *different screens* and no others: `UserAssignmentSnapshot` adds `not-registered` (invite instead — the other half of the flow, not an error) and `CreateSchoolResult` adds `duplicate-code` (the operator fixes it themselves). `PlatformAdminSnapshot` has no `denied` at all, because "not an operator" is a legitimate `ok` answer; `isPlatformAdmin()` collapses both failure states to `false` for the sidebar, while `schools/new`'s page and action call the snapshot directly to keep three separate screens. `LearnerImportSnapshot` uses `partial` when some rows saved, since its two tables are written in separate requests with no rollback.

A `data/`-layer write can also report a combined state: `setBatchRqmCode` marks a `select('id')` that returns no row as `{ status: 'conflict-or-denied' }` — one status for two causes, a concurrent edit and an RLS refusal, deliberately indistinguishable because both are resolved by reloading. The action's copy names both readings, so a policy that matched nothing surfaces as a state the form explains rather than an error or a silent success. `duplicate` comes from Postgres `23505`, not a pre-check — which is why the code has to be unique at the schema, not by round trip.

The action behind it re-resolves the school from the URL code against the caller's own memberships (no tenant id is read from the form) and returns `SAVE_FAILED` on an `unknown` scope but `DENIED` on any other non-`ok`, so "could not check" is never a refusal; validate runs through `checkRqmCode` in `batches/domain/` before the write; the activity append happens after it and a failure degrades to `logFailed` on a `saved` state. Both checks are defence in depth — the `batches` UPDATE policy remains the boundary (rule 2: a `.eq('tenant_id', …)` selects, it never grants).

Form states are declared in `domain/`, not in the action, because a `ui/` form needs the type and `ui/` may not reach into `app/` (`RqmFormState`, `CreateUserFormState`, and `modules/tenancy/domain/userAccess.ts`'s `AssignableRole` — deliberately narrower than `UserRole`, which is why `UI_TO_DB_ROLE` is total over the assignable set only). Import and export details are [reporting-and-export.md](../workflows/reporting-and-export.md).

## ULI is a key by value, not by row

`learners` stays tenant-scoped: the same person at two schools is two `learners` rows carrying the same `uli`, so cross-school double-enrollment detection is not a property of this model. What `20261111120000` adds is narrower — a partial unique index on `(tenant_id, batch_id, uli) where uli is not null`, one learner once per batch. `learner_identities` (uli primary key, deliberately unpopulated) is only the planned cross-tenant seam. Because the index is partial it is not a legal `on conflict` target for a supabase-js upsert, so reconciliation is application code; the import reconciles inside one batch and rejects a ULI repeated in the file, so the index is never what fails. Schema details are in [data-model-and-rls.md](data-model-and-rls.md).

## The reference implementation, and its tests

`modules/batches/data/batches.ts` is the file to copy: a private join-row type, a pure exported `mapBatchRow` as the only place a column name appears, the date and lifecycle helpers, the `cache()`d snapshot with an optional `tenantId` (selection on top of RLS), the display adapter, and the write half beside the mapper that reads the same column. `cache()` matters because a layout and its page may both ask within one request; it keys on the argument, so a page must not assume the unscoped call warmed its school's snapshot. `getProfileSnapshot` and `getPlatformAdminSnapshot` are cached for the same reason, and the latter is asked at two resolutions in that one request — a boolean for the layout's nav, the full status on `schools/new`'s page and its action — so the boolean helper's docblock forbids it in those two places. Neither cache makes an answer trustworthy for a write: actions re-read through `getPlatformAdminSnapshot` or `resolveRouteScope`, and RLS stays the boundary.

[`tests/unit/batches.test.ts`](../../tests/unit/batches.test.ts) exercises the reference end to end: a fixture typed `Parameters<typeof mapBatchRow>[0]` so it follows the signature, per-field assertions, an unavailable value asserted `null` rather than a fabricated zero, both halves of the `completedSessions` contract, and `selectBatchesForDisplay` asserted to return `[]` for `unconfigured`/`sync-failed` while an `ok` snapshot with zero rows stays authoritative. `tenant-access.test.ts` pins the fold directly — `not-found` → `none`, failures → `unknown`, and a real failure left untouched. `rqm-action.test.ts` drives the action with each module's `data/` mocked and pins the refusal ordering — `not-a-member` denies without writing, `unknown` yields an error rather than a denial, and a `viewer` is denied — plus the `saved` path and the `logFailed` degradation, though it stubs the write so `conflict-or-denied` is never exercised.

What is *not* pinned is the guard order: no test renders a page, and no adapter test covers `no-tenant-access`. That is the second failure mode this page exists for.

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
| treating a zero-row write as success | RLS refusal reads as saved or as a broken connection | `denied` / `conflict-or-denied` states, keyed off `42501` and the empty `select` |
| relying on the partial ULI index as an upsert target | `on conflict` never fires | reconcile in JS, index as backstop |
| trusting the zone for same-module `data/` imports | sibling `data/` → `data/` lints clean | treat the rule as cross-module; `domain/` is the surface |
| a new module missing from the `domains` array | its `data/` is silently importable everywhere | add the name with the folder |
| something below `app/` importing `app/` | lints clean though the graph is inverted | review against rule 11 |
| a `shared/` file reaching for a client | lints clean, yet `shared/` gains a data layer | keep `shared/` to types, vocab, text, dates |
| `ui/` typing a prop with a generated `Row` | schema re-exported; mapper stops being the only column name | import `shared/types.ts` or `domain/` |
| `app/` treated as lint-restricted | a `shared/` or module file imports `app/` and lints clean | only the `database.types.ts` zone targets `app/**`; review the rest |

## Extending the pattern

**New read contract:** add the type to `shared/types.ts`; create `modules/<domain>/data/<entity>.ts` following the reference; add a union member only if it is distinct in kind, keep the freshness pair on `ok` only, never produce `no-tenant-access` from the query but declare it on tenant-scoped snapshots so the fold type-checks; test with a `Parameters<typeof map…>[0]` fixture and guard failure-before-empty in the route.

**New enum column:** add a total map in the direction the data moves and let the compiler drive the call sites; use a `Partial`/`Record<string, …>` with a fallback and say so in a comment when the column is configured data.

**New write path:** return a result union, keep raw errors server-side, check `denied` distinctly, name a combined state where an RLS refusal and a concurrent change are indistinguishable, validate in `domain/`, re-resolve school and role on the server, and put the action in `app/` if it touches more than one module's `data/`.

**New module:** create `modules/<name>/{data,domain,ui}` **and** add the name to the `domains` array, since the array entry is the only thing that generates the boundary.

**New module value consumed by two modules:** put it in `shared/vocab.ts` (or `shared/types.ts`) only if it is a term or a leaf type — `shared/` may not import `modules/`, so a module home would invert the direction; put the rule that *operates* on it in one module's `domain/` and let the other import that.

## Related

- [Data model and RLS](data-model-and-rls.md) — schema, the ULI index, the RLS helpers the snapshot states rest on, and the `database.types.ts` regeneration contract (rule 20).
- [Overview](overview.md) — where these layers sit in a request.
- [Tenant isolation and RLS](tenant-isolation-and-rls.md) — why an unattached caller reads empty rather than failing.
- [Batches and lifecycle](../modules/batches-and-lifecycle.md) — the reference implementation in context.
- [Tenant scoping and role authority](../workflows/tenant-scoping-and-role-authority.md) — the rendering side of the guard order.
- [User provisioning and membership](../workflows/user-provisioning-and-membership.md) — the admin write path and its result unions.
- [`RULES.md` §4](../../RULES.md) — the visual rules (rules 21–26) that govern a screen once one exists; there is no separate design-system page any more.