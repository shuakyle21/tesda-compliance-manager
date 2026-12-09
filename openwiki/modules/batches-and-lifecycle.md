---
type: module
title: Batches Module — Lifecycle, Urgency and Metrics
description: The batches module — the reference fetch → map → derive contract, the batch snapshot and mapper, the RQM-code rule and its Server Action, the learner roster and T2MIS terminal fields, computed-on-read urgency tiers, the needs-attention queue, the canonical KPI derivation, the trainer trim and the cross-school overview.
tags: [batches, lifecycle, urgency, alerts, rqm-code, snapshots, mapper, kpi, needs-attention, trainer-dto, learners, t2mis, fr-03, fr-04, fr-05]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-09T07:19:42.407Z
sources:
  - id: openwiki-source-c6dae8084d42ad61957f6c24
    resource: repo://app/(dashboard)/overview/page.tsx
  - id: openwiki-source-b20398739f9d1bb1e83b20b2
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/batch-cards/page.tsx
  - id: openwiki-source-79e2020a0930b43798845956
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx
  - id: openwiki-source-377995b97e2edfb728fa1c9e
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/table-view/page.tsx
  - id: openwiki-source-ce194fb513f902915fafa99b
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/actions.ts
  - id: openwiki-source-fac1d0830b5bfbb903fdd40f
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/dashboard/page.tsx
  - id: openwiki-source-f8cfb11c14504e1f5bffb66c
    resource: repo://app/(dashboard)/trainer/page.tsx
  - id: openwiki-source-6274a82a4962ca0eff3e198d
    resource: repo://docs/adr/ADR-008-recorded-batch-billing-deadline.md
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-6787d888d949c1ba35fe2037
    resource: repo://modules/analytics/ui/AnalyticsView.tsx
  - id: openwiki-source-fa1460427741e716baf8631a
    resource: repo://modules/batches/data/batches.ts
  - id: openwiki-source-ad910b8b276ad30bfcde3f16
    resource: repo://modules/batches/data/learners.ts
  - id: openwiki-source-9244ced37838980939ffbdc8
    resource: repo://modules/batches/domain/alerts.ts
  - id: openwiki-source-1caf7c8c52bb540019284653
    resource: repo://modules/batches/domain/attention.ts
  - id: openwiki-source-6af3f09918cb46eabe775144
    resource: repo://modules/batches/domain/metrics.ts
  - id: openwiki-source-f395ba62d0eeb11fc4865d2f
    resource: repo://modules/batches/domain/overview.ts
  - id: openwiki-source-025412e1495434dbc439962f
    resource: repo://modules/batches/domain/progress.ts
  - id: openwiki-source-32dfb5a166a94c373955fb2b
    resource: repo://modules/batches/domain/rqm.ts
  - id: openwiki-source-b465e228246df6e8641b81df
    resource: repo://modules/batches/domain/urgency.ts
  - id: openwiki-source-11143d90a0b8c4cf26c3fe0d
    resource: repo://modules/batches/ui/BatchCard.tsx
  - id: openwiki-source-886b912a26937e31a540838d
    resource: repo://modules/batches/ui/BatchModal.tsx
  - id: openwiki-source-3301966e0c11cef07712db36
    resource: repo://modules/batches/ui/billTone.ts
  - id: openwiki-source-512d2efffc85412d8c1e789f
    resource: repo://modules/batches/ui/CardsView.tsx
  - id: openwiki-source-ab14a188e44d057adc83db62
    resource: repo://modules/batches/ui/dashboard/NeedsAttentionQueue.tsx
  - id: openwiki-source-1113b25ba491c89ac348207e
    resource: repo://modules/batches/ui/overview/SchoolsOverview.tsx
  - id: openwiki-source-6d9a7943f1ca24910c3bbd3b
    resource: repo://modules/batches/ui/RqmCodeEditor.tsx
  - id: openwiki-source-7cb36b33e9628c982ac3ac0f
    resource: repo://modules/batches/ui/TableView.tsx
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-d9a6154810528b0710445f92
    resource: repo://shared/types.ts
  - id: openwiki-source-9db8826ef803807be7854211
    resource: repo://supabase/migrations/20260910120000_add_adr001_billing_domain.sql
  - id: openwiki-source-10f9f8c998debff047489862
    resource: repo://supabase/migrations/20261111120000_add_t2mis_terminal_report_fields.sql
  - id: openwiki-source-2020074c6fdeab02aae020b7
    resource: repo://tests/unit/batches.test.ts
  - id: openwiki-source-4b1944144311805b722ef6ef
    resource: repo://tests/unit/dashboard-domain.test.ts
  - id: openwiki-source-e251531b107f39bce86744e7
    resource: repo://tests/unit/rqm-action.test.ts
  - id: openwiki-source-a44fada99b4a2a21da27cb2e
    resource: repo://tests/unit/rqm.test.ts
  - id: openwiki-source-bd488927017b83e124fb024a
    resource: repo://tests/unit/status-render.test.ts
  - id: openwiki-source-4a8c4e61ab290d00b22b6541
    resource: repo://tests/unit/urgency.test.ts
  - id: openwiki-source-batches-extra-1
    resource: repo://lib/supabase/database.types.ts
  - id: openwiki-source-batches-extra-2
    resource: repo://supabase/migrations/20261024110000_add_dashboard_operational_fields.sql
  - id: openwiki-source-batches-extra-3
    resource: repo://modules/batches/ui/KpiSummary.tsx
  - id: openwiki-source-batches-extra-4
    resource: repo://modules/documents/domain/compliance.ts
  - id: openwiki-source-batches-extra-5
    resource: repo://tests/unit/t2mis.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-07T03:53:19.438Z" }
