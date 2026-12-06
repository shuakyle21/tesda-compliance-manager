---
type: workflow
title: Reporting and Export — terminal reports, XLSX generation and T2MIS field conventions
description: "How a report request becomes a downloadable workbook: the route's scoped fetch and roster join, the EGACE and employment derivations, the honest '—' versus 0 split between screen and sheet, the server-versus-client boundary around the XLSX writer, the T2MIS column conventions and formatting, and the copy boundary that stops a download reading as a T2MIS submission."
tags: ["reports", "export", "t2mis", "xlsx", "egace", "employment-follow-up", "honest-gaps", "copy-boundary", "fr-15", "fr-10", "rule-27"]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
---

# Reporting and Export — terminal reports, XLSX generation and T2MIS field conventions

Request in, file out. This page follows the one path that produces a downloadable workbook — the
route's first fetch to the anchor click — and names at each hop where the snapshot can fail and what
the person at the screen gets instead.

The pieces live next door: the module and its writer surface on
[Reports, EGACE and the T2MIS export](../modules/reports-and-t2mis-export.md), the layout and the
reverse (import) direction on [Import, export and the T2MIS layout](../modules/import-export.md), the
billing surfaces whose wording this flow is measured against on [Billing](../modules/billing.md), and
the document and evidence rules a report never restates on
[Document compliance and evidence](document-compliance-and-evidence.md). This page is the
composition.

Two framings up front:

- **A downloaded file is a school-side working copy, not an upload to TESDA.** The workbook is
  assembled locally and never sent anywhere; TESDA SIS/T2MIS/BSRS stay authoritative, so nothing in
  the header, the filename or the toast may claim receipt or approval (rule 27, locked by
  `docs/adr/ADR-002-design-prototype-portrays-adr-001-target.md`, whose copy discipline says exports
  read as internal working copies and "never 'Export to TESDA'").
- **A missing value and a zero are different facts, and only the screen tells them apart.** Almost
  every decision below — paging, failing the snapshot, keeping `''` separable from `0`, grading the
  zero-row toast — exists because a truncated or half-blanked export fails *silently*, while an
  error fails loudly and is therefore the safer outcome.

## One direction only: read → compose → serialize → download

