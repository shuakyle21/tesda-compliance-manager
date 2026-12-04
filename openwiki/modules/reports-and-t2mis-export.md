---
type: module
title: Reports, EGACE and the XLSX Export
description: The report module's `{domain,ui}`-only shape and its borrowing of the batches roster, the EGACE and employment domain helpers that keep "not recorded" distinct from zero, and the XLSX export unit that is the template for new export tooling.
tags: [reports, egace, employment, t2mis, xlsx, export, trainer-boundary, fr-15]
sources:
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-79e2020a0930b43798845956
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-3da0446fc6c5da744a43e0a3
    resource: repo://modules/auth/data/role.ts
  - id: openwiki-source-fa1460427741e716baf8631a
    resource: repo://modules/batches/data/batches.ts
  - id: openwiki-source-ad910b8b276ad30bfcde3f16
    resource: repo://modules/batches/data/learners.ts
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
  - id: openwiki-source-4a6c5a1d0a57f700524b0a69
    resource: repo://modules/tenancy/domain/access.ts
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
verified:
  - by: openwiki/0.9.0
    at: 2026-12-04T11:21:48.235Z
generated: { by: "openwiki/0.9.0", at: "2026-12-04T11:21:48.235Z" }
---

# Reports, EGACE and the XLSX Export

`modules/reports` is FR-15 — the school's reporting surface and the only place a file leaves this
app. Two things are easy to get wrong about it:

- **Producing the file is not a submission.** TESDA SIS/T2MIS/BSRS stay authoritative, so no copy
  here may say a report was *filed* or *sent* (rule 27). The screen builds a working `.xlsx` and the
  browser downloads it; the employment footnote says schools "must file" with TESDA, not that this
  app does.
- **The workbook is split across two modules on purpose.** The 48-column **layout**
  (`T2MIS_HEADERS`, `buildT2misRows`) is
<!-- openwiki: broken internal link [/modules/import-export/domain/t2mis.ts] link "/modules/import-export/domain/t2mis.ts" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
  [`modules/import-export/domain/t2mis.ts`](/modules/import-export/domain/t2mis.ts) — the same header
  contract the import side parses — while the **writer** lives here in `domain/xlsx.ts` and the
  **download** in `ui/exportXlsx.ts`. Reaching a sibling module's `domain/` is the direction rule 8
  permits; a `data/`-to-`data/` import would be blocked by the `import/no-restricted-paths` zone that
  names `reports` among the protected modules. Layout details belong to
<!-- openwiki: broken internal link [/openwiki/modules/import-export.md] link "/openwiki/modules/import-export.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
  [import and export](/openwiki/modules/import-export.md); this page covers who fills the cells, the
  writing, and the screen around it.

## No `data/` layer, and that is the decision

The module holds only `domain/xlsx.ts`, `domain/egace.ts`, `domain/employment.ts` and eight `ui/`
files. There is no report-scoped snapshot type and nothing here to follow the fetch → map → derive
contract with. Rate "no report data layer" as a decision, not drift: every number derives from the
shared batch snapshot plus the roster that `modules/batches/data` already fetches and maps, and
`modules/reports/README.md` lists `data/` under **Planned** — "if report-specific aggregation needs
its own fetch layer" — rather than as missing.

The README's `Contents` list has drifted. It names only `ui/ReportView.tsx` and the two non-export
domain helpers, omitting `domain/xlsx.ts`, `ui/exportXlsx.ts`, the summary strip, the outcome table,
the cohort list, the employment tiles and table, and the toolbar; it also still gives the old
`app/(dashboard)/report/page.tsx` path (the route is tenant-scoped now). Treat the file tree as the
inventory and the README as intent.

**Where a new export goes:** `modules/reports/ui/exportXlsx.ts`, the first real-tooling export in
the repo and the unit `import-export`'s own import code can reuse. The writer under it
(`domain/xlsx.ts`) was moved verbatim out of `ReportView` first, because rule 35 wants `domain/`
unit-tested and rule 8 makes `domain/` the importable direction. Repeating that order — extract the
pure part to `domain/`, keep DOM work in one `ui/` function — is the template; a second export
function in `ui/` is right, a second writer is not.

