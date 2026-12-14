---
type: workflow
title: "Workflow: Attendance and Dropout Eligibility (ADR-007)"
description: "The ADR-007 dropout rule as the code must implement it — the two independent triggers with a tenant-overridable 20% default, the excused flag's safe default, the consecutive-recorded-row reading with its unmarked-date limit and as-of cap, why dropout stays a computed signal with a manual is_active flip, and where the attendance module is still a README."
tags: ["attendance", "dropout", "eligibility", "adr-007", "max-absence-percent", "excused", "unexcused-streak", "not-built"]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T09:51:35.844Z
sources:
  - id: openwiki-source-8f796c53c61a2ef746e1465c
    resource: repo://app/(dashboard)/trainer/classes/%5BbatchId%5D/attendance/page.tsx
  - id: openwiki-source-6dcf63b91d0ebde445efd272
    resource: repo://app/(dashboard)/trainer/classes/page.tsx
  - id: openwiki-source-f8cfb11c14504e1f5bffb66c
    resource: repo://app/(dashboard)/trainer/page.tsx
  - id: openwiki-source-6c5e30490a0c4602d7931405
    resource: repo://docs/adr/ADR-001-billing-and-domain-model.md
  - id: openwiki-source-9c4f624af786337110d6df8a
    resource: repo://docs/adr/ADR-004-untracked-document-semantics.md
  - id: openwiki-source-a201158b72d575d540d15779
    resource: repo://docs/adr/ADR-007-attendance-based-dropout-rule.md
  - id: openwiki-source-dc20addc30fb71fa529c13bd
    resource: repo://docs/IMPLEMENTATION_PLAN.md
  - id: openwiki-source-4595a1e6fe535111115d19cf
    resource: repo://docs/LIVE_DATA_MIGRATION_PLAN.md
  - id: openwiki-source-0b69ed218604c13179fe57f0
    resource: repo://docs/MVP_PRD.md
  - id: openwiki-source-c9205861c1590a2b4149e28b
    resource: repo://docs/TRD.md
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-bac9ca9767a57004b7fbd175
    resource: repo://lib/supabase/database.types.ts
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
  - id: openwiki-source-6af3f09918cb46eabe775144
    resource: repo://modules/batches/domain/metrics.ts
  - id: openwiki-source-025412e1495434dbc439962f
    resource: repo://modules/batches/domain/progress.ts
  - id: openwiki-source-11143d90a0b8c4cf26c3fe0d
    resource: repo://modules/batches/ui/BatchCard.tsx
  - id: openwiki-source-886b912a26937e31a540838d
    resource: repo://modules/batches/ui/BatchModal.tsx
  - id: openwiki-source-2cad937ecfecf0d996572e65
    resource: repo://modules/batches/ui/KpiSummary.tsx
  - id: openwiki-source-59b33492a169d8eadf1c8ad1
    resource: repo://modules/billing/domain/readiness.ts
  - id: openwiki-source-1d56d4ea0a3a5a0ef9c322a5
    resource: repo://modules/shell/ui/MetricsRow.tsx
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-d9a6154810528b0710445f92
    resource: repo://shared/types.ts
  - id: openwiki-source-03656dd9cbbc89345a506c19
    resource: repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql
  - id: openwiki-source-9db8826ef803807be7854211
    resource: repo://supabase/migrations/20260910120000_add_adr001_billing_domain.sql
  - id: openwiki-source-79c2984b4ebc22667b81e541
    resource: repo://supabase/migrations/20261024071359_adr007_attendance_dropout_rule.sql
  - id: openwiki-source-acb73c82b90d7c0325351e5f
    resource: repo://supabase/migrations/README.md
  - id: openwiki-source-2020074c6fdeab02aae020b7
    resource: repo://tests/unit/batches.test.ts
  - id: openwiki-source-4b1944144311805b722ef6ef
    resource: repo://tests/unit/dashboard-domain.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-13T09:51:35.844Z" }
---

# Workflow: Attendance and Dropout Eligibility (ADR-007)

