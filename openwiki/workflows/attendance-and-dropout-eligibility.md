---
type: workflow
title: "Workflow: Attendance and Dropout Eligibility (ADR-007)"
description: "The ADR-007 dropout rule as schema and as a contract for code that does not exist yet — the two independent triggers, the safe `excused` default, the recorded-row reading with its unmarked-date limit and as-of cap, why dropout stays a computed signal with a manual is_active flip, and the guarded migration pair the rule reads."
tags: ["attendance", "dropout", "eligibility", "adr-007", "max-absence-percent", "excused", "unexcused-streak", "not-built"]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-08T07:57:49.887Z
---

# Workflow: Attendance and Dropout Eligibility (ADR-007)

Attendance is what progress is supposed to mean and what decides whether a scholar stays enrolled,
yet the only attendance code in the repository is one embedded read inside the batch mapper. The
dropout rule is locked, stored in three columns, and **evaluated by nothing**: `modules/attendance/`
holds a `README.md` and no other file, so there is no `domain/eligibility.ts` to extend, only a
design to implement from scratch. Recording is correspondingly sparse — no marking screen exists;
until one does, rows can only enter through the database.

## The rule

[ADR-007](../../docs/adr/ADR-007-attendance-based-dropout-rule.md) **Elig-2** supersedes ADR-001's
`Elig` row and locks: a scholar is dropped from the program if **(a)** total absences exceed
**20% of the batch's `total_sessions`** — allowed absences `⌊total_sessions × percent ÷ 100⌋`,
the `(n+1)`th absence disqualifying — **or (b)** the scholar accumulates **3 consecutive
unexcused absences**, whichever trips first. It is a locked domain fact in
[`RULES.md`](../../RULES.md) (rule 30 makes ADR-007 the authority; the same line sits beside the
progress formula in the "not rules about code, but constants that code must not contradict" list).
The retired rule was a flat `absences ≥ 5` (stored `max_absences = 4`) and a *payment* exclusion,
not an enrollment outcome.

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
- **Both triggers are independent.** The streak fires even far inside the percentage, so an
  implementation must return whichever trips and must not short-circuit on "under threshold".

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
"absent key ≠ evidence" caution is the same idea applied to documents.

That ordering is also where a green unit suite still fails in production: the tuple must be
sorted by `attendance_date`, and an `.order()` left off the fetch is invisible to fixtures,
which arrive pre-sorted. A trainer re-marking an old date UPDATEs that date's row, so the row
set reshuffles under any implementation that caches order.

**The as-of date caps the walk, and it is not UTC.** A streak must be evaluated over rows on or
before the day being asked about, or a dropped scholar's later marking retroactively un-fires
the trigger. The repository's established "today" is the Manila calendar day: `todayInManila()`
in `modules/batches/data/learners.ts` formats through
`Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' })`, with a comment that a UTC date is a
day behind in the schools' timezone until 08:00. Today that day-paced clock only reaches learner
*ages* (`mapTenantRoster`), so the as-of must be an injected parameter — no `new Date()` in the
domain.

**`excused` is the only thing keeping an excused absence out of the streak** (Elig-3). It is
meaningful only where `present = false` and defaults to `false`: an absence nobody marked counts
as unexcused, so forgetting to mark cannot excuse a scholar. The reverse default is the subtler
failure and understates dropout risk for every scholar at once. `excused` affects trigger (b)
only — the percentage trigger counts absences, excused or not.

**Eligibility is derived on read, and dropout is a signal, not a write (Elig-5).** Crossing
either threshold surfaces an at-risk state; flipping `learners.is_active = false` stays a manual
registrar action, per JJ1 (alerts computed on read, no cron). `is_active` has existed since the
canonical migration; `getBatchLearnersSnapshot` deliberately returns every learner regardless of
it and leaves the exclusion policy to the caller. The app's only *write* of an `is_active` today
is `profiles` deactivation (`deactivateProfileFromClerkUser`, when a Clerk user is deleted) — a
different table and a different directory, so `learners.is_active` is untouched by access
management and a registrar's dropout cannot be conflated with it. Nothing reads
`learners.is_active` yet either.

