---
type: module
title: Import-Export — CSV Parsing, ULI Reconciliation and the T2MIS Layout
description: The import-export module's pure domain layer (RFC 4180 scanner, header aliasing, row validation, ULI-keyed reconciliation) and its unwired write pipeline, plus the T2MIS column list the export and importer share — including the ADR-010 targeting contract and the rule-6/rule-14/rule-27 obligations on any change here.
tags: [import-export, csv, learner-intake, reconciliation, uli, t2mis, validation, fr-10, adr-010]
sources:
  - id: openwiki-source-ce194fb513f902915fafa99b
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/actions.ts
  - id: openwiki-source-6c5e30490a0c4602d7931405
    resource: repo://docs/adr/ADR-001-billing-and-domain-model.md
  - id: openwiki-source-21f12161cceca54c525ff4c7
    resource: repo://docs/adr/ADR-010-roster-csv-import-into-ntp-batches.md
  - id: openwiki-source-c06996997d123afe275c62d8
    resource: repo://docs/security/FINDINGS.md
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-bac9ca9767a57004b7fbd175
    resource: repo://lib/supabase/database.types.ts
  - id: openwiki-source-e6f02f5d20be6272be761347
    resource: repo://lib/supabase/server.ts
  - id: openwiki-source-ad910b8b276ad30bfcde3f16
    resource: repo://modules/batches/data/learners.ts
  - id: openwiki-source-927476d5ce1369bdfbff408b
    resource: repo://modules/import-export/data/learnerImport.ts
  - id: openwiki-source-1a10f8eecf05684edce45bb8
    resource: repo://modules/import-export/domain/csv.ts
  - id: openwiki-source-4bbff9da266e44025f34a633
    resource: repo://modules/import-export/domain/learnerImport.ts
  - id: openwiki-source-db11994fd3a6b99fac496ccf
    resource: repo://modules/import-export/domain/t2mis.ts
  - id: openwiki-source-58478215433a32dbc8ee2b3e
    resource: repo://modules/import-export/README.md
  - id: openwiki-source-96569cd493431d4555cdd1d9
    resource: repo://modules/import-export/ui/ImportCsvModal.tsx
  - id: openwiki-source-1b98d4470d88d5f67c6f9e45
    resource: repo://modules/reports/ui/exportXlsx.ts
  - id: openwiki-source-7cb0b5f9c6ed9ed4128872a0
    resource: repo://modules/shell/ui/Sidebar.tsx
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-03656dd9cbbc89345a506c19
    resource: repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql
  - id: openwiki-source-9db8826ef803807be7854211
    resource: repo://supabase/migrations/20260910120000_add_adr001_billing_domain.sql
  - id: openwiki-source-10f9f8c998debff047489862
    resource: repo://supabase/migrations/20261111120000_add_t2mis_terminal_report_fields.sql
  - id: openwiki-source-d779956f2a715b2e3f40cf22
    resource: repo://tests/unit/learner-import.test.ts
  - id: openwiki-source-a44fada99b4a2a21da27cb2e
    resource: repo://tests/unit/rqm.test.ts
  - id: openwiki-source-0a5743f3b49f658216da5228
    resource: repo://tests/unit/sidebar.test.ts
  - id: openwiki-source-9643403557bfc8e75aa7f9e4
    resource: repo://tests/unit/t2mis.test.ts
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T09:51:35.844Z
generated: { by: "openwiki/0.9.0", at: "2026-12-13T09:51:35.844Z" }
---

# Import and Export

This page owns the **learner import pipeline** — the CSV scanner, header mapping, row validation,
ULI reconciliation, the write stages behind `importLearnersCsv`, and the `T2MIS_COLUMNS` list that
both the importer and the workbook export read. The export's triggers, assembled sheet and download
path belong to [reports and T2MIS export](../workflows/reporting-and-export.md); here the export
appears only where its header strings are the import's contract. The import files rows into a batch
that [batches and lifecycle](batches-and-lifecycle.md) creates and owns, and which batch an import
targets is the subject of [ADR-010](../../docs/adr/ADR-010-roster-csv-import-into-ntp-batches.md).