---

# Batches Module — Lifecycle, Urgency and Metrics

`batches` is the repository's reference module. `RULES.md` rule 17 names
`modules/batches/data/batches.ts` as the implementation every other entity contract copies (the file
labels itself "FOUNDATIONAL EXAMPLE"), so a change here propagates as a template whether or not you
intended it. It also owns the dashboard's signature surface: the needs-attention queue, the KPI
derivation, the learner roster that feeds T2MIS, and the RQM code that is a batch's official identity.

The module supplies `data/`, pure `domain/`, and `ui/`. `eslint.config.mjs` builds a no-restricted-paths
zone from a literal `domains` list that includes `batches`, so another module may reach only this
module's `domain/` and `ui/` — importing `modules/batches/data/**` fails `pnpm lint` (rule 8), and only
`app/` is exempt.

Almost everything time-sensitive is decided in `domain/` as a pure function of an already-mapped
`Batch`; the single wall-clock read sits in the mapper, so every downstream tier, queue order and KPI
is computed from precomputed day counts. The exception is the roster's `age`, which is computed from an
`asOf` date the caller supplies — `todayInManila()` in the tenant fetch — so purity is preserved by
injection there rather than by a stored day count.

```mermaid
flowchart LR
  subgraph data[batch data - only layer touching Supabase]
    Q[getBatchesSnapshot<br/>one typed query, cache-wrapped] --> M[mapBatchRow<br/>pure row to Batch]
  end
  subgraph domain[pure domain - no I/O, no clock]
    U[urgencyTier / obligation predicates]
    A[attentionItems]
    D[deriveDashboardMetrics]
    O[schoolSummaries]
  end
  M --> U --> A
  A --> Q
  M --> D
  D --> O
  A --> O
  M --> UI[BatchCard, BatchModal, TableView,<br/>NeedsAttentionQueue, KpiSummary]
  A --> UI
  D --> UI
```

## Locked facts and where each one lives

Four facts from `RULES.md` "Locked domain facts" are implemented here, and each has a concrete
failure mode if a change forgets it:

- **One RQM code = one batch.** The NTP authorization lives on the batch, and a partial unique index
  `batches_tenant_rqm_code_key` enforces it per tenant
  (`supabase/migrations/20260910120000_add_adr001_billing_domain.sql`). A write that collides comes
  back as `duplicate`, not as a raw Postgres error.
- **Progress is `sessions_held / total_sessions`.** `total_sessions` is `integer check (> 0)` on the
  batch and is meant to be the nominal-hours ÷ 8 snapshot. `domain/progress.ts` is the only reader of
  the pair: it answers `null` unless *both* halves exist and caps the percentage at 100, because
  "Day 0 of 0" is a claim nobody can vouch for. Hand-typed `progress_percent` is a separate, older
  field the mapper still carries on `Batch.progressPct`; it feeds the billing-ready threshold and
  packet math but is never the drawn progress figure (`tests/unit/status-render.test.ts` asserts a
  `40%` `progressPct` is not drawn). Nothing in application source writes `total_sessions` either —
  neither a Server Action nor the import path — so the column is populated out of band and an absent
  value is the normal, not exceptional, case.