## The report route

`app/(dashboard)/t/[tenantCode]/(sections)/report/page.tsx` is the only caller. The order it does
things in is the contract.

```mermaid
flowchart TD
  A[requireScope] -->|null| Z[render nothing]
  A -->|scope + profile| B[getProfileSnapshot]
  B --> C[resolveTrustedRole on profiles.role]
  C -->|trainer| T[redirect /trainer]
  C -->|office or null| D[deriveTenantAccess from the same snapshot]
  D --> E[withTenantAccess getBatchesSnapshot scope.tenantId]
  E --> F[getTenantRosterSnapshot scope.tenantId]
  F --> G[selectBatchesForDisplay + attachRoster]
  G --> H{syncFailed?}
  H -->|yes| I[warning callout, still render]
  I --> J{batches empty?}
  H -->|no| J
  J -->|yes| K[NoTenantAccessState or EmptyState]
  J -->|no| L[ReportView with asOf, tenants and rosterFailed]
```

1. **`requireScope()`** (`app/(dashboard)/tenant-scope.ts`) resolves the URL's school against the
   caller's memberships and hands back the cached profile with it. Null means the segment layout is
   already rendering the not-a-member / no-school / unknown state, and the page returns null.
2. **Trainer redirect, before any fetch.** `resolveTrustedRole` is called on `profiles.role` alone
   and a `trainer` is sent to `/trainer`. It is deliberately not `resolveRouteRole`: that resolver
   honours a `?role=` preview override, so a real trainer requesting `?role=admin` would slip past.
   The route comment records that it had no redirect while it rendered mock data — now that it reads
   live scholar-level outcomes it must be *server*-denied, not merely absent from the sidebar.
3. **The membership verdict is reused, not re-fetched.** `deriveTenantAccess` reads the profile
   snapshot already in hand and the verdict is folded in with `withTenantAccess`, which rewrites
   only an `ok` batch snapshot, so "you belong to no school" can never mask a real fetch failure.
4. **A separate roster fetch.** `getTenantRosterSnapshot(scope.tenantId)` is awaited after the
   batch snapshot and hung on the batches with `attachRoster`. Nothing else loads it (below).
5. **One combined failure flag.** `syncFailed` is `snapshot.status === 'sync-failed' ||
   rosterSnapshot.status === 'sync-failed'` and drives an `InfoCallout` warning plus a Retry link.
   It renders *above* both the empty branch and the populated report, so a failed roster still shows
   a report with blank roster-derived cells and, per rule 19's ordering warning, is not swallowed by
   the empty branch. `rosterFailed` also reaches `ReportView` so the export can distinguish an empty
   workbook from a broken one.

`asOf` is `formatDateTime(snapshot.fetchedAt)` and only when the snapshot is `ok`, so the toolbar
carries an exact "as of" stamp with its year (rules 23 and 24) and loses it rather than inventing one
when the read failed.

**The gap worth knowing.** `unconfigured` produces no `syncFailed`, so a report rendered with no
Supabase environment looks empty and normal with no callout at all. That is the one state this
screen does not announce, and the only one of rule 24's six still missing.

## The roster carries what no other screen should load

The roster is fetched here and nowhere else because it carries **contact, address and employment**
data that sits in `learner_details`, a one-to-one table that exists precisely because RLS filters
rows and not columns (`20261111120000`, whose own comment cites rules 1 and 5). Its read policy names
`admin`, `coordinator` and `viewer` and omits `trainer` entirely, so **RLS returns no
`learner_details` row to a trainer** and `mapLearnerRow` blanks every detail cell via `orEmpty`.
That is the second reason for the redirect, and why the rule-5 trainer DTO trim and this screen
agree: even if a trainer reached the page, the cells they came for would be empty.

