---
type: "Reference"
title: "Reports Module — EGACE/Employment and the T2MIS Export"
description: "The reports module (FR-15): its domain-free shape, the trainer gate on its one route, the EGACE and employment rollups with their dash-versus-zero rules, the record selection behind the T2MIS sheet, and the dependency-free XLSX writer with what its tests pin."
tags: ["reports", "fr-15", "egace", "employment-follow-up", "t2mis", "xlsx-export", "rule-14", "rule-23", "rule-27", "module-boundaries"]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-11T11:52:07.506Z
sources:
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-79e2020a0930b43798845956
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx
  - id: openwiki-source-20d1ca31256bf756f33f5462
    resource: repo://app/(dashboard)/tenant-scope.ts
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-3da0446fc6c5da744a43e0a3
    resource: repo://modules/auth/data/role.ts
  - id: openwiki-source-fa1460427741e716baf8631a
    resource: repo://modules/batches/data/batches.ts
  - id: openwiki-source-ad910b8b276ad30bfcde3f16
    resource: repo://modules/batches/data/learners.ts
  - id: openwiki-source-2324d67488d8ea101a8f9976
    resource: repo://modules/batches/ui/dashboard/EgaceOutcomes.tsx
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
  - id: openwiki-source-b65321b43647f8e93e80e002
    resource: repo://modules/reports/README.md
  - id: openwiki-source-7a177804d85d11583b343f07
    resource: repo://modules/reports/ui/EgaceOutcomesTable.tsx
  - id: openwiki-source-03079d557e33e02db9dc42c0
    resource: repo://modules/reports/ui/EgaceSummaryStrip.tsx
  - id: openwiki-source-ce0e2b2279de233be11f1468
    resource: repo://modules/reports/ui/EmploymentCohortList.tsx
  - id: openwiki-source-29c54b3fdfcf88464464229f
    resource: repo://modules/reports/ui/EmploymentReportTable.tsx
  - id: openwiki-source-1b98d4470d88d5f67c6f9e45
    resource: repo://modules/reports/ui/exportXlsx.ts
  - id: openwiki-source-978845925045f9be68119339
    resource: repo://modules/reports/ui/ReportView.tsx
  - id: openwiki-source-6d398bd6713150c971d852b0
    resource: repo://modules/tenancy/data/tenancy.ts
  - id: openwiki-source-4a6c5a1d0a57f700524b0a69
    resource: repo://modules/tenancy/domain/access.ts
  - id: openwiki-source-6a8e8eb585b473f51007f9ea
    resource: repo://modules/tenancy/domain/schoolDraft.ts
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-2e8379a4bf1745c859be64a8
    resource: repo://shared/dates.ts
  - id: openwiki-source-d9a6154810528b0710445f92
    resource: repo://shared/types.ts
  - id: openwiki-source-eb30361b2d93d2c44af8dc85
    resource: repo://shared/vocab.ts
  - id: openwiki-source-10f9f8c998debff047489862
    resource: repo://supabase/migrations/20261111120000_add_t2mis_terminal_report_fields.sql
  - id: openwiki-source-2f2a720146c933f535328706
    resource: repo://tests/unit/report-xlsx.test.ts
  - id: openwiki-source-f74f903bb060be835aa57c10
    resource: repo://tests/unit/reports-domain.test.ts
  - id: openwiki-source-9643403557bfc8e75aa7f9e4
    resource: repo://tests/unit/t2mis.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-11T11:52:07.506Z" }
---

# Reports Module — EGACE/Employment and the T2MIS Export

`modules/reports` is FR-15, and it owns the only artifact in this app that leaves the system as a
file. It has no `data/` layer: the route under `app/` does all the fetching, and the module is
`domain/` (pure rollups plus the writer) and `ui/` (the screen, its section components, and the DOM
adapter). It is the module that renders the EGACE funnel, the post-training employment follow-up, and
the T2MIS-shaped workbook that is assembled from the same batch tree.

Two framings govern the page:

- **Producing the file is not a submission.** TESDA SIS/T2MIS/BSRS stay authoritative, so no copy
  may say a report was *filed* or *sent* (rule 27) — [ADR-002](../../docs/adr/ADR-002-design-prototype-portrays-adr-001-target.md)
  fixes that discipline for exports ("T2MIS-compatible layout", never "Export to TESDA"), and
  ADR-003 **P3** is the same framing for a billing mark. The layout contract lives in
  [`import-export/domain/t2mis.ts`](import-export.md), whose header says "This is an internal working
  copy. Producing the file is not a submission." — and the employment footnote says schools "must
  file" with TESDA, not that this app does. A `submitted` packet mark elsewhere
  ([billing](billing.md)) does not make the workbook one.
- **The workbook is split across two modules on purpose.** The 48-column layout (`T2MIS_COLUMNS`,
  `T2MIS_HEADERS`, `buildT2misRows`, `isoToT2misDate`) lives in
  [`import-export/domain/t2mis.ts`](import-export.md) — the same header contract the import side
  parses — while the writer is `domain/xlsx.ts` and the download is `ui/exportXlsx.ts` here. Reaching
  a sibling module's `domain/` is the direction rule 8 permits.

The request-to-file composition — both server fetches, the row build, the failure grades along the
way — belongs to [the reporting and export workflow](../workflows/reporting-and-export.md). This
page is the module itself: its shape and the decisions behind it, the route that fronts it, its two
rollup domains, the record selection the sheet depends on, and the writer with its tests.

## No `data/` plus a route-side ridership decision

The module holds only `domain/` (`xlsx.ts`, `egace.ts`, `employment.ts`) and eight `ui/` files. There
is no report-scoped snapshot type and nothing here that follows the fetch → map → derive contract of
rule 17. Rate "no report data layer" as a decision, not drift: every number derives from the shared
batch snapshot plus the roster `modules/batches/data` fetches and maps, and `modules/reports/README.md`
lists `data/` under **Planned** — "if report-specific aggregation needs its own fetch layer".

**And the rider is deliberate.** `modules/batches/ui/dashboard/EgaceOutcomes.tsx` — the dashboard's
EGACE panel — renders the same five stages, but it hides itself entirely unless some batch carries an
`egace` block and it reads its own `DashboardMetrics`-era batch list, so it cannot carry a portfolio
funnel over completed and historical cohorts. Reports is the surface that spans them. That is why
the one data path is `app/(dashboard)/t/[tenantCode]/(sections)/report/page.tsx`: reports "rides"
batches' data contract with a route of its own rather than duplicating a fetch layer or narrowing the
shared snapshot.

Three structural reasons the fetch stays in the route. `getBatchesSnapshot` is `cache()`-wrapped
precisely so a layout and its page share one query per request, and the report route is nested under
that layout, so it already issues no duplicate batch read; a report-scoped `data/` would have to
re-fetch and would either miss the `cache()` or duplicate it. The roster is not report-scoped at all —
see below. And `eslint.config.mjs` lists `reports` in the `domains` array that builds the
`import/no-restricted-paths` zones, so `modules/reports/data/**` would be private to every other
module *and* is not reachable from the module's own `domain/`/`ui/` as a public surface: the resulting
zone is `target: './modules/!(${d})/**'` also matches `modules/reports/data/**` for the entry
`d = reports`. Only `app/` may import a module's `data/`. The zone mechanics are on
[module boundaries and the data pattern](../architecture/module-boundaries-and-data-pattern.md).

### Where a new export goes