- **ULI is the permanent learner key.** `modules/batches/data/learners.ts` maps `uli` through
  untouched, and `20261111120000` adds the partial unique index `learners_tenant_batch_uli_key`, so a
  ULI cannot repeat inside one batch (the same learner legitimately appears in several). A `seq` per
  batch is a display ordinal derived from the fetched order, not an identity.
- **Alerts are computed on read — no cron, no email.** There is no `alerts_log` table; the alert,
  attention and metrics functions are pure over the same snapshot. Because the *segmentation* is not
  locked alongside it, two readers split the rows differently: `attentionItems` takes the whole school
  batch set, `deriveDashboardMetrics` takes the whole set but reduces to `ongoing` itself, and the
  dashboard feeds it every row. Feeding a pre-filtered set instead changes `totalBatches` and the
  document denominators, so filter inside the domain function, not at the call site.

## The reference fetch → map → derive contract

`data/batches.ts` is three layers with an explicit boundary between them, and the split is the point:
only step 1 touches Supabase, steps 2–3 are pure and therefore testable without a database.

1. **fetch** — `getBatchesSnapshot(tenantId?)` runs one typed query with embedded
   `scholarship_programs(...)`, `documents(*)` and `attendance_records(...)` selects, ordered by
   `end_date`. A `tenant_id = …` filter from a validated scope only *selects* which school the screen
   is about; RLS is the authorization boundary (rule 2). Omitting the filter is not a widening — it
   means "every school RLS already allows", which only the admin overview and trainer routes ask for.
   The function is `cache()`-wrapped because the site layout and the nested page each call it for the
   same request.
2. **map** — `mapBatchRow` is pure DB-row → `Batch`, and holds every string/number default, the enum
   bridge, and the derivation. It is exported specifically so it can be unit-tested against a
   fixture row.
3. **derive** — date and lifecycle helpers (`daysUntil`, `deriveLifecycle`, `completedSessions`)
   computed from that single row; they are module-private, reached only through the mapper.

The snapshot is a discriminated union: `ok` (carrying `dataAsOf` and `fetchedAt`), `sync-failed`,
`unconfigured`, plus `no-tenant-access`, which no query produces. `selectBatchesForDisplay` then
collapses every non-`ok` status to `[]`; neither `sync-failed` nor `unconfigured` may substitute mock
data (rule 19). The union, the fold and the guard ordering are
[Module Boundaries and the Data Layer Pattern](../architecture/module-boundaries-and-data-pattern.md)'s
subject; this page only notes that `batches` is the shape being copied.

Two `ok` fields exist to answer different questions, and conflating them lies about freshness:
`dataAsOf` is the newest `updated_at` across the rows — when a batch was last *edited* — while
`fetchedAt` is when the snapshot was *read*. Every request is a live read, so only `fetchedAt` may
become a "Data as of" stamp. `getBatches()` is the throwing convenience wrapper for the same
snapshot, used where a caller wants `Batch[]` and an error rather than a status.

Two mapper rules earn their own comments because both were bugs:

- **A missing `billing_deadline` reads `null`, not `undefined`.** `row.billing_deadline ?? null` is
  deliberate: on a database where the column is absent, `select('*')` yields `undefined`, which would
  slip past every `!== null` "no deadline recorded" check downstream. ADR-008 records that the
  deadline is an explicit operational commitment and null means "not recorded" (**BD2**), never
  inferred from `end_date`. `20261024110000_add_dashboard_operational_fields.sql` is still marked NOT
  APPLIED in its own header and ADR-008 is *Proposed*, so the absent-column path is the live one and
  `tests/unit/batches.test.ts` pins it directly.
- **The absent column is also the *typed* live shape.** `lib/supabase/database.types.ts` carries
  `billing_deadline` by hand by the ADR's own instruction, but as `billing_deadline: string | null`
  on the `Row` and `billing_deadline?: string | null` on the `Insert` — only on the `Insert` is it
  optional. TypeScript is therefore happy to read the property that does not yet exist, and the
  `?? null` in the mapper — not the compiler — is what actually covers the unapplied migration. The
  optionality is also asymmetric at `Batch`, which declares `billingDeadline: string | null`;
  `totalSessions` and `completedSessions` are nullable for the same reason `total_sessions` is a
  nullable CHECK column.