Which terminal fields the module actually reads is narrow and worth stating, because the migration
stores far more than the export uses. From `learner_details` it reads the personal block
(`sex`, `date_of_birth`, `civil_status`, `highest_grade_completed`, `nationality`,
`client_classification`, contact/address parts), the training block (`training_status`,
`voucher_number`, `date_assessed`) and the **pre-training/date employment block** —
`employment_status_before`, `date_employed`, `occupation`, `employer_name`, `employer_address`,
`employer_classification`, `salary_range`. From the roster's second query it reads
`training_calendar_code` and the `tenant_qualifications → qualifications` facts; batch
`start_date`/`end_date` fill the calendar columns. Every one of those columns is created by
`20261111120000`, which also states its own limits: coded values are plain text with no CHECK because
TESDA's value lists are unconfirmed, and the migration is **not re-runnable** — no `if not exists`
on the `create table` or the two `add constraint` statements — so it can neither be replayed nor
safely re-pushed.

`getTenantRosterSnapshot` pages `learners` 1000 rows at a time (the API cap silently drops the rest,
which would shorten a large school's export with no error — also the reason `seq` comes from row
position, not a column) and takes a separate second `batches` query for those qualification facts.
Both queries error-fail the snapshot, because blank qualification cells would otherwise be
indistinguishable from "not recorded". Fetch shape belongs to
<!-- openwiki: broken internal link [/openwiki/architecture/module-boundaries-and-data-pattern.md] link "/openwiki/architecture/module-boundaries-and-data-pattern.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
[module boundaries and the data pattern](/openwiki/architecture/module-boundaries-and-data-pattern.md);
<!-- openwiki: broken internal link [/openwiki/architecture/data-model-and-rls.md] link "/openwiki/architecture/data-model-and-rls.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
the schema end to [the data model](/openwiki/architecture/data-model-and-rls.md).

## EGACE as rates over an enrolled base

`domain/egace.ts` is pure (rule 14) and has no `EgaceCounts` source anywhere: `mapBatchRow` never
sets `Batch.egace`, so on live data every batch reads as untracked. The helpers are written for the
day a mapper does.

- **Enrolled is the denominator, and it degrades safely.** `egaceVal(b, 'enrolled')` falls back to
  the batch's scholar count, a number that exists even when outcomes do not; every other stage
  returns `0` when the batch has no `egace` block.
- **Rates use a different base than the totals.** `computeEgaceTotals` sums enrolled over *every*
  batch, but `egaceRate` is fed `outcomeEnrolledBase(rows)` — enrolled summed over only the batches
  that record outcomes — so batches with no outcome data cannot dilute a rate. `ReportView` builds
  it as `egaceRate({ ...totals, enrolled: outcomeEnrolledBase(rows) }, v)`.
- **Zero denominators give `0`, not `NaN%`.**

**A `—` is not a zero.** A metric with no source renders an em dash plus what is missing, never `0`
(rule 23). Note the three levels at which that is decided and where each keys off:

- **Per row** the dash keys off the batch: any stage but `enrolled` renders `—` plus `sr-only`
  "Not recorded yet" while that batch has no `egace` block. A recorded real `0` still prints `0`,
  greyed — the distinction comes from the `egace` block, not the value.
- **The TOTAL row and the summary tiles** are gated by a *portfolio-wide* `hasOutcomes`
  (`hasEgaceOutcomes`, built once in `ReportView` and passed to both). So a mixed portfolio
  containing one recorded batch prints a real summed total next to per-row dashes; only with no
  recorded batch anywhere do the totals and tiles go to dashes.
- **The footnote is conditional rather than replaced.** When `hasOutcomes` it states the three
  conversion rates and appends "Batches without recorded outcomes show a dash and are left out of
  the rates" off `rows.some(b => !b.egace)`, so the reason for the dash and for the narrowed
  denominator is printed on the same screen. Only when nothing is recorded does it say the stages
  "aren't recorded in TVI-CAMS yet."

`tests/unit/reports-domain.test.ts` pins the limit of the value-level approach: `egaceVal` alone
returns `0` for both "0 employed" and "employment not tracked". Adding a live `egace` mapper means
deciding which stages are *blank* versus genuinely zero — do not just point the mapper at a column.