**Progress is not eligibility.** `sessionProgress()` returns `null` when either half of the pair
is missing and caps the percentage at 100; `describeSessionProgress()` renders that null as
"Sessions not recorded" and `BatchCard` as "Attendance not recorded yet". `deriveDashboardMetrics`
averages the pair over batches that have one, excluding untracked batches rather than scoring
them zero, and `tests/unit/dashboard-domain.test.ts` fixes both the `null` and the cap.
Eligibility scores a *learner* and answers a yes/no. Because progress divides by the same
snapshot, a scholar can sit at 100% progress and still be dropped on absences.

## Threshold resolution

Two columns hold the number, and precedence is the program default with a per-tenant override:
`program_billing_rules.max_absence_percent numeric(5,2) not null default 20.00`, checked
`> 0 and <= 100`; `tenant_settings.max_absence_percent`, same CHECK, **nullable with no
default**, so null means "inherit the program rule" and an override cannot be born accidentally.
Both are batch-scoped only in the sense that they are a share of a per-batch denominator — the
stored number is one row per program or per tenant, so a consumer resolves `tenant ?? program`,
treats a null in both as the program default, and never hardcodes a second 20.

**Needs confirmation:** no code resolves either column, so the precedence is what the ADR and the
migration comments describe, not shipped behaviour.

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
row per learner, so the rule's input does not exist yet.

The trainer surfaces are placeholders. `/trainer/classes/[batchId]/attendance` renders "Mark
attendance", echoes `batchId`, and states the contract for later (verify the trainer is assigned
before returning a roster or accepting writes); `/trainer` renders a `MetricsRow` from the batch
snapshot. Both rewire when the module lands — `attendance` is already listed in
`eslint.config.mjs`'s `domains` array, so the import-boundary lint zones exist for it before any
of its code does: new attendance code goes in the module, not in `app/` (rule 12), while `app/`
may fetch from a module's `data/` and other modules may not (rules 7–11).

```mermaid
flowchart LR
  DB[("attendance_records: present, excused, attendance_date")]
  DB -->|"embed: date + present only, batch-level"| CS["completedSessions(): distinct attended dates"]
  BATCH[("batches.total_sessions snapshot")] --> CS
  CS --> SP["sessionProgress() / KPI average"]
  STORED[("batches.progress_percent, hand-typed")] --> PP[progressPct] --> GATE["isBillingReady / billingGate (80%)"]
  DB -.->|"per-learner absences, excused, ordered dates"| ELIG["attendance/domain/eligibility.ts - NOT BUILT"]
  BATCH -.->|"floor(total * pct / 100)"| ELIG
  RULES[("program_billing_rules.max_absence_percent / tenant override")] -.-> ELIG
  CLOCK["todayInManila() injected as as-of date"] -.-> ELIG
  ELIG -.->|"signal only (Elig-5)"| MAN["registrar flips learners.is_active"]
```

**A caveat on the gate box:** `isBillingReady` and the packet unlock's `PACKET_READY_THRESHOLD`
compare `progressPct` — the hand-typed `progress_percent` column, `orZero`-ed in the mapper —
against 80, not the attendance-derived pair. `modules/batches/domain/metrics.ts` says progress
"comes from attendance … never the hand-typed `progress_percent`" and the KPI average honours
that, but the billing gate still reads the typed number. A batch whose typed percent has drifted
from its attendance inherits that drift at the gate.

## The retired rule is still quoted

ADR-007 wins over both product documents, but neither was rewritten, so the `≥5 absences` rule is
still the wording a builder meets first:

- [`docs/MASTER_PRD_SRS.md`](../../docs/MASTER_PRD_SRS.md), in the billing business rules: "a
  scholar with **≥ 5 absences** is excluded from TSF billing."
- [`docs/TRD.md`](../../docs/TRD.md) hands eligibility to `modules/billing/domain/*` and calls the
  tranche constants "TESDA-fixed constants", which is also where the flat count came from
  (rule 31 ranks both documents *below* the ADRs).
- [`docs/IMPLEMENTATION_PLAN.md`](../../docs/IMPLEMENTATION_PLAN.md) still plans
  `modules/billing/domain/eligibility.ts` for `absences ≥ 5`.

Three consequences follow. The file the plan names does not exist, and `modules/billing/domain/`
holds amount, packet, rate, readiness and statement math but no eligibility — so the *location* an
old plan points at is off by a module. The retired rule was a **TSF-billing exclusion**, so
copying it keeps a dropped scholar in the allowance roster; the ADR makes dropout an enrollment
outcome. And `max_absences` is gone from both tables, so nothing holds `4` any more — but `4` is
not usable as a percent: cast to `4.00` it drops a scholar one absence into a 45-session batch
instead of allowing nine.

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
order, so the additive file is correct either way — rule 20's standing additive requirement, and
the safe answer while the applied/unapplied question is unanswered.