- **`daysUntil` returns `Infinity`, not `NaN`, for an absent or unparseable date.** `Infinity` is the
  established "no known deadline" sentinel; a `NaN` would silently corrupt sorting and every urgency
  comparison. `urgencyTier` maps it to `muted`, `hasRecordedBillingDeadline` refuses to count it down,
  and `shared/ui/UrgencyIndicator` prints "not recorded" instead of "Infinity days", so the sentinel
  reaches no deadline-shaped surface.

`completedSessions` counts *distinct present `attendance_date`* values and reads "attendance
unavailable" for *both* halves being absent — no `total_sessions`, or zero attendance rows — because
PostgREST returns `[]` (never `null`) for an empty embed, so "no rows" cannot be read as a genuine
zero sessions held. It is computed twice on the same row (once for `completedSessions`, once for the
deprecated `currentDay` alias), so keep the two in sync if you change it. `Batch.currentDay`/
`totalDays` are `?? 0` aliases for surfaces not yet migrated.

A third gap is closed by design rather than left bare: the embedded `documents(*)` select is
backfilled against the batch's own program catalog (`mapDocumentsMap`) so "no row means missing" is
this contract's decision, and a key still absent afterwards reads as *untracked*, never missing
(ADR-004). `is_required` is what makes a catalog entry critical. Document measurement itself lives in
`modules/documents/domain/compliance.ts`. Today `criticalRequirements` filters purely on `critical`
(`is_required`), so a catalog whose entries are all marked non-required yields zero critical slots and
the dashboard reads as unknown rather than compliant — the alert gate above inherits that exactly.

## Lifecycle derivation and the enum bridge

The UI pipeline is seven stages (`aou → ntp → tip → train → entre → assess → bill`) and is derived
from the single `current_stage` enum: every stage before it is `done`, it is `active`, the rest
`pending`. `DB_TO_UI_STAGE` is a total map, so a new DB enum variant fails compilation until its UI
treatment is chosen (rule 18). `completed` maps to `null` and marks *everything* done; `blocked` maps
to `null` and marks nothing active — a blocked batch must not look like it is progressing. UI-only
`entre` has no contract column and so can never be the active stage. The `blocked` arm is a `-1` index
rather than an empty pipeline, so a blocked batch draws all seven stages `pending` — no stage reads as
done either, and that is what stops a blocked batch from looking half-finished.

Two normalizations are lossy on purpose, and the mapper keeps the lost fact alongside:

- DB `blocked` status surfaces as UI `pending` (the UI has no blocked tier), so `Batch.blocked` is set
  from either `status` or `current_stage` and is what the attention queue reads.
- `rqm_code` is trimmed, and a whitespace-only value becomes `null`. `Batch.id` stays the internal
  batch code (also the human display code, e.g. `BAT-2`; `Batch.name` is that code plus the section in
  parentheses) — display uses `displayBatchId` (`domain/rqm.ts`), which prefers the RQM code and falls
  back to the internal id, so keys, URLs, lookups and `batchId` fields never follow the official code,
  while every label (attention `batchLabel`, metrics `batchLabel`) does. Search
  (`ui/filter.ts`) matches either.

`Batch.t2mis` (`BatchT2misFacts`) is another optional, export-only slice: sector, registration status,
cluster, CTPR, delivery mode and training calendar code, reached through
`batches.tenant_qualification_id` into the school's registry row. Nothing but the T2MIS export reads
it ([Reports and the T2MIS Export](reports-and-t2mis-export.md)).

`Batch.remark` is likewise a rename, not a passthrough: it maps `official_system_reference` and
nothing else, so the column's own name never reaches a UI component.

## The RQM code: domain rule, then Server Action

`domain/rqm.ts` is pure and validates the NTP authorization code
(`RQM<tranche>-<year>-<program>-<provider>-<seq>`). It normalizes before judging: uppercase, Unicode
dashes (U+2010–U+2015, U+2212, U+FF0D) fold to `-`, soft hyphens and zero-width characters drop,
whitespace is removed — a real NTP prints codes with U+2010, so rejecting them would reject genuine
documents. Because a four-part *request number* is a different thing from a five-part code, it gets
its own rejection message. A program or provider-number mismatch is a **warning**, not a rejection;
provider numbers compare with leading zeros stripped, so `01263` and `1263` are the same school. The
same module extracts codes from NTP PDF text by joining pdf.js items by geometry, and supplies
`takenRqmCodes` so the editor can flag collisions already visible on screen. Raw Postgres errors never
reach the caller (rule 6) — neither the mapper nor the action surfaces one.