The table is also where the only dates on this screen are printed, start and end through
`formatDate(...) ?? '—'`, which always carry the year (rule 23).

## Employment follow-up

`domain/employment.ts` selects the same three ways:

- **Cohorts** are batches with an `employmentFollowUp` record. Like `egace`, nothing live sets it
  yet, so the section falls back to the table's empty line rather than failing (the cohort strip
  renders `null` when empty). `followUpDue` is metadata and does not gate selection; the strip
  prints `f.employed`/`f.certified` and `f.due || '—'`.
- **Scholars** are those with `assessmentResult === 'Competent'` — certified, the population the
  ~6-month follow-up obligation applies to. A `Not Yet Competent` or blank result is excluded.
- **Totals** roll up `certified`, `employed` (wage *and* self-employed), `awaiting` and
  `unemployed`. The buckets deliberately **do not sum to `certified`**: `EMPLOYMENT_STATUSES.na` is
  `''`, so an uncaptured status counts as certified but lands in no outcome bucket rather than
  being counted unemployed, which would overstate a negative outcome in a TESDA report. `empTone`
  returns `neutral` for the same status, not red — an absent status is not evidence of
  unemployment.

Live data hits that bucket because the mapped `ScholarRow.employmentStatus` is a hardcoded `''`
(`TODO(contract)` — post-training outcome has no column). So today every certified scholar appears
as certified-but-unclassified: `employmentRate` is `0`, the table prints `—` for the empty status
badge (`r.s.employmentStatus || '—'`) and, for anyone not wage- or self-employed, dashes occupation
and employer, with salary dashed on a falsy value. Only the employed branch prints the
occupation/employer pair, so an uncaptured row cannot show a stale occupation.

The live employment cells are therefore all the *pre-training* and *date* side:
`employment_status_before`, `date_employed`, `occupation`, `employer_name`, `salary_range` from
`learner_details`. The post-training classification the follow-up is about has no column at all,
which is the single biggest data gap behind this module.

## The XLSX writer

