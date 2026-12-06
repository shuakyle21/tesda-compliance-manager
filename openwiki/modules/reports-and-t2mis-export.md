---
type: module
title: Reports Module — EGACE/Employment Derivations and the XLSX Export
description: How `modules/reports` works as code — the `{domain,ui}`-only shape with no `data/` layer, the EGACE and employment helpers that keep "not recorded" distinct from zero, the browser-side `exportXlsx` trigger, and the hand-rolled XLSX writer — plus which domain and UI unit each change belongs to.
tags: [reports, egace, employment, t2mis, xlsx, export, trainer-boundary, fr-15, rule-27]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
---

# Reports Module — EGACE/Employment Derivations and the XLSX Export

`modules/reports` is FR-15, and it is the only place in this app where a file leaves the system. The
module is small enough to read in one sitting, and its shape is the whole design: two pure derivation
files, a zero-dependency workbook writer, and an eight-file client view. The
[end-to-end reporting workflow](../workflows/reporting-and-export.md) takes the composition — request,
fetch, workbook, download, failure grading — and the T2MIS field-by-field conventions; this page is
the module.

Two framings govern everything here:

- **Producing the file is not a submission.** TESDA SIS/T2MIS/BSRS stay authoritative, so no copy may
  say a report was *filed* or *sent* (rule 27). The screen builds a working `.xlsx` and the browser
  downloads it; the employment footnote says schools "must file" with TESDA, not that this app does.
- **The workbook is split across two modules on purpose.** The 48-column layout
  (`T2MIS_HEADERS`, `T2MIS_COLUMNS`, `buildT2misRows`) lives in
  [`import-export/domain/t2mis.ts`](import-export.md) — the same header contract the CSV import
  parses — while the writer is `domain/xlsx.ts` and the download is `ui/exportXlsx.ts` here. Reaching a
  sibling module's `domain/` is the direction rule 8 permits.

## The module's shape: `domain` and `ui`, no `data/` layer

| Layer | Files | Why there |
| --- | --- | --- |
| `domain/` | `egace.ts`, `employment.ts`, `xlsx.ts` | Pure and unit-tested, so rule 35's test duty and rule 8's importable surface both land here |
| `ui/` | `ReportView.tsx`, `ReportToolbar.tsx`, `EgaceSummaryStrip.tsx`, `EgaceOutcomesTable.tsx`, `EmploymentSummaryTiles.tsx`, `EmploymentCohortList.tsx`, `EmploymentReportTable.tsx`, `exportXlsx.ts` | Client islands and the one DOM adapter |

There is no `data/` layer and no report-scoped snapshot type, so the module never follows the
fetch → map → derive contract. `modules/reports/README.md` opens by saying so and lists `data/` under
**Planned** — "report-scoped queries, if report-specific aggregation needs its own fetch layer". (The
README's claim that `app/(dashboard)/report/page.tsx` does that fetching is stale: that path is a
four-line `legacyRoute('report')` forwarder, and the real fetch sits in the tenant-scoped route below.)
Rate the absence as a decision, not drift.

**Check it against rule 8's exception before treating it as permanent.** Rule 8 makes another
module's `data/` private and adds: *only `app/` may fetch from any module's `data/`*. The report's
reads are all in `app/` — `app/(dashboard)/t/[tenantCode]/(sections)/report/page.tsx` imports
`getBatchesSnapshot`/`selectBatchesForDisplay` from `modules/batches/data/batches` and
`getTenantRosterSnapshot`/`attachRoster` from `modules/batches/data/learners` — so the design is the
sanctioned shape, not a workaround. `eslint.config.mjs` lists `reports` in the `domains` array that
builds the `import/no-restricted-paths` zones, so a future `modules/reports/data/**` would be private
to every other module and `modules/reports/` itself could never import it from `domain/` or `ui/`.