`app/(dashboard)/t/[tenantCode]/actions.ts` is the change-shaped reference action, and its order
matters more than any single line. Because it composes three modules' `data/` layers, it lives in
`app/` rather than in any one of them:

```mermaid
sequenceDiagram
    participant F as FormData
    participant A as setBatchRqmCodeAction
    participant S as resolveRouteScope
    participant R as resolveTrustedRole
    participant D as domain/rqm checkRqmCode
    participant W as data.setBatchRqmCode
    participant L as appendActivity
    F->>A: tenantCode, batchCode, expectedPrevious, rqmCode
    A->>S: tenantCode (never a tenant id from the form)
    S-->>A: ok/denied, or unknown (profile unreadable)
    A->>R: profile.role
    R-->>A: role, non admin/coordinator is denied
    A->>D: input, plus the batch's program and the school's provider code
    D-->>A: code plus warnings, or invalid
    A->>W: tenantId, batchCode, expectedPrevious, next
    W-->>A: saved, duplicate, conflict-or-denied, or sync-failed
    A->>L: appendActivity (skipped when from equals to)
    A->>A: revalidatePath tenant layout
    A-->>F: RqmFormState
```

The tenant is resolved server-side from the URL code against the caller's memberships and the role
from `profiles.role` via `resolveTrustedRole`, never the `?role=` presentation override. Scope is
checked before the role, so a non-member is denied without a role lookup, and the two failures stay
distinct: a `not-a-member` scope result returns `denied` while `unknown` (profile unreadable) returns
`error` + `SAVE_FAILED` — a failure to check is not a refusal, and the same holds for a viewer, who is
`denied` before any write. To compare the provider number, validation re-reads the batch snapshot and
looks the batch up by code, so a code that no longer exists returns `error` before any write. Those
checks are defence in depth: the boundary is
the `batches` UPDATE policy, so a policy matching zero rows becomes `conflict-or-denied` —
deliberately indistinguishable from a concurrent edit, because PostgREST cannot tell them apart. The
write is also keyed on `batch_code`, not the UUID, and scoped by the resolved `tenantId`, so the form
still needs its batch code resolved server-side. Re-saving an identical value writes no activity row.

The write itself (`setBatchRqmCode` in `data/batches.ts`) is a compare-and-set: it only lands if the
stored code still equals `expectedPrevious` (`is('rqm_code', null)` for a null expectation). SQLSTATE
`23505` becomes `duplicate`; every other error becomes `sync-failed` with the raw message kept in the
server log. The action returns a discriminated `RqmFormState` and never throws. `RqmCodeEditor` lives
in the batch modal behind a `rqmEdit` prop, and both `CardsView` and `TableView` derive `takenCodes`
with `takenRqmCodes` before handing it over; only `admin`/`coordinator` receive the prop at all, and
that visibility is usability only (`rqmEdit` is passed from the resolved trusted role).

The editor closes itself on `saved` and returns to the field on any failure, and it submits the
activity `source` as `ntp-pdf` only while the field still holds the untouched value the PDF picker
supplied — so editing a picked code by hand is recorded as `manual` rather than mislabelled. A pending
PDF read cannot leave a stale value behind a successful save.

## The learner roster contract

`data/learners.ts` reuses the same three-layer shape for `learners` (its own header calls it "same
three layers") but has no derive layer — nothing on a roster row is time-based except `age`, and the
mapper takes an `asOf` ISO date so it stays pure. `mapLearnerRow` is the identity-and-T2MIS mapper:
`seq` comes from the row's position in the already-ordered result (last, first, id — with `id` last
precisely because a surname tie would otherwise let `seq` reshuffle between identical queries), and
`uli` passes through untouched. Assessment results go through a total enum map with `''` for
"not yet competent" — the two *recorded* results are the only strings, so an assessment's absence is
correctly the same `''` as an unrecorded one. A missing details row and a null column both read `''`.

Two fetches use it, and their difference is the interesting part:

- `getBatchLearnersSnapshot(batchId)` selects `*` only, so a row carries no `learner_details` — the
  personal and employment fields map to `''`. It returns every learner regardless of `is_active`,
  because whether a dropped-out scholar belongs on a given screen is a caller policy, not a
  fetch-time filter.
