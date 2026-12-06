---
type: module
title: Batches Module — the Reference Data Layer, Lifecycle Pipeline and Urgency Engine
description: The batches module as the pattern every other module copies - the fetch to map to derive contract with `DB_TO_UI_STAGE` as its total-map reference, the lifecycle pipeline where `entre` is UI-only and `blocked` surfaces as `pending`, and the pure computed-on-read urgency, attention and KPI rules that feed attendance, documents and billing downstream.
tags: [batches, lifecycle, urgency, needs-attention, snapshots, mapper, kpi, domain-purity, reference-implementation, trainer-trim, fr-03, fr-04, fr-05]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
---

# Batches Module — the Reference Data Layer, Lifecycle Pipeline and Urgency Engine

`batches` is the repository's reference module, and `RULES.md` names it twice: rule 17 (**[review]**)
makes `modules/batches/data/batches.ts` the implementation every other entity contract copies, and
rule 18 (**[types]**) makes `DB_TO_UI_STAGE` its enum bridge the example of totality. The file labels
itself "FOUNDATIONAL EXAMPLE", so a change here lands as a template whether or not you meant it to.

The module also owns the dashboard's signature surface — the needs-attention queue and the KPI
derivation — and it is where progress, the learner roster and the RQM code live. It supplies `data/`,
pure `domain/` and `ui/`. Almost everything time-sensitive is decided in `domain/` as a pure function
of an already-mapped `Batch`; the single wall-clock read sits in the mapper, so every downstream tier,
queue order and KPI is computed from precomputed day counts.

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
  M --> D
  A --> D
  D --> O
  A --> O
  M --> UI[BatchCard, BatchModal, TableView,<br/>NeedsAttentionQueue, KpiSummary]
  A --> UI
  D --> UI
```

## The reference contract, stated once

The full contract — the snapshot union, the `withTenantAccess` fold, guard ordering, totality, the
write-side form — belongs to
[Module Boundaries and the Data Layer Pattern](../architecture/module-boundaries-and-data-pattern.md).
This page states it once and then only records what `batches` itself does with it.

The pattern is three layers with an explicit boundary between them: **fetch** (typed Supabase query,
the only layer that touches the database), **map** (exported pure `mapBatchRow`, DB row to `Batch`),
**derive** (module-private date and lifecycle helpers reached only through the mapper). Because steps
2–3 are pure they are testable without a database, and `tests/unit/batches.test.ts` exercises
`mapBatchRow` directly against fixture rows. A `tenant_id = …` filter from a validated scope only
*selects* which school a screen is about; RLS remains the authorization boundary (rule 2, **"never
authorize by tenant in JS"**, **[review]**). Omitting the filter is not a widening — it returns every
row RLS already allows, which only `/overview` and `/trainer` ask for.

Rules 17–19 and 23 are the ones a change here must satisfy: the three-layer contract (17), the bridge
in the mapper rather than in components (18), an honest discriminated snapshot with the guard order
that keeps a failure visible (19), and status conveyed by text plus icon rather than colour alone
(23). All four are **[review]** except 18, which is **[types]**.

Two `ok` fields answer different questions: `dataAsOf` is the newest `updated_at` — when a batch was
last *edited* — while `fetchedAt` is when the snapshot was *read*. Every request is a live read, so
only `fetchedAt` becomes a "Data as of" stamp. `getBatches()` is the throwing convenience wrapper for
callers that cannot render a state.

## Lifecycle derivation and the enum bridge

The UI pipeline is seven stages (`aou / ntp / tip / train / entre / assess / bill`), derived from the
single `current_stage` enum: every stage before it is `done`, it is `active`, the rest `pending`.
`DB_TO_UI_STAGE: Record<DbLifecycleStage, LifecycleStageKey | null>` is total, so a new DB enum
variant fails `tsc` until its UI treatment is chosen (rule 18) — and `null` is itself a decision.

```mermaid
stateDiagram-v2
    direction LR
    state "aou (AOU)" as aou
    state "ntp (NTP)" as ntp
    state "tip (TIP)" as tip
    state "training (Training)" as train
    state "Assessment" as assess
    state "billing (Billing)" as bill
    state "No stage active" as blocked
    state "All stages done" as completed

    [*] --> aou
    aou --> ntp
    ntp --> tip
    tip --> train
    train --> assess
    assess --> bill
    train --> blocked: current_stage blocked
    blocked --> train: blocker cleared
    bill --> completed: current_stage completed
    completed --> [*]

    note right of train
        entre is a UI-only stage between
        train and assess — no DB column,
        so it can never be the active stage
    end note