`ui/exportXlsx.ts` is the first real-tooling export in the repo and the unit the import side can
reuse. It got that way by extraction, in this order: the writer was moved verbatim out of `ReportView`
into `domain/xlsx.ts` first — the file's own header names rule 35 (module `domain/` must be
unit-tested) and rule 8 (a module's public surface is `domain/` + `ui/`); the only writer function is
`buildXlsx`, and `xmlEsc`/`colRef`/`zipStore`/`crc32` stay in `domain/` beside it. Repeating that
order — extract the pure part to `domain/`, keep DOM work in one `ui/` function — is the template. A
second export *function* in `ui/` is right; a second writer is not.

A new format also belongs in *this* module: its `domain/` is already where the pure transforms live,
and the alternative — hanging a writer off `billing` or `analytics` — would duplicate either the
roster access or the stringification rules the writer encodes.

## The report route and its trainer gate

`app/(dashboard)/t/[tenantCode]/(sections)/report/page.tsx` is the only caller (the unscoped
`app/(dashboard)/report/page.tsx` is a `legacyRoute('report')` forwarder). Its order is the contract:

```mermaid
flowchart TD
  A[requireScope] -->|null| Z[render nothing]
  A -->|trainer in requireScope| T0[redirect /trainer]
  A -->|scope| B[getAuthUserId + getProfileSnapshot]
  B --> C[deriveTenantAccess from the same snapshot]
  C --> D[resolveTrustedRole on profiles.role]
  D -->|trainer| T[redirect /trainer]
  D -->|office or null| E[withTenantAccess getBatchesSnapshot scope.tenantId]
  E --> F[getTenantRosterSnapshot scope.tenantId]
  F --> G[selectBatchesForDisplay + attachRoster]
  G --> H{batches empty?}
  H -->|yes| I[syncFailed callout, then NoTenantAccessState or EmptyState]
  H -->|no| J[syncFailed callout, then ReportView with asOf, tenants, rosterFailed]
```

1. **`requireScope()`** (`app/(dashboard)/tenant-scope.ts`) resolves the URL's school against the
   caller's memberships and returns the cached profile, **and it has its own trainer redirect** on
   `resolved.profile.role` before returning. The route nevertheless re-checks the role by hand,
   because it resolves the profile snapshot itself to derive membership access — and a gate that
   lives only in a shared helper is one refactor from disappearing with it. Null from
   `requireScope` means the segment layout (`app/(dashboard)/t/[tenantCode]/layout.tsx`) already
   renders the not-a-member / no-school / unverifiable state.
2. **Trainer redirect, before any fetch,** on `resolveTrustedRole(profiles.role)` — never
   `resolveRouteRole`, which honours a `?role=` preview override a real trainer could request as
   `?role=admin`. The route comment records there was no redirect while the screen rendered mock
   data; now that it reads live scholar-level outcomes it must be server-denied, not merely absent
   from the sidebar. When the profile snapshot is not `ok`, `dbRole` is `null` and no redirect
   happens — the one branch of this gate worth knowing. `resolveTrustedRole`'s own doc comment names
   this route's usage as the redirect-decisions case.
3. **The membership verdict is reused.** `deriveTenantAccess` reads the profile snapshot already in
   hand and folds into `withTenantAccess`, which rewrites only an `ok` batch snapshot, so "you belong
   to no school" can never mask a real fetch failure.
4. **A separate roster fetch,** awaited after the batch snapshot and hung on the batches with
   `attachRoster`. `syncFailed` combines both statuses and renders an `InfoCallout` above *both* the
   empty branch and the populated report (rule 19's ordering warning). `rosterFailed` also reaches
   `ReportView`, because a near-empty roster produces a near-empty workbook.

`asOf` is `formatDateTime(snapshot.fetchedAt)` and only when the snapshot is `ok`, so the toolbar
carries an exact year-bearing stamp (rules 23, 24) and loses it rather than inventing one on a failed
read.

**The gap worth knowing:** `unconfigured` produces no `syncFailed`, so a report rendered with no
Supabase environment looks empty and normal with no callout — the one state this screen does not
announce.

**The gate is also load-bearing for the payload, not only the copy rule.** `learner_details` has no
trainer read policy, so a trainer who reached the page would get a populated report whose every
detail cell is blank. That is the second reason for the redirect, and why rule 5's trainer DTO trim
and this screen agree.

## The roster carries what no other screen should load

The roster is fetched here and nowhere else because it carries **contact, address and employment**
data that lives in `learner_details`, a one-to-one table that exists precisely because RLS filters
rows and not columns (`20261111120000`, whose own comment cites rules 1 and 5). Its read policy is
`admin`, `coordinator` and `viewer` with the comment "Trainers are deliberately absent", so RLS
returns no `learner_details` row to a trainer and `mapLearnerRow` blanks every detail cell through
`orEmpty`.

The same file supplies the qualification-registration facts (`sector`, `cluster`,
`registration_status`, `copr_number`, `delivery_mode`, `training_calendar_code`) the provider block
cannot supply, which is why `attachRoster` hangs both `scholars_list` and `t2mis` on a batch. Its
fetch pages in 1000-row windows because the API caps a response at that size and drops the rest
*without an error* — an unpaged read would silently shorten a large school's export. Any error in
either query fails the whole snapshot rather than blanking cells, and **post-training
`employmentStatus` is still a hardcoded `''`** (`TODO(contract)`): the one cell family the employment
section is about has no column.

The blocking constraint on a `data/` layer is structural, not a TODO. Because `learners` *is* readable
by a trainer, and RLS filters rows rather than columns, a report-scoped layer would have to repeat the
whole `learners` + `learner_details` + facts join before it could hand `attachRoster` a roster. What
the module reads of the personal, training and pre-training employment blocks is
[the data model](../architecture/data-model-and-rls.md)'s subject, as are the terminal columns'
contract: everything is additive and nullable so a blank means "not recorded", coded values are plain
text with no CHECK (only `sex` is constrained) because TESDA's value lists are unconfirmed, and the
file is **not re-runnable**.

## EGACE as rates over an enrolled base

`domain/egace.ts` is pure (rule 14 — business rules, no I/O) and has no `EgaceCounts` source
anywhere: no `data/` mapper sets `Batch.egace`, so on live data every batch reads as untracked. The
helpers are written for the day a mapper does.

- **Enrolled is the denominator, and it degrades safely.** `egaceVal(b, 'enrolled')` falls back to the
  batch's scholar count, a number that exists even when outcomes do not; every other stage returns `0`
  when the batch has no `egace` block.
- **Rates use a different base than the totals.** `computeEgaceTotals` sums enrolled over *every*
  batch, but `egaceRate` is fed `outcomeEnrolledBase(rows)` — enrolled over only the batches that
  record outcomes — so batches with no outcome data cannot dilute a rate. `ReportView` builds it as
  `egaceRate({ ...totals, enrolled: outcomeEnrolledBase(rows) }, v)`.
- **Zero denominators give `0`, not `NaN%`.**

**A `—` is not a zero.** Rule 23 says a metric with no source renders an em dash plus what is
missing, never `0`. Three levels decide it, and each keys off something different:

- **Per row** (`EgaceOutcomesTable`) the dash keys off the batch: any stage but `enrolled` renders `—`
  plus `sr-only` "Not recorded yet" while that batch has no `egace` block. A recorded real `0` still
  prints `0`, greyed — the distinction comes from the block, not the value.
- **The TOTAL row** and the summary tiles (`EgaceSummaryStrip`) are gated by a *portfolio-wide*
  `hasOutcomes` (`hasEgaceOutcomes`, built once in `ReportView` and passed to both), so a mixed
  portfolio prints a real summed total beside per-row dashes; only with no recorded batch anywhere do
  totals and tiles go to dashes.
- **The footnote is conditional rather than replaced.** When `hasOutcomes` it states the three
  conversion rates and appends "Batches without recorded outcomes show a dash and are left out of the
  rates" off `rows.some(b => !b.egace)`, printing the reason for the dash and the narrowed
  denominator on the same screen. Only when nothing is recorded does it say the stages "aren't
  recorded in TVI-CAMS yet."

`tests/unit/reports-domain.test.ts` pins the limit of the value-level approach: `egaceVal` alone
returns `0` for both "0 employed" and "employment not tracked". Adding a live `egace` mapper means
deciding which stages are *blank* versus genuinely zero — do not just point the mapper at a column.

The table is also where the only dates on this screen are printed, start and end through
`formatDate(...) ?? '—'`, which always carry the year (rule 23).

## Employment follow-up

`domain/employment.ts` selects the same three ways:

- **Cohorts** are batches with an `employmentFollowUp` record. Like `egace`, nothing live sets it, so
  the section falls back to the table's empty line rather than failing (the cohort strip renders
  `null` when empty). `followUpDue` is metadata and does not gate selection; the strip prints
  `f.employed`/`f.certified` and `f.due || '—'`.
- **Scholars** are those with `assessmentResult === 'Competent'` — certified, the population the
  ~6-month follow-up obligation applies to. A `Not Yet Competent` or blank result is excluded.
- **Totals** roll up `certified`, `employed` (wage *and* self-employed), `awaiting` and `unemployed`.
  The buckets deliberately **do not sum to `certified`**: `EMPLOYMENT_STATUSES.na` is `''`, so an
  uncaptured status counts as certified but lands in no outcome bucket rather than counting as
  unemployed, which would overstate a negative outcome in a TESDA report. `empTone` returns
  `neutral` for it — an absent status is not evidence of unemployment.

Live data is entirely in that bucket, because the mapped `ScholarRow.employmentStatus` is the
hardcoded `''`. So today every certified scholar appears as certified-but-unclassified:
`employmentRate` is `0`, the table prints `—` for the empty status badge (`r.s.employmentStatus ||
'—'`) and dashes occupation/employer for anyone not wage- or self-employed, with salary dashed on a
falsy value. Only the employed branch prints the occupation/employer pair, so an uncaptured row cannot
show a stale occupation.

The live employment cells are therefore all the *pre-training* and *date* side:
`employment_status_before`, `date_employed`, `occupation`, `employer_name`, `salary_range` from
`learner_details`. The post-training classification the follow-up is about has no column at all — the
single biggest data gap behind this module.

## What fills the sheet, and where it goes blank

`T2MIS_COLUMNS` carries a value function per header. The export renders the provider columns from the
**tenant catalog passed down by the route** (`resolved.profile.tenants`), the qualification columns
from `Batch.t2mis` (attached from the roster's facts query), and the learner columns from
`ScholarRow`. `ReportView`'s `tenantOf` falls back to a `{ code: '—', name: '—', region: '' }`
placeholder, and `buildT2misRows` `?? ''`s whatever the cell cannot find — so a batch from a school
the caller is not a member of blanks its provider block instead of throwing.

The catalog is the caller's own membership list, and the prop comment records no live tenant-listing
source exists (blocked on TES-34). Two provider columns are therefore authored by nothing reachable:

- `Congressional District` maps `tenant.congressionalDistrict`, which `mapProfileRow` does fill from
  `tenants.congressional_district`, but no form field anywhere writes that column — `SchoolDraft` has
  no district field at all. `tests/unit/t2mis.test.ts` fills the header from a hand-built `Tenant`
  fixture; a live sheet blanks it.
- `Classification of Provider` maps `tenant.providerClassification`, which the add-school form does
  capture — but the catalog is a membership list, so a batch from a non-member school still blanks it.

So **the top rows of every exported line, and every learner cell, arrive from the roster fetch, not
from `getBatchesSnapshot`**. A near-empty roster yields a near-empty file, which is why the route
passes `rosterFailed` through and `exportXlsx` grades a zero-row result as a failure.

### Export-legibility rules that are locked

Three rules make the file readable outside this app, and each one has a matching failure:

- **Dates always print the year and the sheet's own order.** Every date cell goes through
  `isoToT2misDate` to `MM/DD/YYYY`; the worksheet body is `date_of_birth` and the roster derives `age`
  from an as-of date given at map time. `ageOn` is passed `todayInManila()` so a UTC date cannot
  back-date a birthday, and `mapLearnerRow` treats age `0` as unknown so the Age cell blanks.
- **A metric with no source renders `—` plus what is missing, never `0`.** Where a cell has no format
  to dash into, the value function emits `''` — never a guess: a missing sector is blank "until the
  batch is linked to its `tenant_qualifications` row". The round-trip test's third case proves a
  missing detail row and a missing qualification link both blank.
- **ULI is the permanent learner key.** The ULI column is what makes the file re-importable: on the
  way back in, `learnerImport.ts` requires a `uli` header, rejects a row without a valid one and
  reconciles by ULI (`reconcileWithExisting`), because `learner_no` is only unique per batch. An
  export keyed on anything else degrades on re-import, so the layout must keep ULI even if another
  column looks like a better identifier.

`tests/unit/t2mis.test.ts` is the pin: the header list matches the TESDA sample row exactly (48
columns, trailing-space `'Province '` included), provider/qualification/learner/training/employment
cells all fill, and an exported row **round-trips** through `parseLearnerCsv` + `validateRows` back
to the same learner columns with zero errors.

### The untracked/blank discipline that has to stay

There is **no error-code predicate left in the source** (`grep 42703` matches nothing under `modules/`
or `app/`), so both roster queries fail the whole snapshot and `42703`, `PGRST200`, `PGRST204` are
the *historical* tolerance, not code. The discipline moved to the cell level and must stay:

- A blank cell only means "not recorded" if the query succeeded, which is why `syncFailed` shows a
  warning while still rendering.
- Every learner cell goes through `orEmpty`, so a **`null`** and an **absent** `learner_details` row
  (RLS, no details row yet, or a pre-migration schema) both blank.
- So any change that *swallows* a roster error into an `ok` snapshot with blanks makes "not recorded"
  hide "the read broke". Any change that *fails* on a merely missing detail column makes the whole
  report disappear. Picking either is a decision, not a cleanup.

## The XLSX writer

`domain/xlsx.ts` ships **no dependency** and is a hand-rolled zip-*store* archive — no compression, so
the XML parts are readable in the bytes — over the five minimal OOXML parts (`[Content_Types].xml`,
`_rels/.rels`, `xl/workbook.xml`, `xl/_rels/workbook.xml.rels`, `xl/worksheets/sheet1.xml`).
`buildXlsx(headers, rows, sheetName)` returns a `Blob` typed
`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, row 1 the header, data from row
2, all cells `inlineStr` with `xml:space="preserve"` (no shared-strings part), the sheet name escaped
then truncated to Excel's 28-character limit.

What a hand-rolled writer can get wrong, and what `tests/unit/report-xlsx.test.ts` pins instead:

| Failure mode | The test that fails first |
| --- | --- |
| A CRC-32 that disagrees with the IEEE polynomial | classic check vector `crc32('123456789') === 0xCBF43926`, and `0` for an empty payload |
| A zip Excel cannot open (lost local header or EOCD) | `PK\x03\x04` at the start, `PK\x05\x06` closing the archive |
| A part renamed or dropped | all five part paths still present |
| Rows numbered from 0 | `<row r="1">`, `r="2"`, `r="3"` and `A1`/`B3` cell refs |
| Unescaped `&`, `<`, `>`, `"` corrupting the sheet | inline value escaped to `&amp; &lt;w&gt; &quot;q&quot;` |
| `colRef` breaking past `Z` at column 27 | `<c r="AA1"` |
| A sheet name longer than Excel accepts | a long name absent from the output |

Not pinned, and the real risks: compression, styles, shared strings, and multi-sheet books. All data
is stringified, so a numeric cell will not be typed as a number in Excel. An inline-string sheet has
one trap beyond the tests: a cell beginning `=`, `+`, `-` or `@` stays a string, because
`t="inlineStr"` and the `<is><t>` wrapper override any formula intent.

`ui/exportXlsx.ts` is the whole DOM adapter: `buildT2misRows(rows, tenantOf)`, `buildXlsx` on
`T2MIS_HEADERS` into a sheet named `EGACE-Employment`, an object URL, an `<a download>` named
`TESDA-T2MIS-EGACE-Employment-Report.xlsx`, and a 40-second revoke delay because revoking immediately
cancels the download in some browsers. It reports through a toast in every branch, including
`Export failed` when the build throws. A zero-row workbook is graded by `rosterFailed`: "Export
unavailable" with a retry, not "Nothing to export". It has no unit test of its own — the two
rows-to-file seams it calls are what is pinned.

## Tests and what hangs only on types

The three pins are `tests/unit/reports-domain.test.ts` (non-mutation of the batches it sums, the
0-instead-of-`NaN` guards, the bucket sum staying below `certified`, `empTone` falling to `neutral`),
`tests/unit/t2mis.test.ts` (layout order, the 48 count, the round trip, date and age rules) and
`tests/unit/report-xlsx.test.ts` (the writer's failure modes). None touches the route: the second,
hand-written redirect, the ordering, the `withTenantAccess` fold and the combined `syncFailed` are
asserted only by types.

- Keep `—` and `0` distinct. Dropping the `hasOutcomes` gate, or defaulting employment to
  `unemployed`, is a copy change with compliance consequences (rule 23).
- Keep the redirect on `resolveTrustedRole`; switching to `resolveRouteRole` silently re-opens the
  `?role=admin` bypass.
- Keep the redirect *before* both fetches — it is the only thing stopping `learner_details` work
  nobody can read. `requireScope`'s own redirect is the first line; this one is the fallback if the
  route's profile path is ever reworked.
- Change the layout in `import-export/domain/t2mis.ts`, not here, and only against the header test.
  Touch `20261111120000` knowing it is additive and nullable throughout but not re-runnable.
- The dataset is unfiltered by `status`, so completed cohorts stay in the report and the workbook.
  Filtering to active batches would drop the very graduates EGACE and the employment follow-up are
  about.
- `ReportView` early-returns on an empty row set, so "No batches to report" is a view state as well as
  a route branch. Keep it that way rather than fetching anything inside the client island.