- `getTenantRosterSnapshot(tenantId)` embeds `learner_details(*)` plus the batch row, then pages at
  1000 rows — the API caps a response at 1000 and drops the rest *without an error*, which would
  silently truncate a large school's export. It is the only learner path the T2MIS export consumes,
  via `attachRoster`, and any error in either the roster or the batch-facts query fails the whole
  snapshot because a blank qualification cell would be indistinguishable from "not recorded".
  `age` is computed against `todayInManila()` rather than UTC, which would run a day behind until
  08:00 there. The roster's `seq` restarts per batch, and `mapTenantRoster` skips a row whose embedded
  `batches` join came back null, so a learner with an unreadable batch drops out of the export
  silently rather than landing under an empty key.

`learner_details` exists as a separate one-to-one table rather than columns on `learners` for a
row-level-RLS reason: RLS filters rows, not columns, so on the trainer-readable `learners` table the
contact, address and employment data would be one API call away from any assigned trainer. Here only
office roles can read it — the read policy lists `admin`/`coordinator`/`viewer` and deliberately omits
trainers, while the write policy keys on `app_private.can_manage_tenant`; both are gated by
`can_access_tenant` (rules 1 and 5). The composite `(learner_id, tenant_id)` foreign key stops a
details row naming a different school than its learner. `employmentStatus` — the post-training
outcome — has no column yet and maps to `''`.

## Urgency, attention, metrics

`domain/urgency.ts` is the single tiering rule: negative days `overdue`, ≤6 `critical`, ≤21
`warning`, beyond `on-track`, and a non-finite value `muted` — the no-deadline sentinel must never be
styled as a deadline. The boundaries are inclusive, so 6 and 21 stay in their inner tier and 7/22
step out. `ui/billTone.ts` is an exhaustive `switch` with a `never` default, so a new `UrgencyTier`
fails compilation until it gets a tone; `muted` deliberately takes the neutral icon-and-word treatment
an unrecorded deadline needs.

Separately, `hasOpenBillingObligation` is deadline-agnostic (not completed, BSRS not verified, billing
stage not done) and `hasRecordedBillingDeadline` decides countability. This split is what lets a batch
owe billing work with no deadline recorded, which is surfaced as a data gap rather than counted down
(ADR-008 **BD4**). `Batch.bsrs` is the outbound signal `hasOpenBillingObligation` reads, so a verified
billing report closes an obligation — that is why the trainer trim can drop the BSRS *display* without
breaking the rule. Financial fields never enter `Batch` at all; there is no money on the DTO.

`domain/attention.ts` builds the queue from recorded facts only. A sync failure leads everything — it
means the other items may simply be missing. Then urgent work (blocked, overdue) before due work
(inside the 21-day `BILLING_DUE_WINDOW_DAYS` window), most overdue first, with the original index as
the final tiebreak so the order is stable. Two deliberate shapes: an untracked document is not
"missing" (ADR-004; the `documents-missing` item only fires on a *critical* requirement recorded as
missing), and open batches with no deadline collapse into **one** aggregate `billing-deadline-missing`
row rather than one per batch, because N identical rows would bury the real deadlines. Items carry
structured facts, never display copy (no date formatting, no counts spelled out as words) — the item
union carries no message field at all, so display copy can only enter through a component.

`ui/dashboard/NeedsAttentionQueue.tsx` renders at most eight and states the remainder; severity is a
word plus an icon, never colour alone (rule 23). The empty copy names the three things actually
checked — recorded deadlines, documents, batch statuses — rather than a bare all-clear. The links it
receives decide routing: the sync-failure row goes to the retry URL, the aggregate deadline gap to the
batch list, and every other row to the batch it names, so the aggregate row is also the one item with
no single batch to open. `describeAttention` and `SEVERITY` are shared with the admin overview
(`ui/overview/SchoolsOverview.tsx`) so the two surfaces cannot word the same item differently.

`domain/metrics.ts` is the one canonical KPI summary. `modules/batches/README.md` still advertises
`deriveDashboardMetrics(batches, requirements)` with injected document requirements; the live signature
takes **only the batch set**, because each batch is measured against its own program's catalog inside
`summarizeOwnCatalogCompliance`. It computes counts and roster over a **single population** — active
(`ongoing`) batches — so an active-batch count never sits beside a completed
cohort's roster (audit B1), while `totalBatches` stays over everything. The rest of the summary is
`activeBatches`, `activeScholars`, mean `sessionProgressPct` over only the batches that have
attendance (null when none do, with `sessionTrackedBatches` reporting the denominator), the soonest
recorded deadline among open obligations, the count of open obligations, how many of those lack a
deadline, `overdueBilling`, and the ADR-004 document-compliance figures whose percentage is `null` —
unknown — when nothing is tracked. It reads no clock itself: every date figure is already a
`daysToBilling` computed by the mapper, which is why the mapper is the one layer that needs a frozen
clock.

