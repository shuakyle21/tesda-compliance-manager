---
type: workflow
title: "Workflow: Report Build, Terminal Rows and XLSX Export"
description: "How the report screen is fetched and mapped server-side, where the recorded batch billing deadline stops and packet due dates take over, how the T2MIS terminal rows and the EGACE/employment figures are shaped, how the XLSX writer packages them, and the honest-dash, date-year and copy-boundary gates a new export unit must honour."
tags: ["reports", "export", "t2mis", "xlsx", "roster", "missing-source", "date-formatting", "copy-boundary", "rule-14", "rule-19", "rule-23", "rule-27", "adr-008"]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T09:51:35.844Z
sources:
  - id: openwiki-source-e054b37cac907dbf9b531bbf
    resource: repo://app/(dashboard)/report/page.tsx
  - id: openwiki-source-79e2020a0930b43798845956
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx
  - id: openwiki-source-20d1ca31256bf756f33f5462
    resource: repo://app/(dashboard)/tenant-scope.ts
  - id: openwiki-source-cebb8a381f810b2ffea84318
    resource: repo://docs/adr/ADR-002-design-prototype-portrays-adr-001-target.md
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
  - id: openwiki-source-b465e228246df6e8641b81df
    resource: repo://modules/batches/domain/urgency.ts
  - id: openwiki-source-7f5d1c7aa713da5b52aba116
    resource: repo://modules/batches/ui/dashboard/BatchTimeline.tsx
  - id: openwiki-source-3b276b9b0a11fce35a33b32e
    resource: repo://modules/billing/ui/BillingStatementModal.tsx
  - id: openwiki-source-4bbff9da266e44025f34a633
    resource: repo://modules/import-export/domain/learnerImport.ts
  - id: openwiki-source-db11994fd3a6b99fac496ccf
    resource: repo://modules/import-export/domain/t2mis.ts
  - id: openwiki-source-c032e4e9fbbcfed20df0ba5e
    resource: repo://modules/reports/domain/egace.ts
  - id: openwiki-source-b5b5aeb3092bd9dc7d152cfb
    resource: repo://modules/reports/domain/employment.ts
  - id: openwiki-source-31c2b748e4e101720403cc64
    resource: repo://modules/reports/domain/xlsx.ts
  - id: openwiki-source-7a177804d85d11583b343f07
    resource: repo://modules/reports/ui/EgaceOutcomesTable.tsx
  - id: openwiki-source-03079d557e33e02db9dc42c0
    resource: repo://modules/reports/ui/EgaceSummaryStrip.tsx
  - id: openwiki-source-1b98d4470d88d5f67c6f9e45
    resource: repo://modules/reports/ui/exportXlsx.ts
  - id: openwiki-source-893b50f7666560c35fe983bc
    resource: repo://modules/reports/ui/ReportToolbar.tsx
  - id: openwiki-source-978845925045f9be68119339
    resource: repo://modules/reports/ui/ReportView.tsx
  - id: openwiki-source-6d398bd6713150c971d852b0
    resource: repo://modules/tenancy/data/tenancy.ts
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
  - id: openwiki-source-2f2a720146c933f535328706
    resource: repo://tests/unit/report-xlsx.test.ts
  - id: openwiki-source-f74f903bb060be835aa57c10
    resource: repo://tests/unit/reports-domain.test.ts
  - id: openwiki-source-9643403557bfc8e75aa7f9e4
    resource: repo://tests/unit/t2mis.test.ts
  - id: openwiki-source-b58f839a189d87a7e1f37d39
    resource: repo://vitest.config.mts
generated: { by: "openwiki/0.9.0", at: "2026-12-13T09:51:35.844Z" }
---

# Workflow: Report Build, Terminal Rows and XLSX Export

The report is the one screen whose output leaves the browser as a file. The pipeline is drawn twice
in the code and once end to end: two server loaders run in the route, the map step freezes every
value into strings, and an anchor click turns bytes into a download. This page follows that single
direction and marks, hop by hop, where a snapshot fails, what the person at the screen sees instead,
and which cell degrades to a dash rather than a fabricated zero.