Nothing in this flow writes, refetches or reconciles. State is read once by the server route — from
`modules/batches/data/*`, because `modules/reports` has no `data/` layer of its own — composed into a
`Batch[]` tree, handed to a client island, flattened to strings, serialized into OOXML bytes, and
dropped into an object URL. There is no second read on click, so the refetches that keep screen and
file in agreement have to be deliberate clicks (the callout's Retry, or a reload).

The route began life unscoped, as `/report`, which is now a four-line forwarder to
`/t/<school>/report` for the caller's default school; everything below happens on the scoped page.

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
  P->>P: requireScope — and its own trainer redirect
  P->>DB: profile snapshot re-read for the trusted-role gate
  DB-->>P: role, or a non-ok snapshot
  Note over P: trusted trainer? redirect to /trainer and stop
  P->>DB: getBatchesSnapshot scoped to the tenant
  DB-->>P: ok | sync-failed | unconfigured
  P->>DB: getTenantRosterSnapshot, paged 1000 rows
  DB-->>P: learner rows plus one facts row per batch
  P->>P: selectBatchesForDisplay then attachRoster
  P-->>V: batches, caller's tenants, rosterFailed, asOf
  U->>V: Export to Excel (T2MIS)
  V->>X: rows (already sorted) and tenantOf
  X->>X: buildT2misRows flattens one line per scholar
  alt zero lines
    X-->>V: Export unavailable if rosterFailed, else Nothing to export
  else at least one line
    X->>W: headers, rows, sheet name
    W-->>X: Blob of five OOXML parts, zip-store
    X->>B: createObjectURL, click anchor, revoke after 40s
    X-->>V: toast with row and batch counts
  end
```

The download half has no error channel back into the file: once `buildXlsx` returns, the only
remaining failure mode (a browser refusing the download) still produces the success toast.

### Honest gaps: where a null becomes `—`, and why `0` would be a lie

The convention is mechanical and lives entirely in the mapper and the components:

1. `modules/batches/data/learners.ts` maps every `learner_details` column through `orEmpty`, so a
   `null` column, an absent `learner_details` row and a column the database does not have all land
   as `''`. Nothing in the mapper invents a number.
2. The EGACE table then distinguishes *the batch has no `egace` block* from *the batch has one and
   the stage is zero*: for every non-`enrolled` stage with no block it prints `—` plus an `sr-only`
   "Not recorded yet"; a real `0` from an existing block prints `0` in muted text. The TOTAL row is
   all-or-nothing off `hasEgaceOutcomes`, and `EgaceSummaryStrip` prints `—` / "Not recorded yet"
   for the four outcome stages whenever no batch has outcomes.
3. `egaceRate` is fed a zero base deliberately and returns `0`, because a rate with no denominator
   has no honest percentage — the strip never prints `NaN%` or a fabricated `100%`.
4. On the export side `buildT2misRows` guards each cell with `?? ''`, and `Age` prints `''` rather
   than `0` when `ageOn` could not compute (no birth date, or a birth date after the as-of day).

Why a zero is a lie in this report specifically: `0 certified` and `0 employed` are read by the
school as *a negative outcome* — a cohort where nobody passed, or where everyone is jobless — when
the truth is often *nobody has entered the number yet*. With no `egace` block written anywhere in
live data today, an ungated total row reads `0 · 0 · 0 · 0 · 0` and attributes all of it to TESDA
rather than to the app's blanks. `tests/unit/reports-domain.test.ts` names the ambiguity out loud:
"a caller cannot tell '0 employed' from 'employment not tracked'".

**The sheet has no guard at all.** `T2MIS_HEADERS` carries no EGACE column — the workbook is
`EGACE-Employment` in name only, since `Employment` there means the employment half of the terminal
sheet — so the export inherits none of the screen's dashes. The one blank-versus-zero distinction
that survives into the file is `Age`, via the `age > 0` test. Any EGACE-based unit added to the
workbook must copy step 2, not take `egaceVal`'s zeros.

The second, quieter failure is the join. `attachRoster` leaves any batch with no roster entry
unchanged, so a roster read that fails still yields a *non-empty* `Batch[]` in which every
`scholars_list` is missing; `buildT2misRows` then produces zero lines, not blank lines, and the
zero-line grade fires: `Export unavailable` ("Scholar records couldn't be loaded. Try again.") when
`rosterFailed` is set, `Nothing to export` otherwise. The distinction is the whole point — the first
says the read broke, the second says there is genuinely nothing to write.

`mapTenantRoster` adds the one case the flags cannot catch: a learner row whose `batches` embed is
`null` is `continue`d, so that scholar vanishes from the roster (and from the sheet) with no marker.
Facts rows are matched on `batch_code`, and a facts row for a batch with no scholars is skipped by
`if (!entry) continue;`.

### Where "as of" could make the sheet disagree with the screen

Two clocks exist and only one is shown:

| Clock | Where it lives | Does the file carry it? |
| --- | --- | --- |
| `fetchedAt` of the batch snapshot, formatted by `formatDateTime` and passed as `asOf` | the screen only — the toolbar meta and the EGACE table sub-heading | **no** |
| `todayInManila()` | baked into each scholar's `age` at map time | indirectly, as the printed `Age` |

`asOf` is also `null` whenever the batch snapshot is not `ok` (`report/page.tsx` passes it only on
`status === 'ok'`), so a sync-failed screen shows no "as of" at all while the sheet still prints
roster ages computed from today. The consequence a reader has to know: a workbook downloaded on a
later day than the screen it was built from will print birthdays that have since slipped, and the
sheet's own capture time exists only in the toast text (`Excel export ready … N scholar records`) —
never in the cells, never in the filename. Any staleness rule added here has to put the as-of value
*into* the workbook rather than depend on the tab it came from.

## The path, with its failure points

```mermaid
flowchart TD
  A["GET /t/code/report"] --> B["requireScope - URL school vs memberships"]
  B -->|null| B1["segment layout renders not-a-member / no-school / unverifiable"]
  B --> C["profile re-read, then resolveTrustedRole"]
  C -->|trainer| C1["redirect /trainer"]
  C -->|office, viewer, untrusted null| D["deriveTenantAccess; getBatchesSnapshot, folded with withTenantAccess"]
  D -->|read error| D1["sync-failed"]
  D --> F["getTenantRosterSnapshot - paged, dates as of Manila today"]
  F -->|read error| F1["sync-failed"]
  D1 --> G["selectBatchesForDisplay then attachRoster"]
  F1 --> G
  G --> H{"any batch?"}
  H -->|"no and no-tenant-access"| H1["SyncFailedCallout if failed plus NoTenantAccessState"]
  H -->|"no, otherwise"| H2["SyncFailedCallout if failed plus EmptyState 'No batches to report'"]
  H -->|yes| I["SyncFailedCallout if failed, then ReportView with partial roster"]
  I --> J["Toolbar Export to Excel (T2MIS)"]
  J --> K["buildT2misRows flattens batches to one line per scholar"]
  K -->|zero lines and roster failed| K1["toast Export unavailable"]
  K -->|zero lines otherwise| K2["toast Nothing to export"]
  K -->|lines| L["buildXlsx zip-store over five OOXML parts"]
  L -->|throws| L1["toast Export failed"]
  L --> M["object URL, click, 40s revoke, toast with row and batch counts"]
```

| Hop | Can fail | What the user sees |
| --- | --- | --- |
| `requireScope` | School is not the caller's, or memberships unreadable | The segment layout's own state; the page renders nothing |
| Trusted-role gate | Profile re-read is non-`ok`, or there is no Clerk id | `dbRole` is `null`, so `resolveTrustedRole(null)` does **not** match `trainer` — the gate is skipped and the page runs on |
| `getBatchesSnapshot` | Any query error, or `unconfigured` | `sync-failed` → `SyncFailedCallout` ("this report may be incomplete" + Retry) plus an empty state; `unconfigured` → an empty state and **no callout at all** |
| Membership fold | Caller in no school (`no-tenant-access`) | `SyncFailedCallout` is skipped and `NoTenantAccessState` replaces the ordinary empty state |
| `getTenantRosterSnapshot` | Either of its two queries | `sync-failed` → same callout above a **still-rendered, roster-blank report**; `attachRoster` simply leaves batches bare |
| `buildT2misRows` / `buildXlsx` | Zero rows, or a throw | A toast in three grades: `Export unavailable`, `Nothing to export`, `Export failed` |

One branch is easy to miss: the page-level trainer redirect hinges on a *trusted* profile read. If
the re-read is not `ok`, the page runs on instead of denying — the redirect is reached only with a
positive `trainer` verdict.

## Hop 1 — the trainer gate comes first, twice

`requireScope()` (`app/(dashboard)/tenant-scope.ts`) is `cache()`d over the same profile read the
segment layout performs, so layout and page agree for one request; it returns `null` whenever the
layout is already rendering a state. It already redirects on `profiles.role === 'trainer'`. The page
then does it again through its own `getProfileSnapshot` + `resolveTrustedRole` pair, and the second
check is not belt-and-braces: only an `ok` `requireScope` reaches the page, so the page's version is
what still holds once the profile has been re-read.

`resolveTrustedRole` is called on `profiles.role` alone, never `resolveRouteRole`: the route resolver
honours a `?role=` preview override, so a real trainer asking for `?role=admin` would walk past the
gate. The redirect is why this workflow is office-facing — `learner_details` has no trainer read
policy, and every cell in this report comes from it or from the roster fetch beside it.

The gate is also a cost, and the route pays it with the snapshot it already holds: `deriveTenantAccess`
reuses that profile snapshot rather than fetching twice, and its verdict is folded in with
`withTenantAccess`, which rewrites only an `ok` snapshot — so "you belong to no school" can never
disguise a real read failure. `selectBatchesForDisplay` meanwhile never substitutes data for a non-`ok`
snapshot.

This is a *route* concern by construction: rule 11 keeps `app/` to fetch-and-compose, and rule 8 is
enforced by the `import/no-restricted-paths` zones in `eslint.config.mjs` (its `domains` list includes
both `"reports"` and `"import-export"`, and the exception it carves out is explicit: "app/ Server
Components may still fetch from any module's data/"). Every other module's `data/**` is private and
only `app/` may reach it, so the tenant scope, the membership verdict and the roster are resolved in
the page against `modules/tenancy` and `modules/batches`; the `ReportView` client island never calls
Supabase.

**`modules/reports` has no `data/` layer, so the route fetches through two other modules.** That is
a live exception to rule 8's spirit even though the lint allows it from `app/`: the module that owns
the screen owns no query, and `modules/reports/README.md` lists `data/` under *Planned*. Every
report-shaped fetch is therefore a changes-in-batches problem, and the file this workflow produces
is only as complete as another module's roster contract.

## Hop 2 — the roster join, and why it pages

`getTenantRosterSnapshot(scope.tenantId)` is awaited after the batch snapshot, and `attachRoster`
hangs each batch's scholars and T2MIS facts on the batch under its `batch_code`; a batch with no
roster is left unchanged, so a partial read renders as a report with thin rows.

`fetchRosterRows` loops `range(from, from + 999)` with `ROSTER_PAGE = 1000` and stops only when a page
comes back shorter than 1000. Ordering is `last_name`, `first_name`, `id` — `last_name` alone ties and
an unordered tiebreak would reshuffle the ordered walk, dropping or repeating rows between pages. The
loop exists because the API caps a response at 1000 rows and silently discards the remainder; a school
past that boundary would otherwise export its first thousand scholars with no error anywhere. `seq`
(the per-batch position every `ScholarRow` carries) is assigned from position in that already-ordered
result.

The second query in the same function pulls `training_calendar_code` and the composite
`tenant_qualifications → qualifications` embed per batch and hangs it on the roster as `t2mis`. It is
kept out of the learner select so the qualification columns are one row per batch rather than repeated
per scholar.

**Dates are computed in Asia/Manila, not UTC.** `todayInManila()` formats a date through
`Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' })` and that string becomes the roster's `asOf`,
feeding `ageOn` in the mapper. A UTC date is a day behind in the schools' timezone until 08:00, which
would print an age one year low on a birthday for the first eight hours of the working day. `ageOn`
counts whole years and returns `null` before the birth date; the mapper turns that into `age: 0`, which
both the `Age` column and the layout read back as a blank.

## Hop 3 — EGACE and employment rollups

Both report tabs are computed in the client island from the joined `Batch[]`, by pure functions (rule
14): `domain/egace.ts` and `domain/employment.ts`. `ReportView` sorts by `tenantId` then batch `id`
before deriving anything, so the figures and the exported line order are stable between reloads.

- `computeEgaceTotals` sums every stage; `egaceVal` falls back to the batch's scholar count for
  `enrolled` and `0` for the rest, and never mutates the summed batches.
- Rates are fed `outcomeEnrolledBase(rows)` — enrolled over only the batches that record outcomes — so
  untracked batches cannot dilute a rate even though they are counted in the totals. A zero base
  returns `0` rather than `NaN%`.
- Employment first keeps only cohorts with a follow-up record (`selectEmploymentCohorts`), then
  selects certified scholars (`assessmentResult === 'Competent'`) and rolls up
  `certified / employed / awaiting / unemployed`, where `employed` is wage **and** self-employed. The
  buckets deliberately do not sum to `certified`: an unrecorded status counts as certified and lands in
  no bucket rather than overstating unemployment. `empTone` gives that status `neutral`, and
  `EmploymentReportTable` prints `—` for it rather than a badge word.

The employment tab is therefore often empty in practice for a reason outside the domain layer:
`employmentFollowUp` and the per-scholar `employmentStatus` have no database column and nothing in
`modules/**` or `app/**` assigns either — `mapLearnerRow` hard-codes `employmentStatus: ''` under a
`TODO(contract)`. The screen carries whole sections whose inputs are fixtures only.

`tests/unit/reports-domain.test.ts` pins the rollups, including both zero-denominator guards, the
"untracked stage is indistinguishable from a real zero" case, and `sum(buckets) < certified`.

## Hop 4 — building the rows against the T2MIS layout

The toolbar's export button calls `exportXlsx(rows, tenantOf, setToast, rosterFailed)`. The workbook is
split across two modules by design, and the split direction is forced:

- **The layout** — 48 ordered `{ header, value }` columns plus `buildT2misRows` — is
  [`modules/import-export/domain/t2mis.ts`](../../modules/import-export/domain/t2mis.ts), the same
  contract the CSV import parses back.
- **The writer** is [`modules/reports/domain/xlsx.ts`](../../modules/reports/domain/xlsx.ts).
- **They meet in [`modules/reports/ui/exportXlsx.ts`](../../modules/reports/ui/exportXlsx.ts).**

`exportXlsx` sits in `ui/` precisely because it does DOM, Blob and object-URL I/O (rule 14 keeps
`domain/` pure), while both halves it joins are importable without the DOM. The cross-module direction
is the permitted one: `reports` consumes `import-export/domain/`, and `import-export/domain/` may not
import `reports/data/` back. The writer was moved out of the view component into `domain/` under the
same reasoning in reverse — importable as the module's own surface and unit-testable under rule 35,
where a `ui/` sibling could not be tested as pure logic.

The preconditions the flattener leaves to its caller are what keep the screen and the file in
agreement. `buildT2misRows` reads nothing it was not handed: it receives the already-sorted `rows` and
the same `tenantOf` the table rendered with, so the sheet cannot disagree about which batches or which
school label are in play. `ReportView` passes `?? { code: '—', name: '—', region: '' }` for a tenant
the catalog lacks, and flattens the portfolio one line per scholar, reading cells from that catalog row,
`Batch.t2mis` and `ScholarRow`, each guarded by `?? ''` so a missing dependency blanks a cell instead
of throwing.

### What a re-export must reproduce

`buildXlsx(T2MIS_HEADERS, data, 'EGACE-Employment')` is called with no per-run variation, so a
re-export after a reload must reproduce all of the following, each of which the tests pin:

- **Header row exactly as TESDA writes it.** Row 1 is `T2MIS_HEADERS` in order: 48 strings, verbatim,
  including `'Province '` with its trailing space and two separate columns both called
  `Municipality City` (provider, then learner). Do not tidy them.
- **Data from row 2, column order preserved.** `T2MIS_COLUMNS` order is the row order; the writer
  derives `A1`, `B3`, `AA1` refs from position with `colRef`.
- **Every cell an inline string.** There is no shared-strings part and no `<c t="n">` anywhere: numbers
  and dates are formatted text, so Excel shows `10,000 to 20,000` and `06/09/1990` as typed and cannot
  re-type them. Date cells come from `isoToT2misDate` (`YYYY-MM-DD` → `MM/DD/YYYY`; anything else
  passes through so a malformed value stays visible rather than being erased).
- **`&`, `<`, `>`, `"` escaped** in every value and in the sheet name (`xmlEsc`), with
  `xml:space="preserve"` on each `<t>` so a leading or trailing space survives.
- **The sheet named `EGACE-Employment`**, escaped then truncated to 28 characters.
- **The five-part zip-store package** (stored, not deflated) and the same filename.
- **Working-copy completeness from the same inputs**: the same roster, the same qualification
  facts, the same blank cells. A re-export that grows cells the first run left blank means a changed
  source, not a changed writer.

`Age` is excluded from "reproduce exactly" on purpose — it is the one column whose value depends on
the day. `tests/unit/t2mis.test.ts` fixes the as-of date to make the rest deterministic ("birthday is
the day after the as-of date" yields 35); it also holds the 48 headers equal to a header row copied
verbatim from the TESDA sheet, blank-checks the missing-details and missing-qualification cases, pins
the `ageOn` boundary, and round-trips a produced row back through `parseLearnerCsv` + `validateRows`.
Any change to a layout column, the date format or the parser has to answer to it.

## Hop 5 — packaging, download, and the copy boundary

The writer emits a **zip-store** archive over the five minimal OOXML parts. `zipStore` writes each
local header and central directory record by hand around `crc32`; `colRef` derives letters past `Z`.
`exportXlsx` then creates an object URL, appends an `<a download>` named
`TESDA-T2MIS-EGACE-Employment-Report.xlsx`, clicks it, removes it, and revokes the URL after **40
seconds** — revoking immediately cancels the download in some browsers.

`tests/unit/report-xlsx.test.ts` pins the writer instead of trusting it: the check vector
`crc32('123456789') === 0xCBF43926` (and `0` empty), the `PK\x03\x04` local header and closing
`PK\x05\x06` EOCD, all five part paths, row 1 as header and data from row 2 with `A1`/`B3` refs, entity
escaping, `AA1` at column 27, and the truncated sheet name.

**The copy boundary.** Nothing in the artifact says "working copy" — the check for rule 27 therefore
lives in one prose block and in surfaces that never reach the workbook:

| Surface | Text | Where it is enforced |
| --- | --- | --- |
| Screen tab name | "EGACE Outcomes" / "Employment Report"; the view's own doc block calls it the "official TESDA reporting surface" | `ReportView.tsx`, `ReportToolbar.tsx` |
| Button label | `Export to Excel (T2MIS)` — a *layout* claim, not an "Export to TESDA" | `ReportToolbar.tsx` (the string lives here, not in `exportXlsx`) |
| Filename, sheet name, toast | `TESDA-T2MIS-EGACE-Employment-Report.xlsx`, sheet `EGACE-Employment`, "Excel export ready" | `exportXlsx.ts` |
| Employment footnote | "Schools must file each certified graduate's current employment status with TESDA" — the school files, not the app | `EmploymentReportTable.tsx` |
| Layout doc block | "This is an internal working copy. Producing the file is not a submission." | `t2mis.ts` header comment — in the code, not on a surface a reader meets |

Every string a reader actually meets is TESDA-prefixed and TESDA-shaped, so a person who opens the
sheet has no cue that it was not filed. The sibling billing preview does carry the cue — "Internal
working copy · TESDA SIS and BSRS remain authoritative" — which makes the mismatch between surfaces
visible rather than hypothetical. ADR-002 is the lock: honesty is carried by copy, and wording that
implies official standing is a defect, not a cosmetic one. Adding that line to the toolbar meta (or the
toast) is the cheapest fix and needs no change to the writer.

## Legibility rules a new export unit must honour

Rule 23 is written for screens, but every clause bites harder in a file a reader opens cold:

- **Dates always carry the year.** The sheet writes `MM/DD/YYYY`; an ISO passthrough would still be
  legible, but a bare `04/21` would not.
- **A metric with no source prints `—` plus what is missing, never `0`.** The screen implements this
  and the sheet does not (see the honest-gaps section); a new export unit over EGACE figures must carry
  the marker itself. The T2MIS sheet is unaffected only because `Age` already blanks on `ageOn`'s
  `null`.
- **Status is text, not colour alone.** The sheet carries no fills at all, which makes it compliant by
  omission: `Assessment Results`, `Training Status` and the employment columns are their own words.
  Never reintroduce a tone-only signal by moving a badge into a cell.
- **ULI is the permanent learner key.** A column keyed on anything else is unstable across re-imports; a
  row without one cannot be reconciled, which is why `parseLearnerCsv` requires the `uli` header and
  rejects the row.
- **The sheet stays reachable by the trainer-safe fields** (rule 5): the T2MIS layout is exactly the
  projection of `learners` + `learner_details` a trainer could read, with no billing deadline or BSRS.

## The failure this flow is most exposed to

A query error that blanks a cell is indistinguishable in the file from "not recorded" — both are `''` in
`<is><t>`.

That is why the **qualification-facts query's error fails the whole snapshot** rather than blanking its
six cells (`if (facts.error) return { status: 'sync-failed' … }`): the reader would otherwise receive
twenty built lines whose CTPR, sector and delivery mode are quietly missing and could not tell whether
the school has no registered qualification or the join broke. It is also why the route passes
`rosterFailed` down and `exportXlsx` grades a zero-line build as `Export unavailable` rather than
`Nothing to export`.

Where the roster path stops short of that rule is the blank-column case above: once the batch snapshot
is `ok`, a failed roster yields zero lines and the `rosterFailed` grade — *unless* some batch carries a
roster entry, in which case the sheet is written with a partial roster and the toast reports success
with a row count. `rosterFailed` is graded only when there are no lines at all.

Reversing the choice is cheap and wrong: swallowing a roster error into an `ok` snapshot with blanks
hides "the read broke", and failing on a merely missing detail column makes the whole report disappear.
The comment above the facts query states the rule — *any error fails the snapshot*.

**The code no longer narrows it.** `42703` / `PGRST200` / `PGRST204` are gone from `modules/` and
`app/` — no `code === …` predicate remains — so the historical "tolerate a not-yet-migrated column"
carve-out is now purely the mapper's structural tolerance: `select('*')`, the `orEmpty` helper, and
`details` defaulting to `{}`. A `null` detail column, an absent `learner_details` row, and a column the
database has not got all produce `''`. Migration `20261111120000_add_t2mis_terminal_report_fields.sql`
is what made that enough: it is applied and additive, `sex` is its only `CHECK`, and its header states
the empty value keeps meaning "not recorded". It also made the layout reachable at all — before it the
schema held about 14 of the 48 columns.

## One known blank, and one dead read

1. **The provider catalog does not arrive.** The route seeds `ReportView` only with
   `resolved.profile.tenants` — the schools the *caller* belongs to — and `ReportView`'s prop comment
   records that no live tenant-listing source exists (blocked on TES-34). A batch from a school the
   caller is not a member of therefore resolves through the `??` placeholder: its whole provider block,
   `Congressional District` included, exports blank and its School label renders `—`.
   `tests/unit/t2mis.test.ts` fills `Congressional District` from a hand-built fixture, so the fixture
   passes where the live route does not.
2. **`congressional_district` is read but never written.** `getProfileSnapshot`'s `select('*')` does
   fetch it and `lib/supabase/database.types.ts` carries it, so `mapTenantRow`'s
   `congressionalDistrict: row.congressional_district ?? ''` would hold a value — but no tenant surface
   renders or sets the field. The column's `value: ({ tenant }) => tenant.congressionalDistrict` is
   therefore the layout's one cell with a mapper and no author, and its blank comes from the data, not
   from the query.

Both are the blank-versus-missing problem in its quietest form, and each is a single-populated-field
fix that should land with a writer-side expectation, not alone.

## Where `domain/` purity stops being cosmetic

Both report rollup files and the writer declare "pure, no I/O", which is rule 14's letter. The
material half is that purity is what makes the fixed-as-of test files possible: `ageOn` takes an ISO
as-of date, `mapLearnerRow` takes a whole batch context (including `asOf`), and every rollup takes its
vocabulary as an argument rather than importing it at call time. A helper that reads `Date.now()` or
`Intl` inside itself would pass review and quietly make "tested with a fixed as-of date" (rule 35)
untrue.

The writer already lives at the edge of that: it builds a `Blob`, so it is pure only in the sense of
touching no network, no clock and no DOM — everything it needs arrives as arguments. Keep it there;
the first `URL.createObjectURL` or `document.*` moved into `xlsx.ts` collapses the distinction the
`ui/`/`domain/` split exists for.

## Second version of the flow — a workbook plus a submission

The mechanical honesty gap this page documents is that the file has no marker of its own. The
marker can be added inside the sheet by feeding a first-row cell that the writer escapes like any
other, and by extending the toast copy — both writer-side, neither needing a layout column. The
second thing worth building is the as-of stamp, which is a `buildXlsx` argument today absent; adding
it also makes "a re-export reproduces the file" testable against a fixed clock rather than only
against fixed inputs.

## Changing this flow

- Move the layout only in `import-export/domain/t2mis.ts` and only against the header test; move writer
  behaviour only against `report-xlsx.test.ts`.
- Keep the redirect on `resolveTrustedRole` and keep it before both fetches — and keep
  `requireScope`'s own trainer redirect, since the page-level check can be skipped on a non-`ok` profile.
- Keep the roster paged. Replacing the loop with a single `select` re-introduces silent truncation.
- Keep a roster error `sync-failed`; do not convert it into blanks.
- Keep the ordering. Building `syncFailed` as a combined flag, rendering the `SyncFailedCallout` *above*
  the empty branch, and checking it before the empty state are what stop a zero-row failure losing its
  banner — rule 19 warns about exactly this guard order.
- Keep the copy conservative. The file is a working copy; marking a batch `submitted` elsewhere in the
  app does not make the download a submission to TESDA (rule 27). "T2MIS-compatible layout" is the
  honest claim — a column header matching TESDA's sheet says nothing about the file's standing.