`domain/alerts.ts` is the other reader of the same rows, used by the analytics alerts donut through
`alertCategoryCounts` — one source of truth, so a count cannot drift from the batches driving it.
`alertCategoryCounts` re-derives each batch's critical requirements itself, so its output is complete
without a caller passing a catalog. Its `billing-ready` row is `isBillingReady`, the threshold-only prep
signal, so the copy says "reached the billing progress threshold" and must not claim the batch is
ready to bill; that claim belongs to `billingGate` ([Billing Engine and Packet Queue](billing.md)). Its
`billing-critical` row re-applies `hasOpenBillingObligation` so a completed cohort's now-negative
countdown does not fire, and `doc-missing` requires `tracked > 0` so an empty catalog cannot read as
non-compliance. `ntp-lag` can never fire: `ntpLag` is hardcoded `null` by the mapper, and the gate
requires `> 7`.

## The trainer trim

Rule 5 requires trainer-facing DTOs to omit billing deadline, billing preparation, NTP lag, BSRS and
financial fields **server-side** — not hidden with CSS. The trim happens in three places:

- `deriveTrainerMetrics` destructures `nextBilling`, `openBillingObligations`,
  `billingDeadlinesMissing` and `overdueBilling` out of the summary, so the keys are gone from the
  serialized object and not merely from its type. `TrainerDashboardMetrics` is
  `Omit<DashboardMetrics, keyof BillingMetrics>`.
- `mapBatchRow` carries all five classes on every `Batch`, hidden only by which surface consumes it:
  `ntpLag` is always `null` (no date mapping exists), `billingDeadline`/`daysToBilling` are present but
  unused by the trainer KPI row, and `bsrs` becomes the `billing_report_status === 'verified'`
  boolean — a BSRS fact that reaches no trainer surface.
- `KpiSummary` renders the billing card **only when a `billing` prop is passed**; trainer routes go
  through `modules/shell/ui/MetricsRow`, which does not pass it, and `app/(dashboard)/trainer/page.tsx`
  fetches unfiltered (`getBatchesSnapshot()` with no tenant, since RLS already limits rows to batches
  assigned to the trainer) and renders the row only for an `ok` snapshot.

Because a `Batch` mapper is role-blind, RLS does the rest: which rows and which embedded document rows
a trainer receives is decided in Postgres, and the mapper stays unaware of the caller's role. The
roster contract inherits the same limitation *without* inheriting the duty: `mapLearnerRow` maps the
contact and employment fields onto every row, so the trim for a trainer requires callers to withhold
`learner_details` rather than the mapper to omit keys. The batch-level fetch does that by selecting
`*`; the tenant roster does not, and the `learner_details` read policy grants office roles only and
never denies a trainer — so a trainer reaching that route through any path other than the one guarded
caller would receive them. Today the `/report` route redirects a trusted-role trainer, which is the
load-bearing guard.

## Cross-school overview

`domain/overview.ts` is the one place batches from several schools meet, and it never sums them into
an anonymous figure. `schoolSummaries` computes each school's metrics and attention list with the
same functions the school dashboard uses — so the overview and that school cannot disagree — keeps
schools with no batches present so none silently drops out, and sorts by urgent count, then open
items, then name. It passes `syncFailed: false` for every school, because one unscoped read has
already succeeded by the time it runs. `crossSchoolExceptions` flattens only the urgent items, each
labelled with its school, for the admin landing view. Completing a batch, verifying BSRS or moving the
billing stage done closes its obligation and removes it from both. `SchoolException` keeps the school
*object* beside the item rather than a label, so the overview formats the school itself and nothing is
pre-joined into copy here.

## Where the routes fold in

