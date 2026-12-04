---
type: workflow
title: "Workflow: Attendance and Dropout Eligibility (ADR-007)"
description: "The ADR-007 dropout rule as code must implement it: the two independent triggers (absences above the floored 20% of the snapshotted total_sessions, or 3 consecutive unexcused absences), the progress basis, the arrival path for the unbuilt attendance module, and the traps of the retired ≥5-absence rule."
tags: ["attendance", "dropout", "eligibility", "adr-007", "max-absence-percent", "excused", "unexcused-streak", "locked-domain-fact", "not-built"]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-04T11:21:48.235Z
sources:
  - id: openwiki-source-8f796c53c61a2ef746e1465c
    resource: repo://app/(dashboard)/trainer/classes/%5BbatchId%5D/attendance/page.tsx
  - id: openwiki-source-f8cfb11c14504e1f5bffb66c
    resource: repo://app/(dashboard)/trainer/page.tsx
  - id: openwiki-source-6c5e30490a0c4602d7931405
    resource: repo://docs/adr/ADR-001-billing-and-domain-model.md
  - id: openwiki-source-9c4f624af786337110d6df8a
    resource: repo://docs/adr/ADR-004-untracked-document-semantics.md
  - id: openwiki-source-a201158b72d575d540d15779
    resource: repo://docs/adr/ADR-007-attendance-based-dropout-rule.md
  - id: openwiki-source-bac9ca9767a57004b7fbd175
    resource: repo://lib/supabase/database.types.ts
  - id: openwiki-source-6787d888d949c1ba35fe2037
    resource: repo://modules/analytics/ui/AnalyticsView.tsx
  - id: openwiki-source-203c5b1d1075c30ddbcc761a
    resource: repo://modules/attendance/README.md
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
  - id: openwiki-source-59b33492a169d8eadf1c8ad1
    resource: repo://modules/billing/domain/readiness.ts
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
generated: { by: "openwiki/0.9.0", at: "2026-12-04T11:21:48.235Z" }
---

# Workflow: Attendance and Dropout Eligibility (ADR-007)

Attendance is the most load-bearing fact in this product and the least built. It is what
progress is supposed to mean and what decides whether a scholar stays enrolled, yet the only
attendance code in the repository is one embedded read inside the batch mapper. The dropout
rule is locked, stored in three columns, and **evaluated by nothing**:
`modules/attendance/` holds a `README.md` and no other file, so there is no
`domain/eligibility.ts` to extend, only a design to implement from scratch.

## The rule

<!-- openwiki: broken internal link [/docs/adr/ADR-007-attendance-based-dropout-rule.md] link "/docs/adr/ADR-007-attendance-based-dropout-rule.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
[ADR-007](/docs/adr/ADR-007-attendance-based-dropout-rule.md) **Elig-2** supersedes ADR-001's
`Elig` row and locks: a scholar is dropped from the program if **(a)** total absences exceed
**20% of the batch's `total_sessions`** — allowed absences `⌊total_sessions × percent ÷ 100⌋`,
the `(n+1)`th absence disqualifying — **or (b)** the scholar accumulates **3 consecutive
unexcused absences**, whichever trips first. It is a locked domain fact in `RULES.md`, in the
unnumbered list closed by "not rules about code, but constants that code must not contradict"
(rule 30 locks the ADR chain). The retired rule was a flat `absences ≥ 5` (stored
`max_absences = 4`) and a *payment* exclusion.

- **Nothing is a constant.** `total_sessions` is the denominator, is `nominal hours ÷ 8`
  snapshotted at batch creation (E2/D3), and is frozen so it never moves with the calendar.
  Because progress divides by that same snapshot, changing `total_sessions` moves both the
  progress bar and the dropout threshold — re-snapshotting or correcting it silently re-marks
  every scholar in the batch. A batch with a null `total_sessions` cannot be evaluated at all.
- **The comparison is strict.** `absences > allowed`, so exactly 20% is still eligible and the
  next absence drops — the same `actual > allowed` shape the old rule used, with `allowed`
  derived per batch instead of hardcoded. The floor matters at small sizes: on a 1–4 session
  batch `allowed` is **0**, so the first absence drops while trigger (b) is still unreachable.
- **Both triggers are independent.** The streak fires even far inside the percentage, so an
  implementation must return whichever trips and must not short-circuit on "under threshold".