`domain/xlsx.ts` ships **no dependency** and is a hand-rolled zip-*store* archive — no compression,
so the XML parts are readable in the bytes — over the five minimal OOXML parts
(`[Content_Types].xml`, `_rels/.rels`, `xl/workbook.xml`, `xl/_rels/workbook.xml.rels`,
`xl/worksheets/sheet1.xml`). `buildXlsx(headers, rows, sheetName)` returns a `Blob` typed
`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, row 1 the header, data from
row 2, all cells `inlineStr` with `xml:space="preserve"` (no shared-strings part), the sheet name
escaped then truncated to Excel's 28-character limit.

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
`TESDA-T2MIS-EGACE-Employment-Report.xlsx`, and a 40-second revoke delay because revoking
immediately cancels the download in some browsers. It reports through a toast in every branch,
including `Export failed` when the build throws. A zero-row workbook is graded by `rosterFailed`:
"Export unavailable" with a retry, not "Nothing to export". It has no unit test of its own — the two
rows-to-file seams it calls are what is pinned.

## Who fills the cells, and where they go blank

`T2MIS_COLUMNS` carries a value function per header. The export renders the provider columns from
the **tenant catalog passed down by the route** (`resolved.profile.tenants`), the
qualification-registration columns from `Batch.t2mis` (attached from the roster's facts query), and
the learner columns from `ScholarRow`. `ReportView`'s `tenantOf` falls back to a
`{ code: '—', name: '—', region: '' }` placeholder — and the writer `?? ''`s what it cannot find —
so a tenant the catalog does not resolve blanks those provider cells instead of throwing.

So **the top rows of every exported line, and every learner cell, arrive from the roster fetch, not
from `getBatchesSnapshot`**. A near-empty roster yields a near-empty file, which is why the route
passes `rosterFailed` through and the toast upgrades a zero-row result to a failure.

### Export-legibility rules that are locked

Three rules make the file readable outside this app, and each one has a matching failure:

- **Dates always print the year and the sheet's own order.** Every date cell goes through
  `isoToT2misDate` to `MM/DD/YYYY` (rule 23's family); the worksheet body is `date_of_birth` and the
  roster derives `age` from an as-of date given at map time. `ageOn` is passed `todayInManila()` so
  a UTC date cannot back-date a birthday, and `mapLearnerRow` treats age `0` as unknown so the Age
  cell blanks rather than printing a false zero.
- **A metric with no source renders `—` plus what is missing, never `0`.** Where a cell has no
  format to dash into, the value function emits `''` — never a guess: a missing sector is blank
  "until the batch is linked to its `tenant_qualifications` row". The round-trip test's third case
  proves a missing detail row and a missing qualification link both blank.
- **ULI is the permanent learner key.** The ULI column is what makes the file re-importable: on the
  way back in, `learnerImport.ts` requires a `uli` header, rejects a row without a valid one and
  reconciles by ULI (`reconcileWithExisting`), because `learner_no` is only unique per batch. An
  export keyed on anything else degrades on re-import — so the layout must keep ULI even if another
  column looks like a better identifier.

`tests/unit/t2mis.test.ts` is the pin: the header list matches the TESDA sample row exactly (48
columns, trailing-space `'Province '` included), provider/qualification/learner/training/employment
cells all fill, and an exported row **round-trips** through `parseLearnerCsv` + `validateRows` back
to the same learner columns with zero errors.

### The untracked/blank discipline that has to stay

There is **no error-code predicate left in the source** (`grep 42703` matches nothing under
`modules/` or `app/`), so both roster queries fail the whole snapshot and `42703`, `PGRST200`,
`PGRST204` are the *historical* tolerance, not code. The discipline moved to the cell level and must
stay:

- A blank cell only means "not recorded" if the query succeeded, which is why `syncFailed` shows a
  warning while still rendering — the reader is told the report may be incomplete.
- Every learner cell goes through `orEmpty`, so a **`null`** and an **absent** `learner_details` row
  (RLS, no details row yet, or a pre-migration schema) both blank.
- So any change that *swallows* a roster error into an `ok` snapshot with blanks makes "not
  recorded" hide "the read broke". Any change that *fails* on a merely missing detail column makes
  the whole report disappear. Picking either is a decision, not a cleanup.

## Tests and what hangs only on types

The three pins are `tests/unit/reports-domain.test.ts` (non-mutation of the batches it sums, the
0-instead-of-`NaN` guards, the bucket sum staying below `certified`, `empTone` falling to `neutral`),
`tests/unit/t2mis.test.ts` (layout order, the 48 count, the round trip, date and age rules) and
`tests/unit/report-xlsx.test.ts` (the writer's failure modes). None touches the route: the redirect,
the ordering, the `withTenantAccess` fold and the combined `syncFailed` are asserted only by types.

- Keep `—` and `0` distinct. Dropping the `hasOutcomes` gate, or defaulting employment to
  `unemployed`, is a copy change with compliance consequences (rule 23).
- Keep the redirect on `resolveTrustedRole`; switching to `resolveRouteRole` silently re-opens the
  `?role=admin` bypass.
- Keep the redirect *before* both fetches — it is the only thing stopping `learner_details` work
  nobody can read.
- Change the layout in `import-export/domain/t2mis.ts`, not here, and only against the header test.
  Touch `20261111120000` knowing it is additive and nullable throughout but not re-runnable; see
<!-- openwiki: broken internal link [/openwiki/architecture/data-model-and-rls.md] link "/openwiki/architecture/data-model-and-rls.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
  [the data model](/openwiki/architecture/data-model-and-rls.md) for the schema and the live ledger.
- The dataset is unfiltered by `status`, so completed cohorts stay in the report and in the
  workbook. Filtering to active batches would silently drop the very graduates EGACE and the
  employment follow-up are about.
- `ReportView` early-returns on an empty row set, so "No batches to report" is a view state as well
  as a route branch. Keep it that way rather than fetching anything inside the client island.