The module and its writer live on
[Reports, EGACE and the T2MIS export](../modules/reports-and-t2mis-export.md), the 48-column layout
and the reverse import direction on [Import, export and the T2MIS layout](../modules/import-export.md),
and the roster contract on [Batches and lifecycle](../modules/batches-and-lifecycle.md); this page is
the composition and stops at their edges. Nothing here renders a design-system element of its own —
component and token rules live in `RULES.md` §4.

Three framings hold everything below together:

- **The export is assembled on the server, not in a client island.** The batch snapshot and the
  scholar roster are both read in the route; `ReportView` receives a finished `Batch[]` tree and a
  flattener pure enough to run twice. No client component calls Supabase.
- **A short sheet reads exactly like a correct one.** Paging, failing the snapshot on a broken
  qualification read, keeping `''` separable from "not recorded", and grading the zero-row toast all
  exist because truncation and blank filler fail silently, while an error fails loudly.
- **Nothing reachable from this flow writes.** The screen reads the recorded billing deadline into
  the `Batch` tree but displays none of it (see
  [the deadline](#the-recorded-deadline-drives-the-dashboard-the-packets-keep-their-own)), and the
  only side effect of the click is a file on disk.

## One direction: read → map → serialize → download

Nothing here writes, refetches or reconciles. Both loaders run before first paint; the click on the
export button re-derives rows from the props the server already handed down. The legacy unscoped
`/report` route survives only as a four-line forwarder to `/t/<school>/report`, so the assembly
below is always tenant-scoped.

```mermaid
sequenceDiagram
  autonumber
  participant U as Office user
  participant P as report page (server)
  participant DB as Supabase under RLS
  participant V as ReportView (client)
  participant X as exportXlsx
  participant W as buildXlsx
  participant B as Browser

  U->>P: GET /t/code/report
  P->>P: requireScope, then its own trusted-role gate
  P->>DB: getBatchesSnapshot scoped to the tenant
  DB-->>P: ok or sync-failed or unconfigured
  P->>DB: getTenantRosterSnapshot, learners paged by 1000
  DB-->>P: scholar rows, then one facts row per batch
  P->>P: selectBatchesForDisplay, then attachRoster
  P-->>V: batches, caller tenants, rosterFailed, asOf
  U->>V: Export to Excel (T2MIS)
  V->>X: rows already sorted, and tenantOf
  X->>X: buildT2misRows writes one line per scholar
  alt zero lines
    X-->>V: Export unavailable if rosterFailed, else Nothing to export
  else at least one line
    X->>W: T2MIS_HEADERS, rows, sheet name
    W-->>X: Blob of five OOXML parts, zip-store
    X->>B: object URL, click, revoke after 40s
    X-->>V: ready toast with row and batch counts
  end
```

The download half has no error channel back into the file: once `buildXlsx` returns, the only
remaining failure (a browser refusing the download) still produces the success toast.

```mermaid
flowchart TD
  A["GET /t/code/report"] --> B["requireScope - URL school vs memberships"]
  B -->|null| B1["segment layout renders not-a-member / no-school / unverifiable"]
  B --> C["profile re-read, then resolveTrustedRole"]
  C -->|trainer| C1["redirect /trainer"]
  C -->|office, viewer, untrusted null| D["deriveTenantAccess; getBatchesSnapshot via withTenantAccess"]
  D -->|read error| D1["sync-failed"]
  D --> F["getTenantRosterSnapshot - paged, asOf in Manila"]
  F -->|either query errors| F1["sync-failed"]
  D1 --> G["selectBatchesForDisplay, then attachRoster"]
  F1 --> G
  G --> H{"any batch?"}
  H -->|"no, no-tenant-access"| H1["SyncFailedCallout if failed, plus NoTenantAccessState"]
  H -->|"no, otherwise"| H2["SyncFailedCallout if failed, plus empty state"]
  H -->|yes| I["SyncFailedCallout if failed, then ReportView with a partial roster"]
  I --> J["Export to Excel (T2MIS)"]
  J --> K["buildT2misRows, one line per scholar"]
  K -->|zero lines, roster failed| K1["toast Export unavailable"]
  K -->|zero lines otherwise| K2["toast Nothing to export"]
  K -->|lines| L["buildXlsx zip-store over five OOXML parts"]
  L -->|throws| L1["toast Export failed"]
  L --> M["object URL, click, 40s revoke, ready toast"]
```

| Hop | Can fail | What the user gets |
| --- | --- | --- |
| `requireScope` | School not the caller's, memberships unreadable | The segment layout's own state; the page renders nothing |
| Trusted-role gate | Profile re-read non-`ok`, or no Clerk id | `dbRole` is `null`, `resolveTrustedRole(null)` never yields `trainer`, the gate is skipped and the page runs on |
| `getBatchesSnapshot` | Any query error; `unconfigured` | `sync-failed` → warning callout ("may be incomplete" + Retry) above an empty state; `unconfigured` → empty state and no callout |
| Membership fold | Caller in no school | `SyncFailedCallout` skipped, `NoTenantAccessState` replaces the ordinary empty state |
| `getTenantRosterSnapshot` | The learner page read, or the facts read | `sync-failed` → same callout over a still-rendered, roster-blank report; `attachRoster` leaves batches bare |
| `buildT2misRows` / `buildXlsx` | Zero rows, or a throw | A toast in three grades: unavailable, nothing to export, failed |

Ordering is load-bearing, not stylistic: the callout is built from `snapshot.status ===
'sync-failed' || rosterSnapshot.status === 'sync-failed'`, rendered *above* the empty branch, and
checked before it — the guard order rule 19 warns about, since a failure that also yields zero rows
would otherwise swallow its own banner.

**Where an empty or unconfigured snapshot must not become zero rows.** A non-`ok` batch snapshot
yields `[]` from `selectBatchesForDisplay`, so it can never become a header-only sheet: the route
returns an empty state before `ReportView` mounts and the export button does not exist. A non-`ok`
*roster*, however, still leaves an `ok` batch set standing, so `attachRoster` is handed `{}` and every
batch keeps its bare shape — that is the one path where a header-only workbook could exist, and
`exportXlsx` rescues it. A school with batches and genuinely no scholars is the third case, distinct
from both, and gets its own copy.

## Hop 1 — the scope and trainer gates come first

`requireScope()` (`app/(dashboard)/tenant-scope.ts`) is `cache()`d over the same profile read the
segment layout performs, so layout and page agree within one request, and it already redirects on
`profiles.role === 'trainer'`. The page then repeats the check through its own `getProfileSnapshot`
+ `resolveTrustedRole` pair — not as belt-and-braces, since only an `ok` `requireScope` ever reaches
the page, but as the second line that still holds once the profile has been re-read.

The resolver is called on `profiles.role` alone, never `resolveRouteRole`: the route resolver honours
a `?role=` preview override, so a real trainer asking for `?role=admin` would walk past the gate.
The redirect is why this workflow is office-facing — `learner_details` has no trainer read policy,
and the roster loader embeds it.

The gate costs nothing extra: `deriveTenantAccess` reuses the snapshot already held, and
`withTenantAccess` rewrites only an `ok` snapshot, so "you belong to no school" can never disguise a
real read failure. This is a route concern by design — rule 11 keeps `app/` to fetch-and-compose,
and rule 8 is the `import/no-restricted-paths` zone list in `eslint.config.mjs`, which names both
`reports` and `import-export` as modules whose `data/` only `app/` may reach.

## Hop 2 — the two loaders, and why the roster pages

`getTenantRosterSnapshot` is awaited after the batch snapshot. Inside it, `fetchRosterRows` loops
`range(from, from + ROSTER_PAGE - 1)` with `ROSTER_PAGE = 1000` and stops only on a short page. The
loop exists because the API caps a response at 1000 rows and silently drops the remainder; without
it a large school would export its first thousand scholars with no error anywhere. Ordering is
`last_name`, `first_name`, `id` — the surname alone ties, and an unordered tiebreak would reshuffle
the walk and drop or repeat rows between pages.

The second query in the same function pulls `training_calendar_code` and the composite
`tenant_qualifications → qualifications` embed, one row per batch, and `mapTenantRoster` hangs it on
the roster entry as `t2mis`. Kept out of the learner select so the six qualification columns are not
repeated per scholar, and used only there: `BatchT2misFacts` is written exclusively for the export.
`attachRoster` then folds scholars and facts onto the batch whose `id` equals its `batch_code`, and
leaves a batch with no entry untouched.

**Qualification cells depend on that join, and on nothing else.** `tenant_qualifications` is reached
through `batches.tenant_qualification_id`; a batch with no link blanks its six registration columns
in the layout (`batch.t2mis?.ctpr ?? ''` and friends) rather than borrowing any of them from
`batches` or `qualifications` directly. `tests/unit/t2mis.test.ts` carries a hand-built
`tenant_qualifications` fixture, so the test fills columns the live route leaves blank until the
batch is linked.

**Dates are computed in Asia/Manila.** `todayInManila()` formats through
`Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' })` and that string becomes the roster's
fixed `asOf`, feeding `ageOn` inside the mapper. A UTC date sits a day behind in the schools'
timezone until 08:00, which would print an age one year low on a birthday for the first eight hours
of the working day. `ageOn` counts whole years, returns `null` before the birth date, and the mapper
turns that into `age: 0`, which the layout reads back as a blank `Age` cell.

The `ScholarRow` annotation and the loaders share one rule: `''` means "not recorded". `orEmpty`
collapses a `null` column, an absent `learner_details` row and a column the database has not got
into the same empty string, and `learner_details` arrives as an object or an array and is folded to
one. That toleration is what let migration `20261111120000_add_t2mis_terminal_report_fields.sql` be
purely additive and needed no version detect: no `code === '42703'`-style carve-out survives in
`modules/` or `app/`.

## The recorded deadline drives the dashboard; the packets keep their own

`getBatchesSnapshot` maps `billing_deadline` into `Batch.billingDeadline` (and its derived
`daysToBilling`) for every batch, so the report's `rows` already carry the field. Nothing in
`modules/reports/` reads either one: no report `ui/` component prints a deadline, and
`T2MIS_COLUMNS` has no deadline header, so the workbook cannot print one either. The report is
therefore a *reader* of [ADR-008](../../docs/adr/ADR-008-recorded-batch-billing-deadline.md) without
being a *surface* for it.

**ADR-008 stops exactly there.** The ADR is now `Accepted`, and its opening amendment is narrow: it
amends ADR-003's P5 **for the batch-level deadline only**, and BD5 restates the other half — packet
`due_date` (per `(batch, billing_type, tranche)`) stays derived, never stored, and a packet's derived
due date is *authoritative for that packet*. The batch deadline is the coordinator's single "when is
this batch's billing due" commitment. If the two must ever reconcile, that is a future ADR, not a
decision already taken here. Nothing in the report flow computes, compares or exports either date.

| ADR-008 term | Where it lands | In this flow? |
| --- | --- | --- |
| BD1 — nullable `batches.billing_deadline`, entered by a person | migration `20261024110000`, hand-written into `lib/supabase/database.types.ts` | carried on `Batch.billingDeadline` |
| BD2 — null means "not recorded", never inferred from `end_date` | mapper reads `row.billing_deadline ?? null`; `null` is the type's own comment for "no deadline recorded" | blank cells are honest, but nothing labels them |
| BD3 — read-time urgency against the fetch time | `daysUntil` inside the mapper against `Date.now()`, `urgencyTier` in `domain/urgency.ts`, `attention.ts` / `alerts.ts` / `metrics.ts` consumers | not surfaced |
| BD4 — counts only while a billing obligation is open | `hasOpenBillingObligation` in `domain/urgency.ts` | not applied — the report lists completed cohorts on purpose |
| BD5 — packet `due_date` still derived per tranche | packet domain, untouched | no |

**The packet side of that boundary is worth stating precisely, because it is the half a report
reader is most likely to break.** A packet's due date is computed from its tranche, not read from
`batches`; the batch deadline is a separate recorded column. Making a report column out of either
therefore means saying which one it is, and never letting one stand in for the other. BD2 forbids the
`end_date` substitution that ADR-008 was written to stop — an unparseable deadline is treated
exactly like a missing one rather than falling back to `end_date`, and the mode stays `Infinity`.

**`daysUntil` reads the wall clock at map time, not the fetch stamp.** It returns `Infinity` for a
missing date and `Math.ceil((new Date(dateIso).getTime() - Date.now()) / 86_400_000)` otherwise, or
`Infinity` again when the subtraction is `NaN` (`tests/unit/batches.test.ts` pins the unparseable
case, since a `NaN` would corrupt sorting and every urgency comparison). So `daysToBilling` is
already a day stale if the page is left open past midnight — it is fixed at map time and never
re-derived. BD3 names the snapshot's fetch time as the intended reference, and `fetchedAt` is taken
in the same function immediately after mapping, but no assertion or fake clock ties the two together.

**When the report does print a countdown it must pick its own clock, and the data half is already
written.** The dashboard solves this by inverting the stored pair instead of trusting the wall clock:
[`BatchTimeline`](../../modules/batches/ui/dashboard/BatchTimeline.tsx) recovers "today" as
`billingDeadline − daysToBilling` and memoizes only *data*, never a `Date` instance, so a timeline
drawn days after the snapshot still marks the day the snapshot was mapped. A report column would want
the same anchor for its days figure and `urgencyTier` for its tone — `Infinity` and every other
non-finite value read as `muted`, and `hasRecordedBillingDeadline` (billing deadline non-null *and*
days finite) is the guard that refuses to count a deadline down. Neither helper needs a new clock:
both are pure and take the mapper's pair as it stands.

**BD4's obligation gate is a dashboard convenience, not a report rule.** The report's snapshot is
deliberately unfiltered by status, so a completed batch still shows a recorded deadline; filtering on
`hasOpenBillingObligation` in this flow would silently drop the historical cohorts the report exists
to cover.

Operationally the column is **live but the migration that defines it is not recorded**.
`batches.billing_deadline` is read by shipped screens, while
`20261024110000_add_dashboard_operational_fields.sql` remains drift: its own header still reads "NOT
APPLIED", the [migration ledger](../../supabase/migrations/README.md) marks the version ❌ and only
"partly checked", so its column comment and the partial index `batches_tenant_billing_deadline_idx`
were never verified and a `db push` would try to re-run the guarded file. The ADR's own *Applying*
section says to check the remaining objects and insert the version by hand rather than push.
`database.types.ts` carries the column by hand, and the entry sits inside the hand-maintained
`batches` block, which still needs a deliberate read (and a regenerate, per rule 20) before anyone
leans on the type. Nobody can enter a deadline either: the only `update` against `batches` anywhere
in the codebase is `setBatchRqmCode`'s `{ rqm_code: args.next }`, so the column arrives with the row
and never changes afterwards. It is a mapper with a type, a test, and no author. The mapper's
`?? null` is also the pre-migration pin, not dead code: `select('*')` yields `undefined` on a
database without the column, which must still read `null` / `Infinity`.

## Hop 3 — EGACE and employment rollups before the sheet

Both tabs are derived inside `ReportView` from the joined tree, by pure helpers (rule 14):
`domain/egace.ts` and `domain/employment.ts`. The view sorts by `tenantId` then batch `id` first, so
the figures and the exported line order are stable between reloads.

- `computeEgaceTotals` sums every stage; `egaceVal` falls back to the batch's scholar count for
  `enrolled` and to `0` for the rest.
- Rates are fed `outcomeEnrolledBase(rows)` — enrolled over only the batches that record outcomes —
  so untracked batches cannot dilute a rate they inflate in the totals. A zero base returns `0`
  rather than `NaN%`.
- Employment keeps only cohorts with a follow-up record, then selects certified scholars
  (`assessmentResult === 'Competent'`) and rolls up `certified / employed / awaiting / unemployed`,
  `employed` being wage **and** self-employed. The buckets deliberately do not sum to `certified`: a
  status with no source counts as certified and lands in no bucket rather than overstating
  unemployment, and `empTone` gives it `neutral`.

`tests/unit/reports-domain.test.ts` pins the rollups, both zero-denominator guards, and the
non-summing buckets.

## Hop 4 — the missing-source rule, and where the screen and the sheet part

Rule 23 carries two clauses a reader will meet in this file's neighbourhood — each a gate on any new
cell: *dates always print the year*, and **a metric with no source renders `—` plus what is missing,
never `0`**. The second is the harder one, and it is where the screen and the sheet diverge farthest.

On screen the rule is applied three ways, none of which the sheet inherits:

- `EgaceSummaryStrip` prints `—` with "Not recorded yet" for every non-enrolled tile whenever no
  batch has an `egace` block; the footnote then names the source gap outright ("aren't recorded in
  TVI-CAMS yet").
- `EgaceOutcomesTable` dashes a per-row cell whose own batch has no block, and dashes the TOTAL row
  when no batch does; a batch that has an `egace` block with a stage missing still reads as a bare
  `0`, and the footnote says so.
- `EmploymentReportTable` dashes a blank status, occupation, employer and salary cell and gives the
  unknown status the neutral tone.

In the workbook there is no EGACE or employment-status column at all. Every one of the 48 cells is a
string column fed by the mapper, so a blank prints as blank and no cell can print `0` on a guessed
metric's behalf — with two exceptions, both of which degrade to `''` rather than `0`: `Age` reads
`scholar.age > 0 ? String(scholar.age) : ''`, and `dob`/`dateStarted`/`dateFinished`/`dateAssessed`/
`dateEmployed` pass an unusable value through `isoToT2misDate` unchanged so it stays visible.

That makes the sheet compliant by construction and a *new* export unit precarious: any future sheet
over `EgaceCounts` or the employment rollup would take `egaceVal`'s zeros without a marker, which is
why `tests/unit/reports-domain.test.ts` states the limit at the value level — a caller cannot tell
"0 employed" from "employment not tracked". The same test file pins the `ageOn` boundary the `Age`
guard rides on.

The screen's own dashing is also only as honest as its inputs, and the employment inputs are the
weakest: `employmentFollowUp` is read by `selectEmploymentCohorts` and written by nothing in
`modules/` or `app/`, so the Employment tab renders empty on live data. Worse, the three employment
*column* groups in the sheet — `Employment Status Before the Training`, `Date Of Employment`,
`Occupation`, `Name of Employer`, `Address`, `Classification`, `Salary` — do come from
`learner_details` and do map, while the outcome this screen is built around does not:
`mapLearnerRow` sets `employmentStatus: ''` behind a TODO, since `learner_details` has only the
before-training `employment_status_before`, and the loader's own header comment says the
post-training outcome "still has no source". A live sheet therefore carries pre-training employment
data in full and no post-training status, with nothing in the artifact marking which is which.

Tone never carries the signal alone: the sheet has no fills at all, so status is the words
themselves, and `ULI` stays the row's reconcilable key (the locked permanent learner key, and the
header the import parser requires) for the day someone reads the file back in.

## Hop 5 — building the rows

The toolbar's export button calls `exportXlsx(rows, tenantOf, setToast, rosterFailed)`; `rows` are
the sorted prop-derived batches and `tenantOf` is the same resolver the table rendered with, so the
sheet cannot disagree with the screen about which batches or which school label are in play.

The workbook is split across two modules, and the split direction is forced: the layout (48 ordered
`{ header, value }` columns plus `buildT2misRows`) is
[`modules/import-export/domain/t2mis.ts`](../../modules/import-export/domain/t2mis.ts), the contract
the CSV import parses back, while the writer is
[`modules/reports/domain/xlsx.ts`](../../modules/reports/domain/xlsx.ts). They meet in
[`modules/reports/ui/exportXlsx.ts`](../../modules/reports/ui/exportXlsx.ts), which sits in `ui/`
precisely because it does Blob, object-URL and `document` I/O (rule 14 keeps `domain/` pure) while
both halves it joins stay importable without a DOM. `reports` consumes `import-export/domain/`; the
reverse does not happen. The writer was moved out of the view into `domain/` under the same
reasoning inverted — testable as pure logic and importable as the module's surface.

`buildT2misRows` reads nothing it was not handed. The provider block resolves through `tenantOf`;
`ReportView` passes `?? { code: '—', name: '—', region: '' }` for a tenant the catalog lacks. The
route seeds the view only with `resolved.profile.tenants` — the schools the *caller* belongs to —
and the `tenants` prop defaults to `[]`, so a batch from a school the caller is not a member of
exports its whole provider block, `Congressional District` included, blank. In the same quiet
family, `congressional_district` is fetched by `getProfileSnapshot`'s `select('*')` and mapped, but no
tenant surface renders or sets it, so its column has a mapper and no author. Both are blanks from
the data, not from the query, and both need a reader-side expectation before anyone fills them.

**No gradient of `''` is distinguishable inside the sheet.** A batch from an unresolvable school, a
batch with no qualification link, a learner with no `learner_details` row and a field nobody ever
entered all land in the same empty `<t>` element. The one project-wide mitigation is the decision to
fail the whole roster snapshot on the facts query rather than blank six cells — see
[the failure this flow is most exposed to](#the-failure-this-flow-is-most-exposed-to) — and even
that does not reach the learner columns.

## The year-carrying date format

The sheet writes `MM/DD/YYYY` through `isoToT2misDate`, whose regex `/^(\d{4})-(\d{2})-(\d{2})/`
captures the year first and re-orders it last; a non-ISO value passes through. The year is
structural, not a formatting preference: `04/21` would read as an upcoming date in a sheet
downloaded years later, and the workbook carries no other temporal anchor at all.

Nothing else in the flow dates the file. `asOf` reaches `ReportToolbar` and the EGACE sub-heading
only, and the workbook has no "as of" cell and no date in its filename; the only posture on when the
snapshot was taken lives in the ready toast, which counts scholars and batches and then disappears.

| Clock | Where it lives | Reaches the file? |
| --- | --- | --- |
| `fetchedAt`, formatted by `formatDateTime`, passed as `asOf` | toolbar meta and table sub-heading | no |
| `todayInManila()` | baked into each `age` at map time | only as the printed `Age` |

Consequence a reader has to hold: a workbook downloaded on a later day than the screen reprints
birthdays that have since slipped, and no cell says when it was built. Any staleness rule added here
has to put the as-of value *into* the workbook rather than depend on the tab it came from. Note that
`shared/dates.ts` is the UI's formatter, not the sheet's — its `toLocaleDateString('en-US', { month:
'short', day: 'numeric', year: 'numeric' })` produces `Dec 15, 2025`, and the export never calls it.

## Hop 6 — packaging, download, and the copy boundary

`buildXlsx(T2MIS_HEADERS, data, 'EGACE-Employment')` emits a zip-**store** archive — no compression,
so the XML parts survive as plain text — over five minimal OOXML parts. `zipStore` hand-writes each
local header and central-directory record around `crc32`; `xmlEsc` escapes `& < > "` in every inline
cell and in the sheet name; `colRef` derives letters past `Z`; the sheet name is escaped then
truncated to Excel's 28 characters. `exportXlsx` builds the object URL, appends an `<a download>`
called `TESDA-T2MIS-EGACE-Employment-Report.xlsx`, clicks and removes it, and revokes the URL after
**40 seconds** — revoking at once cancels the download in some browsers.

`tests/unit/report-xlsx.test.ts` pins the writer rather than trusting it: the check vector
`crc32('123456789') === 0xCBF43926` and `0` for empty, the `PK\x03\x04` local header and closing
`PK\x05\x06` EOCD, all five part paths, header on row 1 and data from row 2, entity escaping, `AA1`
at column 27, and the truncated sheet name. The declared MIME type is the `…spreadsheetml.sheet` form
in the same file.

**The stated gap: the bytes are never opened by a real consumer.** The suite is pure string and byte
inspection in a Node environment, so nothing here proves Excel (or LibreOffice, or Google Sheets)
accepts the archive — a malformed relationship, a missing content type or a bad CRC would fail
`report-xlsx.test.ts` only if the expectation happened to name it. Equally, `exportXlsx` itself has
no unit test at all: it needs `document`, `URL` and `setTimeout`, and the runner is `node`, so the
toast grades, the file name, the 40-second revoke and the catch are covered by reading, not by
running. There is no end-to-end download test either. Treat "the workbook opens" as verified by hand,
not by CI.

**The copy boundary.** Rule 27, locked by `docs/adr/ADR-001-billing-and-domain-model.md` and stated
as the running decision in `docs/adr/ADR-002-design-prototype-portrays-adr-001-target.md` — which
names "T2MIS-compatible layout", never "Export to TESDA" — forbids any copy implying approval or
submission: TESDA SIS/T2MIS/BSRS stay authoritative and every artifact is an internal working copy.
Its authority is above this page: rule 23 governs the numbers, rule 14 keeps the derivation
testable, and rule 27 governs the words. Nothing reachable in the flow says so.

| Surface | Text | Where it lives |
| --- | --- | --- |
| Tab labels | "EGACE Outcomes" / "Employment Report" | `ReportToolbar.tsx` |
| Button label | `Export to Excel (T2MIS)` — a layout claim, not "Export to TESDA" | `ReportToolbar.tsx`, not `exportXlsx` |
| Filename, sheet name, toast | `TESDA-T2MIS-…-Report.xlsx`, sheet `EGACE-Employment`, "Excel export ready" | `exportXlsx.ts` |
| Header comment | "This is an internal working copy. Producing the file is not a submission." | `t2mis.ts` — in code, never on screen |

Every string a reader actually meets is TESDA-prefixed, so someone opening the sheet has no cue that
it was not filed. The sibling `BillingStatementModal` does carry the cue ("Internal working copy ·
TESDA SIS and BSRS remain authoritative"), which makes the mismatch concrete. The cheapest fix is
the same line in the toolbar meta or the toast; it needs no change to the writer. "T2MIS-compatible
layout" is the honest claim — a matching header says nothing about the file's standing, and marking
a batch `submitted` elsewhere in the app does not make the download a submission.

## The failure this flow is most exposed to

A broken read and a genuinely unrecorded field are the same `''` between `<is><t>` tags. That is why
the facts query's error fails the whole roster snapshot (`if (facts.error) return { status:
'sync-failed' … }`) instead of blanking six cells: the reader would otherwise get a full sheet whose
CTPR, sector and delivery mode are quietly missing and could not tell a school with no registered
qualification from a broken join. The comment above the query states the rule — *any error fails the
snapshot*.

Where it stops short is the case that matters most: after an `ok` batch snapshot, a failed roster
still yields a populated, non-zero-row sheet of blank learner columns and a success toast with a
count. `rosterFailed` is graded only when there are *no* rows to write. `selectBatchesForDisplay`
returning `[]` for a non-`ok` batch snapshot (rule 19, no substitution) caps the damage there; a
partial roster below it does not. Swallowing the error into blanks hides "the read broke", and
failing on a merely unrecorded detail makes the whole report vanish — the current position splits
the difference in the wrong place.

## Changing this flow

- Move the layout only in `import-export/domain/t2mis.ts` and only against the header test; move
  writer behaviour only against `report-xlsx.test.ts`. Neither pins Excel's own acceptance — check a
  built file by hand whenever the writer changes.
- Keep the trainer redirect on `resolveTrustedRole` and keep it before both loaders; keep
  `requireScope`'s own redirect, since the page-level check can be skipped on a non-`ok` profile.
- Keep the roster paged and its ordering total; a single `select` re-introduces silent truncation.
- Keep a roster or facts error `sync-failed`, and add the dash-plus-reason marker (rule 23, and the
  year on every date) before adding any EGACE, employment-outcome or billing-deadline column to the
  sheet.
- If a deadline column is ever added, say which deadline it is: a recorded batch deadline anchored as
  `billingDeadline − daysToBilling` (the way `BatchTimeline` does) and blanked on a non-finite value,
  never re-derived from `end_date`, never a stand-in for a packet's derived `due_date`, and never the
  wall clock read a second time in the component.
- Keep the guard order: combined `syncFailed`, callout above the empty branch and checked first.
- Keep the copy conservative — rule 23 for dates and dashes, rule 27 for standing, "T2MIS-compatible"
  over "Export to TESDA".