Attendance is the most load-bearing fact in this product and the least built. It is what progress
is supposed to mean and what decides whether a scholar stays enrolled, yet the only attendance
code in the repository is one embedded read inside the batch mapper. The dropout rule is locked,
stored in three columns, and **evaluated by nothing**: `modules/attendance/` holds a `README.md`
and no other file, so there is no `domain/eligibility.ts` to extend, only a design to implement
from scratch.

## The rule

[ADR-007](../../docs/adr/ADR-007-attendance-based-dropout-rule.md) **Elig-2** supersedes ADR-001's
`Elig` row and locks: a scholar is dropped from the program if **(a)** total absences exceed
**20% of the batch's `total_sessions`** — allowed absences `⌊total_sessions × percent ÷ 100⌋`,
the `(n+1)`th absence disqualifying — **or (b)** the scholar accumulates **3 consecutive
unexcused absences**, whichever trips first. It is a locked domain fact in
[`RULES.md`](../../RULES.md) ("Locked domain facts": "not rules about code, but constants that
code must not contradict"), sitting in the same list as the progress formula, and rule 31's
precedence chain (`docs/MASTER_PRD_SRS.md` → `docs/TRD.md` →
`docs/IMPLEMENTATION_PLAN.md`, "consult the ADRs before changing schema or billing math")
puts the ADR above all three documents. The 20% figure is a **program default**, not a
hardcoded number — see [Threshold resolution](#threshold-resolution).
The retired rule was a fixed ≥5 absences, stored as `max_absences = 4`, and a *payment*
exclusion rather than an enrollment outcome.

- **Nothing is a constant.** `total_sessions` is the denominator, is `nominal hours ÷ 8`
  snapshotted at batch creation (E2/D3), and is frozen so it never moves with the calendar.
  Because progress divides by that same snapshot, changing `total_sessions` moves both the
  progress bar and the dropout threshold — re-snapshotting or correcting it silently re-marks
  every scholar in the batch. A batch with a null `total_sessions` cannot be evaluated at all.
- **The comparison is strict.** `absences > allowed`, so exactly 20% is still eligible and the
  next absence drops; the ADR's rounding note derives this shape from ADR-001's `actual > allowed`
  with `allowed` moved from a hardcoded count to a per-batch floor. The floor matters at small
  sizes: on a 1–4 session batch `allowed` is **0**, so the first absence drops while trigger (b)
  is still unreachable.
- **Both triggers are independent and either is sufficient.** The streak fires even far inside
  the percentage, so an implementation must return whichever trips and must not short-circuit on
  "under threshold". The migration's own column comment repeats it: the 3-consecutive-unexcused
  streak "drops the scholar independently of this threshold".

Deductions do not move with it: ADR-001 **FF2** still runs off the raw per-scholar absence count
on the final tranche, independent of the threshold (Elig-6), so a scholar can accrue a ₱160
deduction for sessions attended before a dropout took effect. See [Billing](../modules/billing.md).
A dropout discovered late is handled like any other attendance correction — a new `activity_log`
event (X2), the next billing generation reflecting it — never a rewrite of a generated record,
which is append-only.

```mermaid
flowchart TD
  START["evaluate(scholar rows ordered by attendance_date, excused, total_sessions, percent)"] --> TS{"total_sessions recorded?"}
  TS -->|no| NA["unavailable - never eligible"]
  TS -->|yes| PCT{"absences > floor(total_sessions * percent / 100)?"}
  PCT -->|yes| DROP["dropped (trigger a)"]
  PCT -->|no| WALK["walk recorded rows in date order"]
  WALK --> RUN{"row"}
  RUN -->|"present"| R0["streak = 0"]
  RUN -->|"absent, excused"| R0
  RUN -->|"absent, unexcused"| R1["streak += 1"]
  R1 --> HIT{"streak >= 3?"}
  HIT -->|yes| DROP
  HIT -->|no| NEXT["next row - an unmarked date between rows does not reset"]
  NEXT --> WALK
  R0 --> NEXT
```

## Mechanics that decide the shape of the code

**The streak counts consecutive *recorded* rows, ordered by `attendance_date` (Elig-4).** No
session-calendar table exists — `schedule_pattern` stays free text per D3 — so a date with no
row is **unmarked**, not proof of absence. An absence run breaks on a recorded *present* (or
excused) row only; a calendar gap between two absences does not reset it, and reading an
unmarked holiday as an absence trips the 3-consecutive rule on schedule alone. ADR-004's
"absent key ≠ evidence" caution is the same idea applied to documents. This is a **known failure
mode accepted for MVP**, not a bug to silently patch: nothing reconciles the rule against a
syllabus, and the ADR's non-goals say so explicitly — no session-calendar table is added. Closing
it is its own change, and any implementation must keep the row-based reading until one lands.

That ordering is also where a green unit suite still fails in production: the tuple must be
sorted by `attendance_date`, and an `.order()` left off the fetch is invisible to fixtures,
which arrive pre-sorted. A trainer re-marking an old date UPDATEs that date's row, so the row
set reshuffles under any implementation that caches order.

**The as-of date caps the walk, and it is not UTC.** A streak must be evaluated over rows on or
before the day being asked about, or a dropped scholar's later marking retroactively un-fires
the trigger. The repository's established "today" is the Manila calendar day: `todayInManila()`
in `modules/batches/data/learners.ts` formats through
`Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' })`, with a comment that a UTC date is a
day behind in the schools' timezone until 08:00. Today that day-paced clock is called once, in
`getTenantRosterSnapshot`, and passed through the pure `mapTenantRoster(rows, facts, asOf)` so
it only ever reaches learner *ages* — the injection shape an eligibility evaluator should copy,
so no `new Date()` lands in the domain.

**`excused` is the only thing keeping an excused absence out of the streak** (Elig-3). It is
meaningful only where `present = false` and defaults to `false`: an absence nobody marked counts
as unexcused, so forgetting to mark cannot excuse a scholar. The reverse default is the subtler
failure and understates dropout risk for every scholar at once. `excused` affects trigger (b)
only — the percentage trigger counts absences, excused or not.

**Eligibility is derived on read, and dropout is a signal, not a write (Elig-5).** Crossing
either threshold surfaces an at-risk state. An **automatic** `is_active` write was rejected on two
grounds, both stated in the ADR: JJ1's "alerts computed on read, no cron", and the app's position
as an internal working layer with TESDA SIS/T2MIS/BSRS still authoritative — the app must not
represent itself as having officially dropped a trainee from the regulator's own systems. So
flipping `learners.is_active = false` stays a **manual registrar action**, informed by the signal.
The column is already carried: the canonical migration's `learners` table has it (`is_active
boolean not null default true`), and `getBatchLearnersSnapshot` deliberately returns every learner
regardless of it — its docstring leaves the exclusion policy to the caller, noting that a
dropped-out scholar's place on a billing roster is a domain decision, not a silent fetch filter.
`mapLearnerRow` drops the floor, though: `database.types.ts` types `learners.is_active` but
neither `ScholarRow` nor any type derived from it exposes one, so a grid has nothing to branch on
until one of them does. The app's only *write* of an `is_active` today is `profiles` deactivation
(`deactivateProfileFromClerkUser`, when a Clerk user is deleted) — a different table owned by
`modules/auth/data/`, so `learners.is_active` is untouched by access management and a registrar's
dropout cannot be conflated with it.

**Progress is not eligibility, and neither is the existing "Dropouts" tile.**
`sessionProgress()` returns `null` when either half of the pair is missing and caps the
percentage at 100; `describeSessionProgress()` renders that null as "Sessions not recorded", and
the UI repeats the unavailable state ("Attendance not recorded yet" in `BatchCard`, `BatchModal`
and `KpiSummary`). `deriveDashboardMetrics` averages the pair over active batches that have one,
excluding untracked batches rather than scoring them zero, and
`tests/unit/dashboard-domain.test.ts` fixes both the `null` and the cap. Eligibility scores a
*learner* and answers a yes/no. Because progress divides by the same snapshot, a scholar can sit
at 100% progress and still be dropped on absences.

`Batch.dropouts` is the one learner-count the batch contract already carries, and it is
**unwired**: no mapper assigns it (only `mapBatchRow` builds a `Batch`), so the "Dropouts" cell in
`BatchModal`'s scholars grid prints the `?? '—'` fallback for every batch, and the red tone it
computes can never win. A dropout signal cannot ride on that field — it has to be derived, then
either summed into the batch or shown per scholar.

## Threshold resolution

Two columns hold the number, and precedence is the program default with a per-tenant override:
`program_billing_rules.max_absence_percent numeric(5,2) not null default 20.00`, checked
`> 0 and <= 100`; `tenant_settings.max_absence_percent`, same CHECK, **nullable with no
default**, so null means "inherit the program rule" and an override cannot be born accidentally.
A consumer resolves `tenant ?? program` — the `COALESCE` shape `docs/TRD.md` §16 already
describes for thresholds — treats a null in both as the program default, and never hardcodes a
second 20.

**Not shipped yet:** no code resolves either column. A grep over `app/ modules/ shared/ lib/` for
`max_absence_percent` finds nothing, and `database.types.ts` carries no
`program_billing_rules`/`tenant_settings` threshold field at all. The precedence is what the ADR
and the migration comments describe, not shipped behaviour.

## What exists today

The one live attendance read sits in [`modules/batches/data/batches.ts`](../../modules/batches/data/batches.ts),
whose batch query embeds `attendance_records(attendance_date, present)`. Its readonly
`completedSessions()` counts **distinct attended dates** — a `Set` over rows where `present` is
true — and returns `null` unless both halves exist: a snapshotted `total_sessions` and at least
one attendance row. The `null` matters mechanically, because PostgREST answers an empty embed
with `[]`, never `null`; without the guard, "attendance not recorded here" would read as a real
"0 sessions held". `totalSessions` is the raw `row.total_sessions ?? null`, **not**
zero-defaulted — which is what keeps a missing denominator distinguishable, while the
`currentDay`/`totalDays` compatibility shims derived from the same call do fall back to `0`.

`excused` and `notes` are **not** in that embed, and the embed is batch-level: nothing reads one
row per learner, so the rule's input does not exist yet. The select is `'*'` plus the embed on
`batches`, so a per-learner read is genuinely a new query, not a wider select.

The trainer surfaces are placeholders, but not equally so.
`/trainer/classes/[batchId]/attendance` is 12 lines: a heading reading "Mark attendance" plus
`EmptyState` with "This screen isn't available yet." — it echoes no `batchId` and imports only
`@/shared/ui/EmptyState`, so nothing of the later contract (verify the trainer is assigned before
returning a roster or accepting writes) is written down in the file itself; it lives in this page
and in ADR-001 M2's trainer-assignment table, which is what RLS's `can_trainer_write_batch` already
enforces at the database instead. `/trainer/classes` and the `[batchId]` documents
route are the same `EmptyState`. `/trainer` alone is wired: it calls `getBatchesSnapshot()` and
renders `MetricsRow` from `deriveTrainerMetrics(selectBatchesForDisplay(snapshot))`, with the
billing keys stripped from the object rather than CSS-hidden (rule 5). `MetricsRow` is a thin
placement wrapper around `KpiSummary` used by that dashboard alone, so a trainer does see the
"Session progress" card — its "Attendance not recorded yet" line is the dropout signal's nearest
existing neighbour, and the one copy a trainer will meet.

Attendance is still the module with no code — `modules/attendance/` holds only its `README.md`,
which declares "No code yet" and lists `data/attendance.ts`, `domain/eligibility.ts` and `ui/` as
planned. (In a sentence: the real attendance logic today is `modules/batches/data/batches.ts`'s
embed and `completedSessions()`, not the attendance module.) Every seeding idea meets that: the
trainer-attendance screen writes to `attendance_records` only after the module exists
(`docs/IMPLEMENTATION_PLAN.md` 3.2/4B.2), and `docs/DEMO_DATA_VALIDATION_PLAN.md` excludes
attendance from demo seeding outright because no column or screen can consume the rows.

The boundary is nonetheless live before any of that code is. `attendance` is already a member of
`eslint.config.mjs`'s `domains` array, so the generated `import/no-restricted-paths` zone makes
every other module's `data/` private against `modules/attendance/**` and `modules/batches/**`
private against it in turn (rules 7–8), while only `app/` may reach into any module's `data/` at
all — the escape hatch rule 12 sends new attendance code to `modules/attendance/` and rule 8's
"or fetch in `app/`" clause narrows a per-learner eligibility read to exactly one of two homes.

Both the live attendance read and the eventual eligibility read also sit awkwardly on rule 8 in the
other direction: `completedSessions()` is `modules/batches`'s private logic, or a batch-list fetch
(`getBatchesSnapshot()`, which is where every attendance byte in code today arrives from), and a
**sibling** module can import neither. Reusing it from an attendance surface therefore means one of
three things — the evaluator takes `Batch` values an `app/` caller already fetched, the batch
mapper's batch-level `completedSessions` is re-derived per learner in `modules/attendance`, or the
trainer route fetches both itself in `app/` and hands each module its own slice. Rule 8 forbids the
obvious fourth answer, a cross-module import.

```mermaid
flowchart LR
  DB[("attendance_records: present, excused, attendance_date")]
  DB -->|"embed: date + present only, batch-level"| CS["completedSessions(): distinct attended dates"]
  BATCH[("batches.total_sessions snapshot")] --> CS
  CS --> SP["sessionProgress() / KPI average"]
  STORED[("batches.progress_percent, hand-typed, orZero-ed")] --> PP[progressPct] --> GATE["isBillingReady / billingGate (80)"]
  PP --> PKT["buildPacket: final-tranche blockers (BILLING_READY_THRESHOLD 80)"]
  DB -.->|"per-learner absences, excused, ordered dates"| ELIG["attendance/domain/eligibility.ts - NOT BUILT"]
  BATCH -.->|"floor(total * pct / 100)"| ELIG
  RULES[("program_billing_rules.max_absence_percent / tenant override")] -.-> ELIG
  CLOCK["todayInManila() injected as as-of date"] -.-> ELIG
  ELIG -.->|"signal only (Elig-5)"| MAN["registrar flips learners.is_active"]
```

**A caveat on the gate boxes:** `BILLING_READY_THRESHOLD = 80` lives in
`modules/billing/domain/readiness.ts` and backs `isBillingReady`/`billingGate`;
`modules/billing/domain/packets.ts` imports that same constant and uses it to cut its own
blockers — "the final tranche unlocks at N%" — so `buildPacket` keeps a packet in `draft` on
`batch.progressPct < 80` as well. Both compare the hand-typed `progress_percent` column,
`orZero`-ed in the mapper, not the attendance-derived pair, and no constant named
`PACKET_READY_THRESHOLD` exists. `modules/batches/domain/metrics.ts` says progress "comes from
attendance … never the hand-typed `progress_percent`" and the KPI average honours that, but both
billing paths still read the typed number, so a batch whose typed percent has drifted from its
attendance inherits that drift at the gate *and* in the packet queue.

## The retired rule is still quoted

ADR-007 wins over both product documents, and neither was rewritten, so the `≥5 absences` rule is
still the wording a builder meets in them — even though nothing in the schema holds a fixed count
any more. Five sites, increasingly misleading rather than decreasingly:

- [`docs/MASTER_PRD_SRS.md`](../../docs/MASTER_PRD_SRS.md) (line ~570), in the billing business
  rules: "a scholar with **≥ 5 absences** is excluded from TSF billing." Stated flatly, with no
  supersession note.
- [`docs/MVP_PRD.md`](../../docs/MVP_PRD.md) §7.7.2: "A scholar with **5 or more absences is
  ineligible** for" — the same flat assertion, second copy.
- [`docs/LIVE_DATA_MIGRATION_PLAN.md`](../../docs/LIVE_DATA_MIGRATION_PLAN.md): lists "a scholar
  with **≥5 absences is ineligible**" under "Locked fact", which is exactly the heading a reader
  would trust most.
- [`docs/TRD.md`](../../docs/TRD.md) §16 hands eligibility to `modules/billing/domain/*` and calls
  "eligibility & tranche math" TESDA-fixed constants encoded in domain logic, which is also where
  the flat count came from. **TSF/Allowance absence deduction, though, is still a fixed
  per-absence amount** — the TRD is right about the shape of FF2 and only wrong about the
  threshold (rule 31 ranks both documents *below* the ADRs).
- [`docs/IMPLEMENTATION_PLAN.md`](../../docs/IMPLEMENTATION_PLAN.md) (line ~404), the least
  misleading of the five: its billing phase says `modules/billing/domain/*` "eligibility
  (`absences ≥ 5` makes a scholar ineligible)" and names the file
  `modules/billing/domain/eligibility.ts` — while `modules/attendance/README.md` and ADR-007 both
  place the file in the attendance module.

Consequences: the file the plan names does not exist, and `modules/billing/domain/` holds
`amountInWords.ts`, `packets.ts`, `rates.ts`, `readiness.ts`, `statement.ts` and `tracks.ts` but no
eligibility — so the *location* an old plan points at is off by a module. The retired rule was a
**TSF-billing exclusion**, so copying it keeps a dropped scholar in the allowance roster within
reach of an FF2 deduction; the ADR makes dropout an enrollment outcome on top. And `max_absences`
is gone from both tables, so nothing holds `4` any more — but `4` is not usable as a percent:
cast to `4.00` it drops a scholar one absence into a 45-session batch instead of allowing nine.

Two documents at least point forward: ADR-001's own **Elig** row is struck through in place with a
"Do not implement the rule as stated below" banner, and `RULES.md`'s locked-facts list already
carries the ADR-007 wording (as does `CONTEXT.md`). A builder who checks the ADR or the rules file
is safe; one who checks the PRD, MVP PRD, migration plan, TRD or implementation plan is not.

## Where the rule lands in storage

One additive migration,
[`20261024071359_adr007_attendance_dropout_rule.sql`](../../supabase/migrations/20261024071359_adr007_attendance_dropout_rule.sql),
adds the three columns and three column comments; every statement is guarded (`add column if not
exists` / `drop column if exists`), so a re-run is a no-op. Nothing about it is a rename: `4`
counted sessions and `20.00` is a share, so the retired count has no meaningful conversion and the
old column is dropped from both tables rather than kept beside the new one — two thresholds in
two units on one axis is exactly the "silently disagree" failure.

It shipped as a new file because Supabase keys applied migrations on the version string:
editing a recorded file changes the repository and never the database, leaving the repo claiming
`max_absence_percent` while the live column stayed `max_absences`. Migrations run in filename
order, so the additive file is correct either way. (The migration's header cites rule 3 for the
additive requirement; rule 20 is the one that actually governs — new migrations are additive and
`database.types.ts` is regenerated after — while rule 3 is about the service-role key. The
mechanical conclusion is the same.)

The same shape, incidentally, is why re-labelling the old column is not an option: `4` counts
sessions and `20.00` is a percent, so altering the type would reinterpret every stored row rather
than migrate it.

Two operational details are worth carrying. The migration was recorded live under a version
differing from its original filename, and `supabase/migrations/README.md` says to check the
version the tool recorded and rename the file to match rather than leave a filename no ledger row
matches; that same README's 2026-10-24 block records each ADR-007 column as present live, verified
by name, with no `max_absences` left on either table. The repository file *is* now on the recorded
version (`20261024071359`), so the rename is done. Ledger and apply procedure:
[Data Model and RLS](../architecture/data-model-and-rls.md) and
[Live Supabase and Migrations](../operations/live-supabase-and-migrations.md).

Rows stay editable in place, with no lock flag, even after billing (ADR-001 **X2**). The
`attendance_records` policies from `20260910120000` encode it: INSERT and UPDATE admit
`can_trainer_write_batch(batch_id)` **or** `can_manage_tenant(tenant_id)`, DELETE is
`can_manage_tenant` only — a trainer corrects by updating `present`/`excused`, not by deleting
evidence. The existing policies already cover `excused`; ADR-007 adds no policies. Each
correction should append an `activity_log` event (X2), but **no trigger writes one** — the only
migrations that create triggers for these tables are the `*_set_updated_at` ones — so a new
attendance write path has to author its own event or the audit trail quietly stops. The helper
exists and is deliberately best-effort: `appendActivity()` in
`modules/activity/data/activity.ts` inserts one row and returns `{ ok: false }` on failure rather
than throwing, because the caller's write has already landed. Its one caller today is the
tenant-scoped RQM action (`app/(dashboard)/t/[tenantCode]/actions.ts`), which is the shape an
attendance action should copy. Note the direction: `appendActivity` lives in another module's
`data/`, legal only from `app/` — a write already inside `modules/attendance/data/` cannot import
it, so either the action lives in `app/` or the module re-implements the insert.

The table also carries a unique constraint on `(tenant_id, batch_id, learner_id,
attendance_date)`, so a second write for one learner-date is an UPSERT or a merge, and an
`updated_at` trigger already exists.

## What a builder has to create

Order is forced by the data:

1. **A per-learner attendance read** in `modules/attendance/data/attendance.ts`, following the
   snapshot → map → derive contract of rule 17 (rules 14/17 are `[review]`; the import boundary is
   `[lint]`). Widen the select past the module boundary's current `attendance_date, present` pair
   to include `excused`, and order by `attendance_date` at the database rather than in the
   component — an unordered result is a silent streak bug. Until `database.types.ts` is
   regenerated there is no `attendance_records` table type to lean on, so this contract declares
   its own row shape exactly as `batches.ts` does for its embed.
2. **`modules/attendance/domain/eligibility.ts`**, pure over injected rows (rule 14): the floor,
   the ordered unexcused streak that survives unmarked gaps, both triggers returned independently,
   and an unavailable result when `total_sessions` is missing — mirroring `sessionProgress()`
   rather than inventing a second unavailable style. The as-of date goes in as a parameter,
   sourced from `todayInManila()`.
3. **Types.** `database.types.ts` carries none of the three new columns and has no
   `attendance_records` table at all — the table exists in code only as a two-field inline embed
   shape under the batch query's row type — and nothing carries `learners.is_active` into the UI
   domain. Rule 20 wants regeneration first, but the file is hand-maintained and carries columns
   ahead of their records (`batches.billing_deadline` is the live example), and a regeneration
   swaps the whole file, so until it happens a hand-written wrapper must carry the two
   `attendance_records` columns — and the threshold columns — optionally rather than trust the
   generated `Row`. Note that `learners.is_active` also needs a
   home on `ScholarRow`, which no mapper currently fills.
4. **The signal surface**, showing "not recorded" distinctly from "0 absences" (rule 23: text +
   icon, never colour alone; an unsourced metric renders "—" plus what is missing, never 0).
   `BatchCard`'s "Attendance not recorded yet" fallback is the precedent. Do not reach for
   `Batch.dropouts` — it is typed but never mapped.
5. **Marking UI** (new) on `/trainer/classes/[batchId]/attendance`, writing through the unique
   constraint rather than inserting blindly, and appending each correction's `activity_log`
   event. The surface is currently an `EmptyState` with no `batchId` in its signature and no
   `params`, so the route also needs the batch resolution and the gating this page describes: RLS
   already refuses writes to an unassigned batch, but the screen has to know a denominator before
   it can offer a form at all.

There is no test to inherit on the eligibility side: the existing pins are all progress —
`tests/unit/batches.test.ts` fixes distinct-date counting and the two null `completedSessions`
cases (an empty embed, and a null `total_sessions`), `tests/unit/dashboard-domain.test.ts` the
`null`/cap behaviour of `sessionProgress()` and the KPI average that excludes untracked batches.
Nothing touches `excused`, `max_absence_percent` or a dropout boundary; the closest anything comes
is `fixtureRow`, whose `attendance_records` entries carry only `attendance_date` and `present`, so
a widened read breaks that fixture before it breaks a test. Rule 35's standing convention is that
domain layers are tested with fixed as-of dates — `dashboard-domain.test.ts` builds its clocks "by
construction" rather than reading one — so an eligibility suite supplies the as-of date as a
fixture parameter. The ADR's own worked example — 45 sessions, 9 allowed, the 10th dropping —
belongs in a fixture beside a 2-consecutive-then-marked case, an
unmarked-gap case, a shuffle-proof out-of-order row set, and a scholar marked past the as-of
date.

## Boundaries of this page

`attendance_records` schema and RLS:
[Data Model and RLS](../architecture/data-model-and-rls.md); trainer scope and role
authority: [Tenant Scoping and Role Authority](tenant-scoping-and-role-authority.md);
batch lifecycle and the `total_sessions` snapshot:
[Batches and Lifecycle](../modules/batches-and-lifecycle.md); module layering:
[Module Boundaries and Data Pattern](../architecture/module-boundaries-and-data-pattern.md).
Start here for orientation: [Quickstart](../quickstart.md).