**Status in one line.** Every pure rule is written and tested; **the I/O half has never run.**
`data/learnerImport.ts` is typechecked only — no Supabase env exists in this environment — and
nothing in `app/` calls `importLearnersCsv`: the sidebar renders `ImportCsvModal` with a single
`onClose` prop and the modal still says importing is unavailable (TES-49). The module's own
`README.md` is the authority for what is outstanding: its Planned list names `TES-49` (wire the
modal) and the export triggers, though its Scope paragraph still says the pipeline imports the
`learners` column set only — stale, since the code upserts `learner_details` too. Read the code, not
the README.

The import owns all of the module's correctness surface: quoting safety, header aliasing, ULI shape
and duplicate handling are each decided in the pure layer described below, and the export reuses that
layer's header list rather than re-deriving it. [Rule 14](../../RULES.md#L52-L53) governs the shape —
`domain/` holds the rules and nothing else — which is why the scanner sits beside the validator
instead of next to the queries; the `import-export` entry in `eslint.config.mjs`'s `domains` array
makes the module's `data/` private to every other module, so `domain/` is the surface other code may
reach. The `domains` entry carries `import/no-restricted-paths` (`[lint]`, so `pnpm lint` fails);
rule 14 here is `[review]`, so it is the one the codebase has to keep by hand.

## Where it actually mounts

The import has **no standalone screen and no route of its own**. `app/` never mentions it — neither
the module, the modal, nor `importLearnersCsv` appears in any route or action — so the component's
only mount, in the whole application, is the shell sidebar: `modules/shell/ui/Sidebar.tsx` imports
it, and its private `SidebarOverlays` renders it as
`{activeOp === 'import' && <ImportCsvModal onClose={onClose} />}`.

The path is never named by the component: `OPERATIONS` carries
`{ label: 'Import records', icon: 'download', op: 'import' }`, `NavRow` swaps a link for a button
once an operation handler is passed, and that handler closes the drawer and sets `activeOp`. Because
`resolveOperations` filters the Operations list down to `o.op === 'settings'` on a trainer route,
**Import records is office-only** — and the entry uses the `download` icon although it imports.

`Sidebar` also suspends its own Escape handling while an overlay is open
(`if (e.key !== 'Escape' || activeOp) return;`), precisely because the overlay is expected to own
Escape; `ImportCsvModal` registers its own window `keydown` listener to close. A rewired modal that
stops handling Escape leaves the key dead across the shell, since the sidebar is now ignoring it too.

**The batch is the one thing this mount cannot supply.** Nothing about the nav row, the overlay or
the modal knows a batch; `importLearnersCsv(batchId, csvText)` requires one as its first argument.
The wiring gap is therefore not just "add a file input": whatever opens the importer has to establish
the target batch first. The consequence for `SidebarOverlays` is visible in its signature — it *has*
`tenant`, `fullName` and `role` and forwards `tenant` only to `SettingsModal`; `ImportCsvModal`
receives `onClose` and nothing else. `tests/unit/sidebar.test.ts` pins exactly that with
`expect(modal.props).toEqual({ onClose })`, so the first wiring edit has to change the assertion too.

## The pipeline, in order

The function is an ordered list of stages, each of which can end the run: `parse → validate → read
tenant → read existing → reconcile → split → insert step → update step → summarise`, with everything
from client construction onward inside one `try`.

1. **`isSupabaseConfigured()` gate** → `{ status: 'unconfigured' }`. Here the kind means *disable the
   importer*; there is nothing to render.
2. **`parseLearnerCsv`** — pure. `empty`, `missing-columns` and `multiple-batches` each become a
   `validation-failed` with a distinct message before any network call.
3. **`validateRows`** — pure. Surviving rows are the plan; rejects are `RowError`s. If *no* row
   survives, `validation-failed` with one `Row N: <reason>` per row; otherwise the rejects become
   `skipped` and the run continues.