Two operational details are worth carrying. The migration was recorded live under a version
differing from its original filename, and `supabase/migrations/README.md` says to rename the
file to the recorded version rather than leave a filename no ledger row matches; that same
README records each ADR-007 column as present live, verified by name, with no `max_absences`
left on either table. Ledger and apply procedure:
[Data Model and RLS](../architecture/data-model-and-rls.md) and
[Live Supabase and Migrations](../operations/live-supabase-and-migrations.md).

Rows stay editable in place, with no lock flag, even after billing (ADR-001 **X2**). The
`attendance_records` policies from `20260910120000` encode it: INSERT and UPDATE admit
`can_trainer_write_batch(batch_id)` **or** `can_manage_tenant(tenant_id)`, DELETE is
`can_manage_tenant` only — a trainer corrects by updating `present`/`excused`, not by deleting
evidence. The existing policies already cover `excused`; ADR-007 adds none. Each correction should
append an `activity_log` event (X2), but **no trigger writes one** — a new attendance write path
has to author its own event or the audit trail quietly stops.

## What a builder has to create

Order is forced by the data:

1. **A per-learner attendance read** in `modules/attendance/data/attendance.ts`, following the
   fetch → map → derive contract of rule 17. Extend the select with `excused`, and order by
   `attendance_date` at the database rather than in the component — an unordered result is a
   silent streak bug.
2. **`modules/attendance/domain/eligibility.ts`**, pure over injected rows (rule 14): the floor,
   the ordered unexcused streak that survives unmarked gaps, and an unavailable result when
   `total_sessions` is missing — mirroring `sessionProgress()` rather than inventing a second
   unavailable style. The as-of date goes in as a parameter, sourced from `todayInManila()`.
3. **Types.** `database.types.ts` carries neither new column and has no `attendance_records` table
   at all — it exists in code only as an inline embed shape under the batch query's row type —
   while `learners` does carry `is_active`. Rule 20 wants regeneration first, but the file is
   hand-maintained and carries columns ahead of their records (`batches.billing_deadline` is the
   live example), so until it is regenerated a hand-written wrapper must carry both columns
   optionally rather than trust the generated `Row`.
4. **The signal surface**, showing "not recorded" distinctly from "0 absences" (rule 23: text +
   icon, never colour alone; an unsourced metric renders "—" plus what is missing, never 0).
   `BatchCard`'s "Attendance not recorded yet" fallback is the precedent.
5. **Marking UI** on `/trainer/classes/[batchId]/attendance`. The table is unique on
   `(tenant_id, batch_id, learner_id, attendance_date)`, so a second write for one learner-date
   is an UPSERT or a merge, not an INSERT.

There is no test to inherit on the eligibility side: the existing pins are all progress —
`tests/unit/batches.test.ts` fixes distinct-date counting and the two null `completedSessions`
cases (an empty embed, and a null `total_sessions`), `tests/unit/dashboard-domain.test.ts` the
`null`/cap behaviour of `sessionProgress()` and the KPI average that excludes untracked batches.
Nothing touches `excused`, `max_absence_percent` or a dropout boundary. The standing convention
is that domain layers are tested with a fixed as-of date supplied as a fixture parameter, not a
read clock, so an eligibility suite supplies the date the same way; the ADR's own worked example
— 45 sessions, 9 allowed, the 10th dropping — belongs in a fixture beside a
2-consecutive-then-marked case, an unmarked-gap case, a shuffle-proof out-of-order row set, and a
scholar marked past the as-of date.

## Boundaries of this page

`attendance_records` schema and RLS:
[Data Model and RLS](../architecture/data-model-and-rls.md); trainer scope and role
authority: [Tenant Scoping and Role Authority](tenant-scoping-and-role-authority.md);
batch lifecycle and the `total_sessions` snapshot:
[Batches and Lifecycle](../modules/batches-and-lifecycle.md); module layering:
[Module Boundaries and Data Pattern](../architecture/module-boundaries-and-data-pattern.md).
Start here for orientation: [Quickstart](../quickstart.md).