Deductions do not move with it: ADR-001 **FF2** (`tranche% × total_TSF − absences × ₱160`)
still runs off the raw per-scholar absence count on the final tranche, independent of the
threshold (Elig-6), so a scholar can accrue a deduction for sessions attended before a dropout
<!-- openwiki: broken internal link [/openwiki/modules/billing.md] link "/openwiki/modules/billing.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
took effect. See [Billing](/openwiki/modules/billing.md).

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
canonical migration and is read for nothing else: `getBatchLearnersSnapshot` deliberately
returns every learner regardless of `is_active` and leaves the exclusion policy to the caller.

**Progress is not eligibility.** `sessionProgress()` consumes `completedSessions`/`totalSessions`
and `deriveDashboardMetrics` averages that pair, excluding untracked batches rather than scoring
them zero; `tests/unit/dashboard-domain.test.ts` fixes both the `null` and the cap. Eligibility
scores a *learner* and answers a yes/no. Because progress divides by the same snapshot, a
scholar can sit at 100% progress and still be dropped on absences.

## Threshold resolution

Two columns hold the number, and precedence is the program default with a per-tenant override:
`program_billing_rules.max_absence_percent numeric(5,2) not null default 20.00`, checked
`> 0 and <= 100`; `tenant_settings.max_absence_percent`, same CHECK, **nullable with no
default**, so null means "inherit the program rule" and an override cannot be born accidentally.
A consumer resolves `tenant ?? program`, treats a null in both as the program default, and never
hardcodes a second 20.

**Needs confirmation:** no code resolves either column today (no match for
`max_absence_percent` over `app/ modules/ shared/ lib/`), so the precedence is what the ADR, the
migration comments and the nullable override shape describe, not shipped behaviour.

## What exists today

<!-- openwiki: broken internal link [/modules/batches/data/batches.ts] link "/modules/batches/data/batches.ts" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
The one live attendance read sits in [`modules/batches/data/batches.ts`](/modules/batches/data/batches.ts),
whose batch query embeds `attendance_records(attendance_date, present)`. Its readonly
`completedSessions()` counts **distinct attended dates** — a `Set` over rows where `present` is
true — and returns `null` unless both halves exist: a snapshotted `total_sessions` and at least
one attendance row. The `null` matters mechanically, because PostgREST answers an empty embed
with `[]`, never `null`; without the guard, "attendance not recorded here" would read as a real
"0 sessions held". `totalSessions` comes off the snapshot with an `orZero`-style fallback.

`excused` and `notes` are **not** in that embed, and the embed is batch-level: nothing reads one
row per learner, so the rule's input does not exist yet.

The trainer surfaces are placeholders. `/trainer/classes/[batchId]/attendance` renders "Mark
attendance", echoes `batchId`, and states the contract for later (verify the trainer is assigned
before returning a roster or accepting writes); `/trainer` renders a `MetricsRow` from the batch
snapshot. Both rewire when the module lands — new attendance code goes in the module, not in
`app/` (rule 12), while `app/` may fetch from a module's `data/` and other modules may not
(rules 7–11).

```mermaid
flowchart LR
  DB[("attendance_records: present, excused, attendance_date")]
  DB -->|"embed: date + present only, batch-level"| CS["completedSessions(): distinct attended dates"]
  BATCH[("batches.total_sessions snapshot")] --> CS
  CS --> SP["sessionProgress() / KPI average"]
  STORED[("batches.progress_percent, hand-typed")] --> PP[progressPct] --> GATE["billingGate (80%)"]
  DB -.->|"per-learner absences, excused, ordered dates"| ELIG["attendance/domain/eligibility.ts - NOT BUILT"]
  BATCH -.->|"floor(total * pct / 100)"| ELIG
  RULES[("program_billing_rules.max_absence_percent / tenant override")] -.-> ELIG
  CLOCK["todayInManila() injected as as-of date"] -.-> ELIG
  ELIG -.->|"signal only (Elig-5)"| MAN["registrar flips learners.is_active"]
```

## Where the rule lands in storage

One additive migration,
<!-- openwiki: broken internal link [/supabase/migrations/20261024071359_adr007_attendance_dropout_rule.sql] link "/supabase/migrations/20261024071359_adr007_attendance_dropout_rule.sql" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
[`20261024071359_adr007_attendance_dropout_rule.sql`](/supabase/migrations/20261024071359_adr007_attendance_dropout_rule.sql),
adds the three columns and three column comments; every statement is `if not exists`, so a
re-run is a no-op. It is not a rename: `max_absences = 4` counted sessions, so a cast to `4.00`
would read as "4 percent" and allow one absence on a 45-session batch instead of nine. The old
column is dropped from both tables rather than kept beside the new one, because two thresholds
in two units silently disagree.

