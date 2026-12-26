---
type: module
title: Batches Module — Data Contract, Lifecycle, Urgency and Metrics
description: The batches module as the reference entity contract (FR-03/04/05) — its fetch → map → derive data layer and snapshot union, the batch lifecycle enum bridge, the recorded billing deadline and its Infinity sentinel, computed-on-read urgency, alert and attention derivations, the canonical KPI summary, the learner roster that feeds T2MIS, the trainer trim, and the cross-school overview.
tags: [batches, lifecycle, urgency, alerts, attention, metrics, snapshot, mapper, rqm, uli, t2mis, trainer-dto, overview, adr-004, adr-007, adr-008, fr-03, fr-04, fr-05]
sources:
  - id: openwiki-source-c6dae8084d42ad61957f6c24
    resource: repo://app/(dashboard)/overview/page.tsx
  - id: openwiki-source-b20398739f9d1bb1e83b20b2
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/batch-cards/page.tsx
  - id: openwiki-source-79e2020a0930b43798845956
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx
  - id: openwiki-source-ce194fb513f902915fafa99b
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/actions.ts
  - id: openwiki-source-fac1d0830b5bfbb903fdd40f
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/dashboard/page.tsx
  - id: openwiki-source-f8cfb11c14504e1f5bffb66c
    resource: repo://app/(dashboard)/trainer/page.tsx
  - id: openwiki-source-a2371d6362e5db4bc834ad03
    resource: repo://CLAUDE.md
  - id: openwiki-source-6c5e30490a0c4602d7931405
    resource: repo://docs/adr/ADR-001-billing-and-domain-model.md
  - id: openwiki-source-9c4f624af786337110d6df8a
    resource: repo://docs/adr/ADR-004-untracked-document-semantics.md
  - id: openwiki-source-6274a82a4962ca0eff3e198d
    resource: repo://docs/adr/ADR-008-recorded-batch-billing-deadline.md
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-bac9ca9767a57004b7fbd175
    resource: repo://lib/supabase/database.types.ts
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
  - id: openwiki-source-2cad937ecfecf0d996572e65
    resource: repo://modules/batches/ui/KpiSummary.tsx
  - id: openwiki-source-764eda3eb972fdc48c5584a5
    resource: repo://modules/documents/domain/compliance.ts
  - id: openwiki-source-4a6c5a1d0a57f700524b0a69
    resource: repo://modules/tenancy/domain/access.ts
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-d9a6154810528b0710445f92
    resource: repo://shared/types.ts
  - id: openwiki-source-03656dd9cbbc89345a506c19
    resource: repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql
  - id: openwiki-source-fc8bca54fd802af39662de6c
    resource: repo://supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql
  - id: openwiki-source-9db8826ef803807be7854211
    resource: repo://supabase/migrations/20260910120000_add_adr001_billing_domain.sql
  - id: openwiki-source-bde01a456257d0b7caf19920
    resource: repo://supabase/migrations/20261024110000_add_dashboard_operational_fields.sql
  - id: openwiki-source-10f9f8c998debff047489862
    resource: repo://supabase/migrations/20261111120000_add_t2mis_terminal_report_fields.sql
  - id: openwiki-source-5daac74a025cc0c7c162bd20
    resource: repo://supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql
  - id: openwiki-source-2020074c6fdeab02aae020b7
    resource: repo://tests/unit/batches.test.ts
  - id: openwiki-source-27d287326651aceb4842dccd
    resource: repo://tests/unit/bill-tone.test.ts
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
verified:
  - by: openwiki/0.9.0
    at: 2026-12-11T11:52:07.506Z
generated: { by: "openwiki/0.9.0", at: "2026-12-11T11:52:07.506Z" }
---

# Batches Module — Data Contract, Lifecycle, Urgency and Metrics

`batches` is the module behind FR-03 (dashboard and batch overview), FR-04 (lifecycle tracking)
and FR-05 (deadline, progress and urgency engine). `RULES.md` rule 17 names
`modules/batches/data/batches.ts` as the reference implementation every other entity contract
copies — the file labels itself "FOUNDATIONAL EXAMPLE" — so a change here propagates as a template
whether or not you meant it. It also owns the dashboard's signature surface: the needs-attention
queue, the KPI derivation, the learner roster that feeds T2MIS, and the RQM code that is a batch's
official identity.