Two reasons the fetch stays where it is. `getBatchesSnapshot` is `cache()`-wrapped so a layout and its
page share one query per request, and the report route is already nested under that layout. And the
roster it needs is not report-scoped at all — see [the roster section](#the-roster-and-why-only-this-route-loads-it).

**What a future `data/` layer would change.** It would move the fetch and the `deriveTenantAccess` /
`withTenantAccess` / `syncFailed` composition out of the route into a mapper, and it would have to: keep
the `cache()` behaviour rather than adding a second batch read; re-fetch the whole `learners` +
`learner_details` + facts join, because `learner_details` is trainer-unreadable under RLS and
`learners` alone is a different roster; import `modules/batches/domain` (never `modules/batches/data`)
rather than fetching; and keep building `syncFailed` from both halves. Until then rule 11's "routes are
thin" is bent only by composition, not by logic — every calculation stays in `domain/`.

### Where a new export goes

`ui/exportXlsx.ts` is the first real-tooling export in the repo and the unit the import side can
reuse. It got that way by extraction, in this order: the writer was moved verbatim out of `ReportView`
into `domain/xlsx.ts` first — its header comment cites rules 35 and 8 — and only the DOM adapter
stayed in `ui/`. Repeating that order, extract the pure part to `domain/` and keep DOM work in one
`ui/` function, is the template. A second export *function* in `ui/` is right; a second writer is not.

## The report route

`app/(dashboard)/t/[tenantCode]/(sections)/report/page.tsx` is the only caller. The order the page
does things in is the contract:

```mermaid
flowchart TD
  A[requireScope] -->|null| Z[render nothing]
  A -->|scope| B[getProfileSnapshot]
  B --> C[resolveTrustedRole on profiles.role]
  C -->|trainer| T[redirect /trainer]
  C -->|office or null| D[deriveTenantAccess from the same snapshot]
  D --> E[withTenantAccess getBatchesSnapshot scope.tenantId]
  E --> F[getTenantRosterSnapshot scope.tenantId]
  F --> G[selectBatchesForDisplay + attachRoster]
  G --> H{syncFailed?}
  H -->|yes| I[warning callout with Retry, still render]
  I --> J{batches empty?}
  H -->|no| J
  J -->|yes| K[NoTenantAccessState or EmptyState]
  J -->|no| L[ReportView with asOf, tenants, rosterFailed]
```

1. **`requireScope()`** (`app/(dashboard)/tenant-scope.ts`) validates the URL's school against the
   caller's memberships and returns the cached profile with it; null means the segment layout already
   renders the not-a-member / no-school state.
2. **Trainer redirect, before any fetch,** on `resolveTrustedRole(profiles.role)` — never
   `resolveRouteRole`, which honours a `?role=` preview override a real trainer could request as
   `?role=admin`. The route comment records there was no redirect while the screen rendered mock data;
   now that it reads live scholar-level outcomes it must be server-denied, not merely absent from the
   sidebar. When the profile snapshot is not `ok`, `dbRole` is `null` and no redirect happens — the one
   branch of this gate worth knowing.
3. **The membership verdict is reused.** `deriveTenantAccess` reads the profile snapshot already in
   hand and is folded in with `withTenantAccess`, which rewrites only an `ok` batch snapshot, so "you
   belong to no school" can never mask a real fetch failure.
4. **A separate roster fetch,** awaited after the batch snapshot and hung on the batches with
   `attachRoster`. `syncFailed` combines both statuses and renders the callout above *both* the empty
   branch and the populated report (rule 19's ordering warning). `rosterFailed` also reaches
   `ReportView`, because a near-empty roster produces a near-empty workbook.

`asOf` is `formatDateTime(snapshot.fetchedAt)` and only when the snapshot is `ok`, so the toolbar
carries an exact year-bearing stamp (rules 23, 24) and loses it rather than inventing one on a failed
read.

**The gap worth knowing:** `unconfigured` produces no `syncFailed`, so a report rendered with no
Supabase environment looks empty and normal with no callout — the one state this screen does not
announce.

## The roster, and why only this route loads it

The roster is fetched here and nowhere else because it carries **contact, address and employment** data
that lives in `learner_details`, a one-to-one table that exists precisely because RLS filters rows and
not columns. Its read policy names `admin`, `coordinator` and `viewer` and omits `trainer`, so **RLS
returns no `learner_details` row to a trainer** and `mapLearnerRow` blanks every detail cell through
`orEmpty`. That is the second reason for the redirect, and why rule 5's trainer DTO trim and this screen
agree: a trainer who reached the page would find the cells they came for empty.

Because `learners` *is* readable by a trainer while `learner_details` is not, any report-scoped `data/`
layer would have to repeat the whole join before it could hand `attachRoster` a roster — the structural
constraint behind the section above. The personal, training and pre-training employment blocks
themselves are [the data model](../architecture/data-model-and-rls.md)'s subject, as is the
`20261111120000` migration's own limits.

## EGACE as rates over an enrolled base

`domain/egace.ts` is pure and has no `EgaceCounts` source anywhere: `mapBatchRow` never sets
`Batch.egace`, so on live data every batch reads as untracked. The helpers are written for the day a
mapper does.

- **Enrolled is the denominator, and it degrades safely.** `egaceVal(b, 'enrolled')` falls back to the
  batch's scholar count, a number that exists even when outcomes do not; every other stage returns `0`
  when the batch has no `egace` block.
- **Rates use a different base than the totals.** `computeEgaceTotals` sums enrolled over *every*
  batch, but `egaceRate` is fed `outcomeEnrolledBase(rows)` — enrolled over only the batches that record
  outcomes — so batches with no outcome data cannot dilute a rate. `ReportView` builds it as
  `egaceRate({ ...totals, enrolled: outcomeEnrolledBase(rows) }, v)`.
- **Zero denominators give `0`, not `NaN%`**, the guard that keeps an empty portfolio from reading as
  data corruption in a compliance report.

**A `—` is not a zero.** Rule 23 says a metric with no source renders an em dash plus what is missing,
never `0` ([the `—` convention](../architecture/design-system.md) belongs to the design system). Three
UI levels decide it, and each keys off something different:

- **Per row** the dash keys off the batch: any stage but `enrolled` renders `—` plus `sr-only` "Not
  recorded yet" while that batch has no `egace` block. A recorded real `0` still prints `0`, greyed —
  the distinction comes from the block, not the value.
- **The TOTAL row and the summary tiles** are gated by a *portfolio-wide* `hasOutcomes`
  (`hasEgaceOutcomes`, built once in `ReportView` and passed to both), so a mixed portfolio prints a
  real summed total beside per-row dashes; only with no recorded batch anywhere do totals and tiles go
  to dashes.
- **The footnote is conditional rather than replaced.** When `hasOutcomes` it states the three
  conversion rates and appends "Batches without recorded outcomes show a dash and are left out of the
  rates" off `rows.some(b => !b.egace)`, printing the reason for the dash and the narrowed denominator
  on the same screen. Only when nothing is recorded does it say the stages "aren't recorded in TVI-CAMS
  yet."

`tests/unit/reports-domain.test.ts` pins the limit of the value-level approach: `egaceVal` alone
returns `0` for both "0 employed" and "employment not tracked" — "a caller cannot tell" the two apart,
as the test's own comment puts it. Adding a live `egace` mapper means deciding which stages are *blank*
versus genuinely zero; do not just point the mapper at a column. The table is also where the only dates
on this screen are printed, start and end through `formatDate(...) ?? '—'`, which always carry the year.

## Employment follow-up

`domain/employment.ts` selects three ways, and each is a rule the UI depends on:

- **Cohorts** are batches with an `employmentFollowUp` record. Like `egace`, nothing live sets it, so
  the section falls back to the table's empty line rather than failing (the cohort strip renders `null`
  when empty). `followUpDue` is metadata and does not gate selection; the strip prints
  `f.employed`/`f.certified` and `f.due || '—'`.
- **Scholars** are those with `assessmentResult === 'Competent'` — certified, the population the
  ~6-month follow-up obligation applies to. A `Not Yet Competent` or blank result is excluded.
- **Totals** roll up `certified`, `employed` (wage *and* self-employed), `awaiting` and `unemployed`.
  The buckets deliberately **do not sum to `certified`**: `EMPLOYMENT_STATUSES.na` is `''`, so an
  uncaptured status counts as certified but lands in no outcome bucket rather than counting as
  unemployed, which would overstate a negative outcome in a TESDA report. `empTone` returns `neutral`
  for it — an absent status is not evidence of unemployment.

Live data hits that bucket because the mapped `ScholarRow.employmentStatus` is a hardcoded `''`
(`TODO(contract)` — post-training outcome has no column). So today every certified scholar appears as
certified-but-unclassified: `employmentRate` is `0`, the tile set prints `0` in every bucket, the table
prints `—` for the empty status badge (`r.s.employmentStatus || '—'`) and dashes occupation/employer
for anyone not wage- or self-employed, with salary dashed on a falsy value. Only the employed branch
prints the occupation/employer pair, so an uncaptured row cannot show a stale occupation.

The live employment cells are therefore all the *pre-training* and *date* side:
`employment_status_before`, `date_employed`, `occupation`, `employer_name`, `salary_range` from
`learner_details`. The post-training classification the follow-up is about has no column at all — the
single biggest data gap behind this module.

## The XLSX writer and its download trigger

`domain/xlsx.ts` ships **no dependency** and is a hand-rolled zip-*store* archive — no compression, so
the XML parts are readable in the bytes — over the five minimal OOXML parts (`[Content_Types].xml`,
`_rels/.rels`, `xl/workbook.xml`, `xl/_rels/workbook.xml.rels`, `xl/worksheets/sheet1.xml`).
`buildXlsx(headers, rows, sheetName)` returns a `Blob` typed
`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, row 1 the header, data from row 2,
all cells `inlineStr` with `xml:space="preserve"` (no shared-strings part), the sheet name escaped then
truncated to Excel's 28-character limit. `crc32` writes the checksums the zip structures need and
`colRef` derives cell letters past `Z`.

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

Not pinned, and the real risks: compression, styles, shared strings, and multi-sheet books. All data is
stringified, so a numeric cell will not be typed as a number in Excel. An inline-string sheet has one
trap beyond the tests: a cell beginning `=`, `+`, `-` or `@` stays a string, because `t="inlineStr"` and
the `<is><t>` wrapper override any formula intent.

`ui/exportXlsx.ts` is the whole DOM adapter and the only caller of `buildXlsx`:
`buildT2misRows(rows, tenantOf)` first, then `buildXlsx` on `T2MIS_HEADERS` into a sheet named
`EGACE-Employment`, an object URL, an `<a download>` named
`TESDA-T2MIS-EGACE-Employment-Report.xlsx`, and a 40-second revoke delay because revoking immediately
cancels the download in some browsers. It reports through a toast in every branch, including
`Export failed` when the build throws. A zero-row result is graded by `rosterFailed`: "Export
unavailable" with a retry, not "Nothing to export". It has no unit test of its own — the two
rows-to-file seams it calls are what is pinned. `ReportView` wires it to the toolbar's
`Export to Excel (T2MIS)` button as `exportXlsx(rows, tenantOf, setToast, rosterFailed)`, passing the
same sorted rows and the same `tenantOf` the table rendered with so sheet and screen cannot disagree.

One detail the workflow page does not need to carry: the writer's escaping differs per sink. `xmlEsc`
covers `&`, `<`, `>`, `"` in cell values, but the sheet name is escaped and then sliced to 28
characters — a name whose escape sequence straddles the cut can end up half an entity, which is a
writer-side limit no current caller hits because `'EGACE-Employment'` is 16 characters.

**Column mapping is a value function per header.** `T2MIS_COLUMNS` in the sibling module pairs each
`header` with a `value`; the provider columns are rendered from the **tenant catalog passed down by the
route** (`resolved.profile.tenants`), the qualification-registration columns from `Batch.t2mis`
(attached from the roster's facts query), and the learner columns from `ScholarRow`. `ReportView`'s
`tenantOf` falls back to a `{ code: '—', name: '—', region: '' }` placeholder and `buildT2misRows`
`?? ''`s whatever a cell cannot find, so a batch from a school the caller is not a member of blanks its
provider block instead of throwing. The catalog is the caller's own membership list, and the prop
comment records that no live tenant-listing source exists yet (blocked on TES-34). The field-by-field
conventions — ULI as the re-import key, `MM/DD/YYYY` dates, the `ageOn` as-of boundary, the
`'Province '` trailing space — are the [workflow page's](../workflows/reporting-and-export.md) material.

## How the `—` convention reaches the export

The screen's dashes never travel at all. The workbook carries **no EGACE or employment column**, and
every cell it writes is a string, so the EGACE funnel and the follow-up classification simply do not
appear in the file: a reader gets the terminal-report roster, not the funnel. Any future EGACE-based
export unit must build the `—` distinction itself, because `egaceVal` alone hands back `0` for an
untracked stage and writing that number would state a measurement the screen reports as missing. The
roster-side convention does travel one step: a blank learner cell only means "not recorded" while the
reads succeeded, which is why the route passes `rosterFailed` and why a zero-row workbook is graded as a
failure rather than as an empty report.

## Tests and what hangs only on types

The two pins are `tests/unit/reports-domain.test.ts` (non-mutation of the batches it sums, the
0-instead-of-`NaN` guards, the rates using the outcome-only base, the bucket sum staying below
`certified`, `empTone` falling to `neutral`) and `tests/unit/report-xlsx.test.ts` (the writer's failure
modes). Both `domain/` files are pure over fixture batches, so nothing here touches I/O or the clock.
None touches the route or the DOM adapter: the redirect, the ordering, the `withTenantAccess` fold, the
combined `syncFailed` and the toast branches are asserted only by types.

- Keep `—` and `0` distinct. Dropping the `hasOutcomes` gate, or defaulting employment to
  `unemployed`, is a copy change with compliance consequences (rule 23).
- Keep the redirect on `resolveTrustedRole`; switching to `resolveRouteRole` silently re-opens the
  `?role=admin` bypass. Keep it *before* both fetches — it is the only thing stopping
  `learner_details` work nobody can read.
- Keep DOM out of `domain/`. The writer is pure only in the sense of touching no network, clock or DOM;
  the first `URL.createObjectURL` or `document.*` moved into `xlsx.ts` collapses the split.
- Change the layout in `import-export/domain/t2mis.ts`, not here, and only against the header test.
- The dataset is unfiltered by `status`, so completed cohorts stay in the report and the workbook.
  Filtering to active batches would drop the very graduates EGACE and the employment follow-up are
  about.
- `ReportView` early-returns on an empty row set, so "No batches to report" is a view state as well as a
  route branch. Keep it that way rather than fetching anything inside the client island.