The dashboard is the guard-ordering reference. `app/(dashboard)/t/[tenantCode]/dashboard/page.tsx`
builds an explicit ladder in `guardState` — forced `denied`, then `sync-failed` **with zero rows**,
then no-tenant-access, then empty — and renders the KPI row and the queue only when it falls through.
The `syncFailed && batchCount === 0` conjunction before the empty branch is the whole of rule 19's
guard ordering: a "no batches yet" panel over a zero-row failure reads as an empty school and swallows
the problem, so the failure must be tested first and only the empty *count* may be tested alongside
it. A `sync-failed` with rows still renders the data plus `DashboardCallouts` and a `sync-failed` row
at the head of the queue. `/overview` does not keep the two apart — any non-`ok` snapshot becomes one
"Unable to load data" state — and `/trainer` collapses everything non-`ok` to "no metrics row", so the
trainer never sees a banner at all. The dashboard also feeds `attention` counts to `KpiSummary`, and
that card is critical from the urgent count **alone**, so a sync failure claims the brightest tile in
the row while the data behind it may be missing. The dashboard is the only caller that passes it, and
it passes it unconditionally; `KpiSummary` renders the card only when the prop arrives.

The batch-cards route resolves the trusted role and passes the `rqmEdit` prop only for
`admin`/`coordinator`; `CardsView` and `TableView` look the open batch up from the live list, so a
save shows in the open modal without a stored copy. That route tests `syncFailed` before
no-tenant-access before the genuine empty state, but only inside its zero-batch branch — so it agrees
with the dashboard's ordering only while the list is empty, and a failed snapshot that still carries
rows renders no callout at all there. The overview page composes `schoolSummaries` and
`crossSchoolExceptions` the same way.

Two edges worth knowing before touching this area: `rqm_code` is editable from `CardsView` and
`TableView` for admin/coordinator, while `billing_deadline` has no edit, import or seed path at all
(ADR-008 consequence) and can only arrive with the existing row — the migration is unapplied *and* no
code sets the column, so applying it alone changes nothing until something populates it.
`Batch.ntpLag` likewise has no source, so a lag alert cannot fire; `tests/unit/batches.test.ts` pins
that it never claims one, and `BatchCard`/`BatchModal` print "Not recorded" rather than a green
"Same-day", rather than letting the field quietly become a guess.

## Tests that pin this

- `tests/unit/batches.test.ts` calls `vi.setSystemTime('2026-06-01T00:00:00Z')` in a `beforeEach`
  around the days-to-billing block, because that is the one mapper branch that calls `Date.now()`.
  It pins the whole-days result from that fixed date, `Infinity` for null *and* for `not-a-date`, the
  canonical deadline surviving beside a different `end_date`, distinct-dates session counting, and —
  in a separate block — that an *absent* column reads as not recorded. It also pins the lifecycle
  bridge per enum, the blocked-fact retention, document backfill, `ntpLag` staying null, and every
  non-`ok` snapshot rendering empty.
- `tests/unit/dashboard-domain.test.ts` reads no clock: `daysToBilling` is precomputed, so every case
  is fixed-as-of by construction. It pins the tier sentinel, obligation closing, the due window, the
  single aggregate data-gap row, RQM-code labelling, per-catalog document measurement, the trim's
  runtime absence, and the overview's per-school grouping and urgent-only exceptions.
- `tests/unit/urgency.test.ts` and `tests/unit/rqm.test.ts` pin the boundaries: tier edges at 6/7 and
  21/22, dash folding, the request-number rejection, provider zero-stripping, PDF rejoin, and
  `setBatchRqmCode`'s `23505` → `duplicate` and zero-rows → `conflict-or-denied` mapping.
- `tests/unit/rqm-action.test.ts` is deliberately short, and what it pins is the *pre-save* ladder:
  non-member → `denied`, unreadable profile → `error` (a failed check, not a refusal), viewer →
  `denied` without a write, empty field over a recorded code clearing it, and `logFailed: true` when
  activity cannot be written. The complex branches it does **not** cover are the lookup ones: "Batch
  not found.", the non-`ok` snapshot during validation, and both `checkRqmCode` rejections. Its
  `beforeEach` grants a `tesdaProviderCode` even though no test gets that far.

Changing a tier boundary or a denominator here means touching these tests, which is the intended
friction: `daysUntil` is the only place in this topic that reads a wall clock, and everything
downstream consumes its output as precomputed data. The learner contract is pinned only indirectly:
`tests/unit/t2mis.test.ts` drives `mapTenantRoster`/`attachRoster` for the export, and nothing calls
`mapLearnerRow` or exercises the 1000-row paging directly, so that is the least pinned code here.