```

`completed` maps to `null` and marks *everything* done; `blocked` maps to `null` and marks nothing
active, so a blocked batch never looks like it is progressing. `entre` has no contract column and is
therefore auto-marked `done` for every batch past `train`.

Two normalizations are lossy on purpose, and the mapper keeps the lost fact alongside:

- DB `blocked` status surfaces as UI `pending` (the UI has no blocked tier), so `Batch.blocked` is set
  from either `status` or `current_stage` and is what the attention queue reads.
- `rqm_code` is trimmed and a whitespace-only value becomes `null`. `Batch.id` stays the internal
  batch code — display uses `displayBatchId` (`domain/rqm.ts`), which prefers the RQM code, so keys,
  URLs, lookups and `batchId` fields never follow the official code while every label does.

## Two sentinels that must not lie

- **A missing `billing_deadline` reads `null`, not `undefined`.** `row.billing_deadline ?? null` is
  deliberate: where the column is absent, `select('*')` yields `undefined`, which would slip past
  every `!== null` "no deadline recorded" check. ADR-008 makes the deadline an explicit commitment
  and null means "not recorded".
- **`daysUntil` returns `Infinity`, not `NaN`, for an absent or unparseable date.** `Infinity` is the
  established "no known deadline" sentinel; `NaN` would silently corrupt sorting and every urgency
  comparison. `urgencyTier` maps it to `muted`, `hasRecordedBillingDeadline` refuses to count it down,
  and `shared/ui/UrgencyIndicator` prints "not recorded" instead of "Infinity days".

## The urgency engine: inputs, as-of discipline, and why computed-on-read

`domain/urgency.ts` is pure and reads no clock. Its input is the number the mapper already computed
(`daysToBilling`), plus three booleans off the same `Batch` (`status`, `bsrs`, the `bill` stage
status). The tier is negative days `overdue`, ≤6 `critical`, ≤21 `warning`, beyond `on-track`, and a
non-finite value `muted` — boundaries inclusive, so 6 and 21 stay inner and 7/22 step out
(`tests/unit/urgency.test.ts` pins exactly those edges). `ui/billTone.ts` is an exhaustive `switch`
over `UrgencyTier` with a `never` default, so a new tier fails compilation until it gets a tone;
`muted` deliberately takes the neutral icon-and-word treatment.

Because the clock lives only in `daysUntil`, as-of discipline is mechanical: `batches.test.ts` freezes
it with `vi.setSystemTime('2026-06-01T00:00:00Z')` around the one clock-reading block, and
`dashboard-domain.test.ts` needs no clock at all because `daysToBilling` arrives precomputed.

Computed-on-read beats a stored flag here because the two facts the tier depends on change
independently and often: the calendar moves daily and the obligation closes on a document or stage
change. A stored `urgency` column would be correct only at the moment of the write and would need a
cron to re-age it; a stored `is_overdue` flag would additionally have to be un-set by an unrelated
write. Instead there is no `alerts_log` table and no scheduler: every alert, tier and KPI derives from
the same snapshot, so a count cannot drift from the batches driving it and a re-read is always current.

Separately, `hasOpenBillingObligation` is deadline-agnostic (not completed, BSRS not verified, billing
stage not done) and `hasRecordedBillingDeadline` decides countability. That split lets a batch owe
billing work with no deadline recorded, surfaced as a data gap rather than a countdown. `Batch.bsrs`
is the outbound signal, so a verified billing report closes an obligation; financial fields never
enter `Batch` at all.

## Downstream fan-out

Batch facts are the input to four other disciplines, each of which owns its own rules:

- **Progress** — `domain/progress.ts` is the only reader of `completedSessions` / `totalSessions`,
  answers `null` unless both exist and caps the percentage at 100.
- **Attendance eligibility** — the attendance API's contract; the dropout rule is planned as
  `modules/attendance/domain/eligibility.ts`, keyed on the batch's `total_sessions`.
- **Document requirements** — the mapper backfills the embedded documents against the batch's own
  program catalog, so "no row means missing" is this contract's decision; measurement lives in
  `modules/documents/domain/compliance.ts`.
- **Billing readiness** — `modules/billing/domain/readiness.ts` reads `status` and the hand-typed
  `progressPct` for its threshold, and the billing engine reads the obligation. The rules themselves
  live on [Documents and Evidence](documents-and-evidence.md),
  [Attendance and Dropout Eligibility](../workflows/attendance-and-dropout-eligibility.md) and
  [Billing Engine and Packet Queue](billing.md).

## Attention, metrics, alerts and the trainer trim

`domain/attention.ts` builds the queue from recorded facts only. A sync failure leads everything —
it means the other items may be missing. Then urgent work (blocked, overdue) before due work (inside
the 21-day `BILLING_DUE_WINDOW_DAYS` window), most overdue first, with the original index as the final
tiebreak. An untracked document is not "missing", and open batches with no deadline collapse into
**one** aggregate `billing-deadline-missing` row rather than N identical ones. Items carry structured
facts, never display copy.

`ui/dashboard/NeedsAttentionQueue.tsx` renders at most eight, states the remainder, and conveys
severity as a word plus an icon, never colour alone (rule 23). Its empty copy names the three things
actually checked — recorded deadlines, documents, batch statuses — rather than a bare all-clear.

`domain/metrics.ts` is the one canonical KPI summary, computed over a single active population so an
active-batch count never sits beside a completed cohort's roster, and it reads no clock.
`deriveTrainerMetrics` destructures the four billing keys out of the summary object itself, so rule 5
(**trainer DTOs omit billing server-side, not via CSS**, **[review]**) holds at runtime and not merely
in the type. Because the mapper is role-blind, the trim is the summary's job; the roster path
withholds `learner_details` by selecting `*` on the per-batch fetch only, so it is the `/report`
callee and the details read policy that guard the trainer there.
`domain/alerts.ts` is a second reader of the same rows for the analytics donut, and `schoolSummaries`
is the cross-school projection built from the same metrics and attention functions.

## Guard ordering and where the routes fold in

`app/(dashboard)/t/[tenantCode]/dashboard/page.tsx` is the guard-ordering reference: forced `denied`,
then `sync-failed` **with zero rows**, then no-tenant-access, then empty. That `syncFailed &&
batchCount === 0` conjunction before the empty branch is the whole of rule 19's ordering — a "no
batches yet" panel over a zero-row failure reads as an empty school. A `sync-failed` with rows still
renders the data plus `DashboardCallouts`. `/overview` collapses every non-`ok` snapshot to one
"Unable to load data" state and `/trainer` renders no metrics row at all, so neither carries the
banner. `/batch-cards` is a legacy shim forwarding to `/t/<school>/batch-cards`, which passes the RQM
edit prop only for `admin`/`coordinator` — usability only, since the action re-checks the role and
RLS refuses the write.

Two edges worth knowing: `rqm_code` is editable from the card and table views, while
`billing_deadline` has no edit or import path and can arrive only with the row; `Batch.ntpLag` has no
source, so the `ntp-lag` alert can never fire and the cards print "Not recorded" rather than a green
"Same-day".

## Tests that pin this

`tests/unit/batches.test.ts` pins the whole-days result from a frozen date, `Infinity` for null *and*
`not-a-date`, distinct-date session counting, the absent-column path, the lifecycle bridge per enum,
blocked-fact retention, document backfill and the RQM-code labelling split. `dashboard-domain.test.ts`
pins the tier sentinel, obligation closing, the due window, the aggregate data-gap row, the trim's
runtime absence and the overview's grouping. `urgency.test.ts` pins the 6/7 and 21/22 edges.

Changing a tier boundary or a denominator means touching these tests, which is the intended friction:
`daysUntil` is the only clock read in this topic, and everything downstream consumes its output as
precomputed data.