The module supplies `data/`, pure `domain/` and `ui/`. `eslint.config.mjs` builds a
no-restricted-paths zone from a literal `domains` list that includes `batches`, so another module
may reach only this module's `domain/` and `ui/` — importing `modules/batches/data/**` fails
`pnpm lint` (rule 8), and only `app/` is exempt.

Almost everything time-sensitive is decided in `domain/` as a pure function of an already-mapped
`Batch`; the single wall-clock read sits in the mapper, so every downstream tier, queue order and
KPI is computed from precomputed day counts.

```mermaid
flowchart LR
  subgraph data[batch data - the only layer touching Supabase]
    Q[getBatchesSnapshot<br/>one typed query, cache-wrapped] --> M[mapBatchRow<br/>pure row to Batch]
    W[setBatchRqmCode<br/>compare-and-set write] --> B[(batches)]
    Q --> B
  end
  subgraph domain[pure domain - no I/O, no clock]
    U[urgencyTier / obligation predicates]
    A[attentionItems]
    AL[batchAlerts / alertCategoryCounts]
    D[deriveDashboardMetrics]
    O[schoolSummaries]
  end
  M --> U
  U --> A
  U --> AL
  U --> D
  A --> D
  A --> O
  D --> O
  M --> UI[BatchCard, BatchModal, TableView,<br/>NeedsAttentionQueue, KpiSummary]
  AL --> AN[AnalyticsView]
  A --> UI
  D --> UI
```

## The locked facts this module implements

Four entries from `RULES.md` "Locked domain facts" land here, and each has a concrete failure mode
if a change forgets it:

- **One RQM code = one batch.** The NTP authorization lives on the batch, and a partial unique
  index `batches_tenant_rqm_code_key` enforces it per tenant
  (`supabase/migrations/20260910120000_add_adr001_billing_domain.sql`). A write that collides comes
  back as `duplicate`, not as a raw Postgres error. A whitespace-only value maps to `null`, so blank
  strings never collide.
- **Progress is `sessions_held / total_sessions`.** `total_sessions` is a nullable
  `integer check (> 0)` meant to be the nominal-hours ÷ 8 snapshot (ADR-001 **E2**); nothing in
  application source writes it today. `domain/progress.ts` is the only reader of the pair: it
  answers `null` unless *both* halves exist and caps the percentage at 100, because "Day 0 of 0" is
  a claim nobody can vouch for. Hand-typed `progress_percent` is a separate, older field the mapper
  still carries on `Batch.progressPct`; it feeds the billing-ready threshold and packet math but is
  never the drawn progress figure (`tests/unit/status-render.test.ts` asserts a `40%` `progressPct`
  is not drawn).
- **ULI is the permanent learner key.** `modules/batches/data/learners.ts` maps `uli` through
  untouched, and `20261111120000` adds the partial unique index `learners_tenant_batch_uli_key`, so
  a ULI cannot repeat inside one batch (the same learner legitimately appears in several). A `seq`
  per batch is a display ordinal derived from the fetched order, not an identity. Uniqueness is by
  value, not by shared row — the same person at two schools is two tenant-scoped rows (ADR-001
  **Q1**).
- **Alerts are computed on read — no cron, no email.** There is no `alerts_log` table; the alert,
  attention and metrics functions are pure over the same snapshot.

## The reference fetch → map → derive contract

`data/batches.ts` is three layers with an explicit boundary between them, and the split is the
point: only step 1 touches Supabase, steps 2–3 are pure and therefore testable without a database.

1. **fetch** — `getBatchesSnapshot(tenantId?)` runs one typed query with embedded
   `scholarship_programs(...)`, `documents(*)` and `attendance_records(...)` selects, ordered by
   `end_date`. A `tenant_id = …` filter from a validated scope only *selects* which school the
   screen is about; RLS is the authorization boundary (rule 2). Omitting the filter is not a
   widening — it means "every school RLS already allows", which only the admin overview and trainer
   routes ask for. The function is `cache()`-wrapped because the site layout and the nested page
   each call it for the same request.