4. **`fetchBatchTenant`** reads the `batches` row's `tenant_id` through an RLS-scoped select rather
   than accepting it as an argument, so a write can never target a tenant the caller could not
   already read ([rule 2](../../RULES.md#L21-L26)). A miss yields `sync-failed` "Batch not found or
   not accessible." — not-found and not-permitted are indistinguishable, which is the honest answer
   under RLS.
5. **`fetchExistingLearners`** reads the batch's `(id, uli)`, `reconcileWithExisting` matches in
   application code, and the result splits into `toInsert` (`existingId === null`) and `toUpdate`.
6. **`insertLearners`** writes `learners` in one statement, then each new learner's details, then
   **`updateLearners`** touches the matched rows one at a time.
7. **`summariseWrites`** grades from the two steps' saved counts alone.

```mermaid
flowchart TD
  A["importLearnersCsv(batchId, csvText)"] --> B{"isSupabaseConfigured()"}
  B -- no --> U["unconfigured"]
  B -- yes --> C["parseLearnerCsv (pure)"]
  C -- empty, missing-columns or multiple-batches --> V["validation-failed"]
  C -- ok --> D["validateRows (pure)"]
  D -- no row survives --> V
  D -- some survive, rest rejected --> E["createSupabaseServerClient, fetchBatchTenant (RLS)"]
  E -- miss --> X["sync-failed"]
  E -- ok --> F["fetchExistingLearners"]
  F -- error --> X
  F -- ok --> G["reconcileWithExisting, split toInsert and toUpdate"]
  G --> H["insertLearners: insert, then details"]
  H -- error --> S["summariseWrites"]
  H -- ok --> I["updateLearners, one call per row"]
  I --> S
  S --> R["ok, partial or sync-failed"]
  A -.->|catch| X
```

Two ordering facts are load-bearing. An insert failure skips the update step entirely: the update
step is handed a literal `{ saved: 0, error: null }` rather than the failed result, so a broken
insert never also half-applies updates and the insert's error is the one reported. And an update
row's `saved` increments only after its learner statement **and** its details upsert both succeed, so
a `partial` update count always means fully-applied rows.

`summariseWrites` grades `ok` when neither step carries an error, `sync-failed` when the two saved
counts sum to zero, and `partial` with the real counts and the raw error in between.

## The result kinds, and what a caller owes each one

`LearnerImportSnapshot` is a closed five-way union and it is the contract any future action or
screen must satisfy. Only `ok` and `partial` carry counts, `skipped` and a per-row
`rowNumber`/`uli`/`reason`; the other three are terminal.

| `status` | meaning | what the caller must do |
| --- | --- | --- |
| `unconfigured` | no Supabase env | disable the importer; do **not** render an empty result ([rule 19](../../RULES.md#L63-L68) bars fabricated data) |
| `validation-failed` | nothing reached the database | list every `errors` string verbatim — they are `Row N: <reason>` and already actionable |
| `sync-failed` | nothing saved | surface the sync-failed banner, which rule 19 requires and which an "empty first" guard clause would swallow |
| `partial` | some rows saved, the rest are not, forever | state saved-vs-not explicitly and list `skipped`; offer no "undo" — there is none |
| `ok` | all valid rows applied | still render `skipped`, which may be non-empty |

`partial` is the kind that invites a wrong caller. It is not a failure the user can retry from
scratch: re-importing the file converges (rows match on ULI, details upsert), so the honest
instruction is "fix the rejected rows and import again", not "start over". Treating `partial` as an
error hides real saved rows; treating it as `ok` hides that some never landed.

`partial` has two distinct causes and the counts do not tell them apart. One is a mid-insert detail
failure: once the bulk `learners` insert returns, `saved` is already the whole of `toInsert.length`,
so a failure in the first details upsert reports every new learner as inserted before *any* update
ran. The other is an update-step stop, which leaves the rows after it untouched. An `ok` can likewise
be short of the file: details are only ever written for rows whose cells survived `readDetails`, and
a row rejected by `validateRows` is gone even when its name, ULI and assessment cell were perfect.

## Failure modes and how the pipeline collapses them

Reads are not separately guarded: a failed tenant read, a failed roster read and a thrown error all
collapse to `sync-failed` with whatever message the driver or `catch` produced. The `catch` is a real
one, not decoration — `createSupabaseServerClient` is awaited **inside** the `try`, and its
`accessToken` callback throws `NO_CLERK_TOKEN_MESSAGE` when Clerk issues no session token. That throw
is deliberate ([rule 3](../../RULES.md#L26-L33) forbids a silent `anon` query: RLS would answer zero
rows with no error) and the importer's catch is what converts it into a visible `sync-failed`, so a
signed-out import reads as a sync failure rather than "0 learners". The importer is therefore one of
the callers `lib/supabase/server.ts` documents that conversion for; hoisting the client creation
above the `try` would turn the entire token failure into an unhandled rejection.

Raw database text (table, column, constraint names) reaches the caller inside `sync-failed` and
`partial`; the file carries a `TODO` to map it at the action boundary, which
[rule 6](../../RULES.md#L29-L30) requires and nothing does yet. The audit records the same gap as
latent finding F-27, together with the missing size and row limit on the file itself.

The tenant re-read has a second edge. Nothing checks that the batch belongs to the tenant the caller
is browsing, so a `batchId` from another school the caller can read imports happily into *that*
school. ADR-010 decision 1 states the intent — "the file does not pick the batch", the coordinator
does — and leaves the server check to the normal row security, which is exactly the per-batch read
`fetchBatchTenant` performs; a *cross-school* guard is the part still missing.

`learners` and `learner_details` are written in separate requests, so there is no transaction and no
rollback: `partial` is a real, persistent state and re-importing the same file is the only
convergence path. ADR-010 decision 3 is the fix already decided and not yet built — everything in one
database function, the pattern `create_batches_from_ntp` set.

## The parser boundary, and what a malformed row does

`domain/csv.ts` is a hand-rolled RFC 4180 scanner: a character loop with a quote-state flag, `""`
unescaped to `"`, `\r` swallowed, `\n` ending the row, a trailing unterminated cell flushed, and
all-empty rows filtered out. It is deliberately dependency-free, and it lives in `domain/` because
[rule 14](../../RULES.md#L52-L53) keeps `domain/` pure — so the parser sits beside validation, not in
`data/`.

That boundary is why **the scanner must never be reimplemented with `split(',')`**: embedded commas,
embedded newlines and doubled quotes inside a quoted cell all survive the character loop and would
shred under a split. A name written `"Dela Cruz, Maria"` is the everyday case, not a contrived one.
The scanner is the only quoting defence in the import; a cell holding a leading `=` or `+` is carried
through verbatim, so whether it opens as a formula in a spreadsheet is decided downstream, not here.

`rowsToRecords` keys each row by trimmed, lowercased header. `HEADER_ALIASES` then canonicalises a
small fixed set before lookup (`surname` → `last name`, `ext.` → `extension name`, `assessment
results` → `assessment result`), so `parseLearnerCsv` can build a record keyed by canonical name
before reading any field. Two consequences: lookup is case-insensitive, and where the T2MIS sheet
repeats "Municipality City" and "Province" for provider and learner, the **later — learner — cell
wins** the key. Provider columns are therefore lost to the import, which is correct because an
import targets a batch the user already chose. Because a repeat silently overwrites, the learner
half of the sheet must stay to the right of the provider half.

Aliasing also binds the export. `tests/unit/t2mis.test.ts` builds a *regex-escaped* quoted row from
`buildT2misRows`, and the round trip (export a row → re-import it → the same learner and detail
values come back) is only possible because `T2MIS_COLUMNS` and `DETAIL_COLUMNS` spell the headers
identically and `parseT2misDate` accepts ISO as well as `MM/DD/YYYY`. What the export does *not*
guarantee is comma-quoting: `modules/reports/domain/xlsx.ts` is the workbook writer, so a
comma-bearing cell survives a spreadsheet but would shred if a sheet were saved as bare CSV. A new
sheet header must be added on both sides in the same spelling, or the round-trip cases are what catch
it.

## Two accepted shapes, one narrow write

The parser accepts both the narrow roster CSV (`Last Name`, `First Name`, `ULI`, `Assessment
Result`) and a T2MIS "terminal" sheet. The second shape is far wider than the write, and the split
is deliberate:

- **`learners` write** — a fixed identity literal only, built explicitly rather than spread, so no
  sheet column can leak in: `learner_no`, the four name columns, `assessment_result` (plus `uli`,
  `tenant_id`, `batch_id` on insert). The update literal carries the same set without the keys.
- **`learner_details` write** — the 23 personal/training/employment cells named in `DETAIL_COLUMNS`,
  typed as a `Partial` so only filled cells are carried. Provider and qualification columns (Region,
  CTPR, Delivery Mode, …) are dropped entirely.

`readDetails` maps cell by cell, and only a filled, successfully read cell ever lands in `details`:
a date that `parseT2misDate` cannot read and a `sex` outside the `Male`/`Female` aliases push a
`problems` entry and store nothing, and `details.sex` is set on a match. So a row can be **accepted**
with individual detail cells missing, and both halves are passed through unchanged thereafter — a
`text` column stores whatever the cell said, and a bare four-digit string in a date column reaches
the `date` column as-is. A `date` cell the database rejects fails its details upsert without failing
a dates-are-unreadable validation first.

Because the details object is a `Partial`, a names-only file never touches `learner_details` at all:
`writeDetails` returns before the query on an empty object. The upsert is single-object with
`onConflict: 'learner_id'`, and `learner_id` is that table's primary key, so it updates just the
columns it carries and a sparser re-import never blanks earlier details.

Row fields are read into a draft (`ParsedLearnerRow`) and only mapped into insert/update shapes at
the query site. The split is not cosmetic: `learner_details` needs its own readers, and RLS filters
rows, not columns, so on `learners` a trainer's `can_read_batch` read would put contact details,
birth dates and salary ranges one API call away. The details table is office-read — `admin`,
`coordinator`, `viewer`, trainers deliberately absent — and `can_manage_tenant` to write; the policy
argument is [the data model](../architecture/data-model-and-rls.md)'s topic.

## Why reconciliation is application-side on ULI

`reconcileWithExisting` matches each valid row against the batch's existing ULIs and returns
`existingId: null` for inserts, an id for updates.

ULI is the *permanent learner key* ([ADR-001](../../docs/adr/ADR-001-billing-and-domain-model.md)
Q1): uniqueness is by value, not by shared row, so the same person at two schools is two
tenant-scoped rows sharing one ULI, and reconciling inside one batch keeps the second school from
colliding with the first. It is also why a row without a ULI is rejected outright — such a row could
never be reconciled on a re-import.

The match is a `Map` lookup, not a database upsert, because **no unique index exists on the shape
supabase-js `onConflict` would target**. `learner_no` is optional and absent from most source
reports, so the base table's `unique (tenant_id, batch_id, learner_no)` is unusable (and would trip
on repeated nulls if it were). The ULI index migration `20261111120000` adds
(`learners_tenant_batch_uli_key` on `(tenant_id, batch_id, uli)`) is **partial** (`where uli is not
null`), which disqualifies it as an `ON CONFLICT` target — and the separate `learners_uli_idx` is not
unique either.

So ULI is what makes a re-import idempotent rather than duplicative, and three invariants hold
together:

- Reconciliation is **inside one batch**, so the same ULI at another school inserts rather than
  colliding.
- The **in-file duplicate rejection** keeps one write from ever carrying the same ULI twice, and so
  from tripping that partial index.
- ULI is **required per row** (shape-checked against `ULI_PATTERN`, a soft pattern, not TESDA's
  algorithm).

A unique index plus an in-memory seen-set is still check-then-act: two concurrent imports into one
batch can both pass `reconcileWithExisting` and race into the index, and a file carrying two
real-world spellings of one ULI survives validation, so the insert is where a `23505` would first
appear. `reconcileWithExisting` also builds its `Map` from `existing.filter((l) => l.uli)`, so a
**null-ULI** learner already in the batch can never be matched and a re-import inserts a second copy
— the column is nullable and the index partial, so such rows are legal even in the base table. The
import's own ULI requirement protects only the files it handles, never the batch it lands in.

Updating `learners` one call at a time is a deliberate scale deferral — supabase-js has no bulk
per-row update — written for a single batch's roster.

**A matched row is updated, not skipped.** ADR-001 T2 says a re-import is an additive merge with
"existing skipped, nothing ever deleted"; the shipped reconciler refreshes the matched row's identity
and assessment columns instead. Since the update literal omits `uli`, `tenant_id`, `batch_id` and
`is_active`, that set is fixed and nothing is ever removed (T2's "nothing deleted" holds literally),
and a blank assessment cell on an unmatched insert is the only way this pipeline creates a `pending`
row.

## One batch per file

The import takes a `batchId` and files every row under it, with no per-row batch routing. A
whole-school T2MIS export would therefore be mis-filed whole, so a file whose `training calendar
code` — or, failing that, `qualification program title` — carries **more than one distinct non-blank
value** is rejected as `multiple-batches`, naming the values. The check runs before row parsing and
short-circuits on the first key with a conflict; splitting the sheet is the operator's job, matching
the file's lack of a reliable batch key. (ADR-001 R2/S1 describe a single-file commit and a parse →
enrich → commit wizard with preview; what ships is the narrow single-batch, batch-already-chosen
form.)

[ADR-010](../../docs/adr/ADR-010-roster-csv-import-into-ntp-batches.md) is the accepted decision this
section rests on, and it supersedes ADR-001 R2/S1/T2; reading it whole is worth more than any
summary here. Three of its five decisions still post-date the code: over-slot rows should warn in a
preview rather than block, the save should be all-or-nothing in one database function (a half-saved
roster being "hard to understand and hard to undo"), and an existing ULI should be *skipped* and
listed. The skip retires the update path above — from then on a re-import no longer refreshes
corrected names or assessment results, which is why the ADR's own "Open" item (a separate path for
editing a scholar's assessment after import) is the next design, not a detail. What already matches
is only the targeting rule: the batch is chosen up front, one per NTP line, and the server checks it
through RLS.

## Scope boundary

This is an **internal working copy**, not an integration: `learners` + `learner_details` only. It
does not create batches, link `tenant_qualifications`, write documents, evidence or `activity_log`,
and it never deletes. There is no preview step, so ADR-001 T2's mandatory preview and S1's enrich
step are not built, and none of the reconciliation logic runs before bytes hit the database.
[RULES.md rule 27](../../RULES.md#L88-L89) applies to whatever copy the modal grows: the file is a
working layer, and TESDA's own SIS/T2MIS/BSRS stay authoritative.

## What is tested and what is not

`tests/unit/learner-import.test.ts` is the import's test file and covers only parse, validate,
reconcile and `summariseWrites`. Concretely it asserts the scanner (plain, quoted-with-escaped-quotes,
no trailing newline), header keying, `empty`, `missing-columns`, blank→`pending`, name and ULI
rejection, duplicate rejection, the ULI match marking an update, and an `ok`/`partial`/`sync-failed`
grading from counts. Look at what it *imports*: `parseCsvRows`, `rowsToRecords`, `parseLearnerCsv`,
`validateRows`, `reconcileWithExisting` and `summariseWrites` — **nothing from the I/O half**.

`summariseWrites` is handed `{ saved, error }` literals and never sees a client, so its cases pin the
grading rule, not the pipeline. `tests/unit/t2mis.test.ts` owns the import cases nothing else covers
— multi-batch rejection, the unrecognised assessment result, and the bad date/sex **reasons** (it
asserts the `; `-joined `problems` text, so it is also the one place the whole-row rejection is
pinned) — plus the round trip that proves the shared header contract. A third, quieter import is
`tests/unit/learner-import.test.ts` reaching into `data/` for `summariseWrites`, a deliberate
exception to [rule 8](../../RULES.md#L42-L43) (only `app/` may import another module's `data/`).

**`importLearnersCsv` has never executed**, so every policy, FK or constraint failure would surface
for the first time in production. The honest reading is that the pure rules are well covered and the
I/O path is not: a green suite means "the rules work", never "import works". `tests/unit/rqm.test.ts`
is the local precedent for how cheap the write half is to cover — it mocks `@/lib/supabase/server`
with a chainable query builder plus `isSupabaseConfigured`, exactly the seam this file needs.

## Constraints on a change here

- **Wire the modal before widening the write path.** The missing pieces are a caller action (a file
  input, bytes to text, a batch, `importLearnersCsv(batchId, text)`, an `unconfigured` disable, and a
  renderer for each of the five result kinds) and somewhere to mount it from that knows a batch.
  Nothing changes in `data/` for this. The Server Action seam is
  `app/(dashboard)/t/[tenantCode]/actions.ts`, which today holds `setBatchRqmCodeAction`: it validates
  through domain code, writes through a module's `data/`, returns a discriminated state and never
  throws — the shape an `importLearnersAction` should copy, and it sits in `app/` because an action
  composes several modules' data layers that may not import each other ([rule 7](../../RULES.md#L39-L40)).
  The soundest way to supply the batch is to move the importer's entry point onto a batch surface —
  exactly what [ADR-010](../../docs/adr/ADR-010-roster-csv-import-into-ntp-batches.md) decides;
  importing from a global overlay leaves the user picking a batch blind.
- **Satisfy [rule 24](../../RULES.md#L81-L83)** when the modal becomes a real screen: loading, empty,
  no-results, error/sync-failed, permission-denied and stale-data are all six required states, and
  `unconfigured` must disable the importer rather than render an empty result.
- **Map the raw error text** to user copy at the action boundary ([rule 6](../../RULES.md#L29-L30))
  before a human sees it — including `NO_CLERK_TOKEN_MESSAGE`, which is legible to a developer and
  not to an office user.
- **Never add a destructive mode.** "Nothing ever deleted" (ADR-001 T2) holds only because the update
  literal omits the keys; any per-row delete or full-replace would break attendance and document
  history that hangs off `learners.id`. Note that ADR-010 replaces even the update with a skip, so
  the identity columns stop being refreshed on a re-import once the code catches up.
- **Keep hooks out of `domain/`** ([rule 14](../../RULES.md#L52-L53)) and keep `data/` the only
  Supabase layer ([rule 10](../../RULES.md#L44-L45)). New columns land in `learner_details` and
  `DETAIL_COLUMNS`, never on the fixed `learners` literal, or a names-only re-import starts blanking
  data.
- **Two import directions, one surface.** `import-export` is in the eslint `domains` list, so `data/`
  is private to every other module and `domain/` (with `ui/`) is the surface. The lone aging
  exception is `tests/unit/learner-import.test.ts`'s `summariseWrites` import; a real UI action in
  `app/` is what the rule-7/rule-8 direction is for.
- **Adding a column means a migration first**, then `lib/supabase/database.types.ts`, then the parser
  map ([rule 20](../../RULES.md#L69-L71)). The schema this depends on (migration `20261111120000`) is
  **APPLIED**; coded values are plain `text` with no `CHECK` on purpose — except `sex`, which the
  migration does constrain to `'Male'`/`'Female'` and the parser normalises toward through
  `SEX_ALIASES`. A new coded column with a `CHECK` needs its matching alias map here, or accepted rows
  start failing the insert.
- **A header change is a two-sided change.** It belongs in `DETAIL_COLUMNS` *and* `T2MIS_COLUMNS`,
  spelled identically, or `tests/unit/t2mis.test.ts`'s header and round-trip cases are what catch you.
  Do not tidy `'Province '`'s trailing space or the duplicated "Municipality City" — both are TESDA's.
- **Copy obeys [rule 27](../../RULES.md#L88-L89)**: never imply TESDA approval or submission, and
  never call the produced sheet a submitted report.