It shipped as a new file because Supabase keys applied migrations on the version string:
editing a recorded file changes the repository and never the database, leaving the repo claiming
`max_absence_percent` while the live column stayed `max_absences`. Migrations run in filename
order, so the additive file is correct either way — rule 20's standing additive requirement.

Two operational details are worth carrying. The migration was recorded live under a version
differing from its original filename, and `supabase/migrations/README.md` says to rename the
file to the recorded version rather than leave a filename no ledger row matches; that same
README records each ADR-007 column as present live, verified by name, with no `max_absences`
left on either table. Ledger and apply procedure:
<!-- openwiki: broken internal link [/openwiki/architecture/data-model-and-rls.md] link "/openwiki/architecture/data-model-and-rls.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
[Data Model and RLS](/openwiki/architecture/data-model-and-rls.md) and
<!-- openwiki: broken internal link [/openwiki/operations/live-supabase-and-migrations.md] link "/openwiki/operations/live-supabase-and-migrations.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
[Live Supabase and Migrations](/openwiki/operations/live-supabase-and-migrations.md).

Rows stay editable in place, with no lock flag, even after billing (ADR-001 **X2**). The
`attendance_records` policies from `20260910120000` encode it: INSERT and UPDATE admit
`can_trainer_write_batch(batch_id)` **or** `can_manage_tenant(tenant_id)`, DELETE is
`can_manage_tenant` only — a trainer corrects by updating `present`/`excused`, not by deleting
evidence. The existing policies already cover `excused`; ADR-007 adds no policies. Each
correction should append an `activity_log` event (X2), but **no trigger writes one** — a new
attendance write path has to author its own event or the audit trail quietly stops.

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
3. **Types.** `database.types.ts` carries neither new column and `attendance_records` is not
   typed at all — it exists in code only as an inline embed shape — while `learners` does carry
   `is_active`. Rule 20 wants regeneration first, but the file is hand-maintained and carries
   columns ahead of their records, so until it is regenerated a hand-written wrapper must treat
   both columns as possibly absent.
4. **The signal surface**, showing "not recorded" distinctly from "0 absences" (rule 23: text +
   icon, never colour alone; an unsourced metric renders "—" plus what is missing, never 0).
   `BatchCard`'s "Attendance not recorded yet" fallback is the precedent.
5. **Marking UI** on `/trainer/classes/[batchId]/attendance`. The table is unique on
   `(tenant_id, batch_id, learner_id, attendance_date)`, so a second write for one learner-date
   is an UPSERT or a merge, not an INSERT.

There is no test to inherit on the eligibility side: the existing pins are all progress —
`tests/unit/batches.test.ts` fixes distinct-date counting and the two null `completedSessions`
cases, `tests/unit/dashboard-domain.test.ts` the `null`/cap behaviour and the KPI average.
Nothing touches `excused`, `max_absence_percent` or a dropout boundary. The ADR's own worked
example — 45 sessions, 9 allowed, the 10th dropping — belongs in a fixture beside a
2-consecutive-then-marked case, an unmarked-gap case, a shuffle-proof out-of-order row set, and
a scholar marked past the as-of date.

## Boundaries of this page

`attendance_records` schema and RLS:
<!-- openwiki: broken internal link [/openwiki/architecture/data-model-and-rls.md] link "/openwiki/architecture/data-model-and-rls.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
[Data Model and RLS](/openwiki/architecture/data-model-and-rls.md); trainer scope and role
<!-- openwiki: broken internal link [/openwiki/workflows/tenant-scoping-and-role-authority.md] link "/openwiki/workflows/tenant-scoping-and-role-authority.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
authority: [Tenant Scoping and Role Authority](/openwiki/workflows/tenant-scoping-and-role-authority.md);
batch lifecycle and the `total_sessions` snapshot:
<!-- openwiki: broken internal link [/openwiki/modules/batches-and-lifecycle.md] link "/openwiki/modules/batches-and-lifecycle.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
[Batches and Lifecycle](/openwiki/modules/batches-and-lifecycle.md); module layering:
<!-- openwiki: broken internal link [/openwiki/architecture/module-boundaries-and-data-pattern.md] link "/openwiki/architecture/module-boundaries-and-data-pattern.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
[Module Boundaries and Data Pattern](/openwiki/architecture/module-boundaries-and-data-pattern.md).
<!-- openwiki: broken internal link [/openwiki/quickstart.md] link "/openwiki/quickstart.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
Start here for orientation: [Quickstart](/openwiki/quickstart.md).