2. **map** — `mapBatchRow` is pure DB-row → `Batch`, and holds every string/number default, the enum
   bridge, and the derivation. It is exported specifically so it can be unit-tested against a
   fixture row.
3. **derive** — date and lifecycle helpers (`daysUntil`, `deriveLifecycle`, `completedSessions`)
   computed from that single row; they are module-private, reached only through the mapper.

The snapshot is a discriminated union: `ok` (carrying `dataAsOf` and `fetchedAt`), `sync-failed`,
`unconfigured`, plus `no-tenant-access`, which no query produces — `withTenantAccess` folds it in
from `modules/tenancy/domain/access`, because membership is `modules/tenancy`'s fact and that
module's `data/` is private. `selectBatchesForDisplay` then collapses every non-`ok` status to `[]`;
neither `sync-failed` nor `unconfigured` may substitute mock data (rule 19). The union, the fold and
the guard ordering are
[Module Boundaries and the Data Layer Pattern](../architecture/module-boundaries-and-data-pattern.md)'s
subject; this page only notes that `batches` is the shape being copied.

Two `ok` fields exist to answer different questions, and conflating them lies about freshness:
`dataAsOf` is the newest `updated_at` across the rows — when a batch was last *edited* — while
`fetchedAt` is when the snapshot was *read*. Every request is a live read, so only `fetchedAt` may
become a "Data as of" stamp (the dashboard and `/report` format exactly that field). `getBatches()`
is the throwing convenience wrapper for the same snapshot, used where a caller wants `Batch[]` and
an error rather than a status.

`completedSessions` counts *distinct present `attendance_date`* values and reads "attendance
unavailable" for *both* halves being absent — no `total_sessions`, or zero attendance rows — because
PostgREST returns `[]` (never `null`) for an empty embed, so "no rows" cannot be read as a genuine
zero sessions held. It is computed twice on the same row (once for `completedSessions`, once for the
deprecated `currentDay` alias), so keep the two in sync if you change it. `Batch.currentDay`/
`totalDays` are `?? 0` aliases for surfaces not yet migrated.

A third gap is closed by design rather than left bare: the embedded `documents(*)` select is
backfilled against the batch's own program catalog (`mapDocumentsMap`) so "no row means missing" is
this contract's decision, and a key still absent afterwards reads as *untracked*, never missing
(ADR-004 **D1**/**D2**). `is_required` is what makes a catalog entry critical. Document measurement
itself lives in `modules/documents/domain/compliance.ts`, and callers must read through
`docRecordFor`/`summarizeDocCompliance` rather than indexing the map (ADR-004 **D6**).

### `billing_deadline`: recorded by a person, never derived

ADR-008 (**BD1**) makes `billing_deadline` a nullable date recording the batch's billing submission
deadline as an *explicit operational commitment entered by a person*. It is not the training end
date and never inferred from `end_date`; ADR-003 **P5**'s "derived, not stored" still governs
per-tranche packet due dates (**BD5**) — only the batch-level commitment is recorded.
ADR-008 is *Accepted* and states the column is **live**, so the deadline-shaped surfaces are
reachable — but the migration ledger is unrepaired drift: `supabase/migrations/README.md` records
`batches.billing_deadline` as present while version `20261024110000` is missing from
`supabase_migrations.schema_migrations`, the SQL file's own header still reads **NOT APPLIED**, and
a `db push` would try to re-run the file. `lib/supabase/database.types.ts` carries the column by hand
(the `Row` declares `billing_deadline: string | null`, the `Insert`/`Update` declare it optional) and
ADR-008 asks that the file be regenerated once the ledger is repaired (rule 20);
rule 36 still forbids running statements against the live project without permission. Because there
is no edit or import path, a live batch whose coordinator never enters a deadline still reads "not
recorded" — the tolerance below is exercised against a live column, not a missing one.

Two mapper rules exist because both were bugs, and both are load-bearing whichever way the ledger
drift resolves:

- **A missing `billing_deadline` reads `null`, not `undefined`.** `row.billing_deadline ?? null` is
  deliberate: `select('*')` on a table without the column yields `undefined`, which would slip past
  every `!== null` "no deadline recorded" check downstream. `tests/unit/batches.test.ts` pins that
  absent-column path directly (`delete row.billing_deadline`, expect `null` and `Infinity`) — the
  ordinary cases pass only because the fixture object carries the key, so the deletion is the only
  test exercising the branch a dropped column would take; it stays load-bearing now that the column
  is live, and is not dead code to tidy away.
- **`daysUntil` returns `Infinity`, not `NaN`, for an absent or unparseable date.** `Infinity` is the
  established "no known deadline" sentinel; a `NaN` would silently corrupt sorting and every urgency
  comparison. `urgencyTier` maps it to `muted`, `hasRecordedBillingDeadline` refuses to count it
  down, and `shared/ui/UrgencyIndicator` prints "NOT RECORDED" instead of a countdown, so the
  sentinel reaches no deadline-shaped surface.

There is no edit or import path for the column yet (ADR-008 consequence): it can only arrive with the
row.

## Lifecycle derivation and the enum bridge

The UI pipeline is seven stages (`aou → ntp → tip → train → entre → assess → bill`) and is derived
from the single `current_stage` enum: every stage before it is `done`, it is `active`, the rest
`pending`. `DB_TO_UI_STAGE` is a total map, so a new DB enum variant fails compilation until its UI
treatment is chosen (rule 18). `completed` maps to `null` and marks *everything* done; `blocked` maps
to `null` and marks nothing active — a blocked batch must not look like it is progressing. UI-only
`entre` has no contract column and so can never be the active stage.

Two normalizations are lossy on purpose, and the mapper keeps the lost fact alongside:

- DB `blocked` status surfaces as UI `pending` (the UI has no blocked tier), so `Batch.blocked` is set
  from either `status` or `current_stage` and is what the attention queue reads.
- `rqm_code` is trimmed, and a whitespace-only value becomes `null`. `Batch.id` stays the internal
  batch code — display uses `displayBatchId` (`domain/rqm.ts`), which prefers the RQM code and falls
  back to the internal id, so keys, URLs, lookups and `batchId` fields never follow the official code,
  while every label (`Batch.name`, attention `batchLabel`, metrics `batchLabel`) does. Search
  (`ui/filter.ts`) matches either.

`Batch.t2mis` (`BatchT2misFacts`) is another optional, export-only slice: sector, registration status,
cluster, CTPR, delivery mode and training calendar code, reached through
`batches.tenant_qualification_id` into the school's registry row. Nothing but the T2MIS export reads
it ([Reports and the T2MIS Export](reports-and-t2mis-export.md)).

Nobody writes `current_stage` from this module today — there is no stage-transition action, so FR-04's
"move to Assessment and log activity" is not yet a code path here, and `LifecycleStage.date` is always
`''` (the per-stage history would need `activity_log`/LAMR joins).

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
from `profiles.role` via `resolveTrustedRole`, never the `?role=` presentation override. To compare the
provider number, validation re-reads the batch snapshot and looks the batch up by code, so a code that
no longer exists returns `error` before any write. Those checks are defence in depth: the boundary is
the `batches` UPDATE policy (`"Admins and coordinators can update batches"`, `using` and `with check`
both `app_private.can_manage_tenant(tenant_id)`), so a policy matching zero rows becomes
`conflict-or-denied` — deliberately indistinguishable from a concurrent edit, because PostgREST cannot
tell them apart. Neither `20261117120000_harden_profile_and_membership_policies.sql` nor
`20260906114735_add_school_registry_and_platform_admin.sql` touches the `batches` policies, so the read
side remains `app_private.can_read_batch(id)` and the write side stays admin/coordinator of the tenant;
a platform admin still has no path into compliance tables (rule 30). Re-saving an identical value
writes no activity row.

The write itself (`setBatchRqmCode` in `data/batches.ts`) is a compare-and-set: it only lands if the
stored code still equals `expectedPrevious` (`is('rqm_code', null)` for a null expectation). SQLSTATE
`23505` becomes `duplicate`; every other error becomes `sync-failed` with the raw message kept in the
server log. The action returns a discriminated `RqmFormState` and never throws. `RqmCodeEditor` lives
in the batch modal behind an `rqmEdit` prop, and both `CardsView` and `TableView` derive `takenCodes`
with `takenRqmCodes` before handing it over; only `admin`/`coordinator` receive the prop at all, and
that visibility is usability only (`rqmEdit` is passed from the resolved trusted role). The action
additionally records whether a code came from the NTP PDF (`source: 'ntp-pdf'`) or was typed, and
flags `logFailed` rather than failing a save whose activity entry could not be written.

## Urgency, alerts, attention, metrics

`domain/urgency.ts` is the single tiering rule: negative days `overdue`, ≤6 `critical`, ≤21
`warning`, beyond `on-track`, and a non-finite value `muted` — the no-deadline sentinel must never be
styled as a deadline. The boundaries are inclusive, so 6 and 21 stay in their inner tier and 7/22
step out. `ui/billTone.ts` is a `switch` over every tier with an `unhandled: never` default, so a new
`UrgencyTier` fails compilation until it gets a tone; `muted` and `critical`/`overdue` deliberately do
not share a tone — an unrecorded deadline gets the neutral info treatment, not the red one an overdue
batch gets.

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
structured facts, never display copy.

`ui/dashboard/NeedsAttentionQueue.tsx` renders at most eight and states the remainder; severity is a
word plus an icon, never colour alone (rule 23). The empty copy names the three things actually
checked — recorded deadlines, documents, batch statuses — rather than a bare all-clear.
`describeAttention` and `SEVERITY` are shared with the admin overview (`ui/overview/SchoolsOverview.tsx`)
so the two surfaces cannot word the same item differently.

`domain/metrics.ts` is the one canonical KPI summary. It computes counts and roster over a **single
population** — active (`ongoing`) batches — so an active-batch count never sits beside a completed
cohort's roster (audit B1), while `totalBatches` stays over everything. The rest of the summary is
`activeBatches`, `activeScholars`, mean `sessionProgressPct` over only the batches that have
attendance (null when none do, with `sessionTrackedBatches` reporting the denominator), the soonest
recorded deadline among open obligations, the count of open obligations, how many of those lack a
deadline, `overdueBilling`, and the ADR-004 document-compliance figures whose percentage is `null` —
unknown — when nothing is tracked. It reads no clock itself: every date figure is already a
`daysToBilling` computed by the mapper, which is why the mapper is the one layer that needs a frozen
clock. `KpiSummary` renders "—" plus what is missing for a null figure rather than a zero (rule 23).

`domain/alerts.ts` is the other reader of the same rows, used by the analytics alerts donut through
`alertCategoryCounts` — one source of truth, so a count cannot drift from the batches driving it. Its
`billing-ready` row is `isBillingReady`, the threshold-only prep signal, so the copy says "reached the
billing progress threshold" and must not claim the batch is ready to bill; that claim belongs to
`billingGate` ([Billing Engine and Packet Queue](billing.md)). Its `billing-critical` row re-applies
`hasOpenBillingObligation` so a completed cohort's now-negative countdown does not fire, and
`doc-missing` requires `tracked > 0` so an empty catalog cannot read as non-compliance. `ntp-lag` can
never fire: `ntpLag` is hardcoded `null` by the mapper, and the gate requires `> 7`.

## The learner roster contract

`data/learners.ts` is the one place learner rows are read, in the same fetch → map shape but with no
derive layer (nothing time-based is stored). Two callers exist: `getBatchLearnersSnapshot(batchId)`
(per batch, ordered `last_name`, `first_name`, `id` so `seq` cannot reshuffle, exported but not yet
wired into a route) and `getTenantRosterSnapshot(tenantId)` (one school, every batch), whose only
caller is `/report`.

`mapLearnerRow` maps identity fields from `learners` and the T2MIS terminal columns from the
one-to-one `learner_details` row added by `20261111120000`: sex, date of birth and its `ageOn` result,
civil status, education, nationality, client classification, contact, address parts,
`employment_status_before`, employment dates, occupation, employer and salary range. A missing or
unreadable details row maps every such field to `''` — "not recorded" — and `employmentStatus` (the
post-training outcome) still has no column at all.

Three properties keep the roster usable for an export:

- **Paging at 1000 rows.** `fetchRosterRows` loops `.range(from, from + 999)` until a short page
  arrives, because PostgREST caps a response at 1000 rows and drops the rest without an error — an
  unpaged read would silently shorten a large school's report.
- **Any failure fails the whole tenant snapshot.** The batch-facts query (calendar code plus the
  `tenant_qualifications → qualifications` join that supplies sector, cluster, registration status,
  CTPR and delivery mode) returning an error turns the snapshot into `sync-failed`, because blank
  qualification cells would be indistinguishable from "not recorded".
- **A Manila `asOf`.** `todayInManila()` formats the current date in `Asia/Manila` and is passed into
  the pure mapper so ages are computed against the schools' date, not a UTC date that is a day behind
  until 08:00 there.

`attachRoster` hangs the scholars and `t2mis` facts onto batches by `batch_code` — the same value
`mapBatchRow` puts in `Batch.id` — and returns batches with no roster unchanged. A batch with no
learners is not a failure.

The roster is also where the trainer trim leaks: `select('*')` plus the embedded `learner_details`
means the mapper carries office-only fields on every row, so withholding them from a trainer is the
caller's job, not the mapper's (see below).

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
contact and employment fields onto every row, the `learner_details` read policy grants office roles
only (and never denies anyone else), so a trainer reaching the roster is trimmed by a guard rather than
by the mapper. Today the `/report` route redirects a trusted-role trainer before fetching, and that
redirect is the load-bearing guard — not the sidebar.

## Cross-school overview

`domain/overview.ts` is the one place batches from several schools meet, and it never sums them into
an anonymous figure. `schoolSummaries` computes each school's metrics and attention list with the
same functions the school dashboard uses — so the overview and that school cannot disagree — keeps
schools with no batches present so none silently drops out, and sorts by urgent count, then open
items, then name. It passes `syncFailed: false` for every school, because one unscoped read has
already succeeded by the time it runs. `crossSchoolQueue` flattens **every** school's open items,
each labelled with its school, and re-sorts urgent before due — so a small school's overdue batch can
outrank a busier school's due items, which is the one thing the per-school ordering cannot do.
Completing a batch, verifying BSRS or moving the billing stage done closes its obligation and removes
it from both.

Three companions share the module, and each has its own invariant:

- **`todayIso` is the caller's single clock read**, a Manila calendar date (`Asia/Manila`, formatted
  `en-CA`) because training dates are Philippine dates and a UTC date lags a day until 08:00.
  `isPastTrainingEnd` is the only consumer: `status === 'ongoing'` *and* a recorded `trainingEnd`
  strictly before that date — a recorded contradiction rather than an inferred deadline, so an empty
  end date is `false`, not a guess.
- **`stageDistribution` counts each batch exactly once** — blocked, completed, or its active lifecycle
  stage — and treats "every stage done" as a completion even when `status` lags. Every pipeline stage
  is listed with a real zero, while Blocked / Completed / "Stage not recorded" appear only when
  counted, so a zero never reads as a category.
- **The three filters only narrow what the caller was already handed.** Values are matched after
  trimming and case-folding (so `NC II` and `nc ii ` are one choice, the first spelling as label), an
  unknown value means "All" rather than an error, and a program/qualification filter reports
  `hiddenSchools` so the table can say how many schools have no match.

## Where the routes fold in

The dashboard is the guard-ordering reference. `app/(dashboard)/t/[tenantCode]/dashboard/page.tsx`
folds `no-tenant-access` into the snapshot with `withTenantAccess` (which rewrites only an `ok`
result), then builds an explicit ladder in `guardState` — forced `denied`, then `sync-failed` **with
zero rows**, then no-tenant-access, then empty — and renders the KPI row, the queue and the panels
only when it falls through. The `syncFailed && batchCount === 0` conjunction before the empty branch
is the whole of rule 19's guard ordering: a "no batches yet" panel over a zero-row failure reads as
an empty school and swallows the problem, so the failure must be tested first and only the empty
*count* may be tested alongside it. A `sync-failed` with rows still renders the data plus
`DashboardCallouts` and a `sync-failed` row at the head of the queue, and the stamp prints only
`snapshot.fetchedAt`. The dashboard also feeds `attention` counts to `KpiSummary`, where an urgent
count alone makes the card critical. `/overview` does not keep those two apart — `unconfigured` gets
its own "Data source not connected" state, but every other non-`ok` status becomes one "Unable to load
data" state, so a sync failure with rows still reads as a load failure — and `/trainer` renders `null`
metrics and so collapses every non-`ok` status to "no KPI row", with no banner at all.

The batch-cards and table-view routes resolve the trusted role and pass `rqmEdit` only for
`admin`/`coordinator`; `CardsView` and `TableView` look the open batch up from the live list, so a save
shows in the open modal without a stored copy. `/report` gates on `resolveTrustedRole` alone (never the
`?role=` override) and redirects a trainer before it reads batches or the roster.

`app/(dashboard)/overview/page.tsx` is admin-only on the trusted role (anyone else redirects to
`/dashboard`) and filters on its own three params after `overviewFilterOptions`/`parseOverviewFilters`,
so an unknown value narrows nothing. Two details there are load-bearing: the page takes its single
clock read itself (`Asia/Manila`) and passes it to `schoolSummaries`, and the activity feed is fetched
only when one school is selected — because activity events carry no school name — with `'failed'`
passed through rather than a missing section when that read fails (rule 19). `SchoolsOverview` then
uses one `KpiSummary` with `population` ("across N schools") and deliberately **no** billing card:
batch codes are not unique across schools, so billing stays per school in the table, and the KPI's
attention count reads the flattened queue rather than any one school's.

One edge worth knowing before touching this area: `Batch.ntpLag` has no source, so a lag alert cannot
fire; `tests/unit/batches.test.ts` pins that it never claims one, and `BatchCard`/`BatchModal` print
"Not recorded" rather than a green "Same-day", rather than letting the field quietly become a guess.

## Tests that pin this

- `tests/unit/batches.test.ts` calls `vi.setSystemTime('2026-06-01T00:00:00Z')` in a `beforeEach`
  around the days-to-billing block, because that is the one mapper branch that calls `Date.now()`. It
  pins the whole-days result from that fixed date, `Infinity` for null *and* for `not-a-date`, the
  canonical deadline surviving beside a different `end_date`, distinct-dates session counting, and — in
  a separate block — that an *absent* column reads as not recorded. It also pins the lifecycle bridge
  per enum, the blocked-fact retention, document backfill, `ntpLag` staying null, every non-`ok`
  snapshot rendering empty, the null-stays-null/blank-becomes-null RQM normalization, `displayBatchId`
  fallback, and search matching either the RQM or the internal code.
- `tests/unit/dashboard-domain.test.ts` reads no clock: `daysToBilling` is precomputed, so every case
  is fixed-as-of by construction. It pins the tier sentinel, obligation closing, the due window, the
  single aggregate data-gap row, RQM-code labelling, per-catalog document measurement, the trim's
  runtime absence, the null progress percentage with its tracked denominator, and the overview's
  per-school grouping and urgent-only exceptions.
- `tests/unit/urgency.test.ts`, `tests/unit/bill-tone.test.ts` and `tests/unit/rqm.test.ts` pin the
  boundaries: tier edges at 6/7 and 21/22, the neutral `muted` tone, dash folding, the request-number
  rejection, provider zero-stripping, PDF rejoin, and `setBatchRqmCode`'s `23505` → `duplicate` and
  zero-rows → `conflict-or-denied` mapping.
- `tests/unit/status-render.test.ts` renders the components: `UrgencyIndicator` prints "NOT RECORDED"
  (never "Infinity") and the table prints "Not recorded" for progress and billing.
- `tests/unit/rqm-action.test.ts` pins the action ladder: non-member → `denied`, unreadable profile →
  `error` (a failed check, not a refusal), viewer → `denied` without a write, empty field over a
  recorded code clearing it, and `logFailed: true` when activity cannot be written.

Changing a tier boundary, a population or a denominator here means touching these tests, which is the
intended friction: `daysUntil` is the only place in this topic that reads a wall clock, and everything
downstream consumes its output as precomputed data. ADR-007 changed what progress is *for* (the
dropout rule) without changing the progress math — see
[Attendance and Dropout Eligibility](../workflows/attendance-and-dropout-eligibility.md); the roster's
T2MIS consumption is [Reports and the T2MIS Export](reports-and-t2mis-export.md).
