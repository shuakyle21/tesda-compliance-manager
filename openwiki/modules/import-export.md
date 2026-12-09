---
type: module
title: Import-Export — CSV Parsing, ULI Reconciliation and the T2MIS Layout
description: The import-export module's pure domain layer (RFC 4180 scanner, header aliasing, row validation, ULI-keyed reconciliation), the write pipeline behind it, the T2MIS column layout the export builds from, and the honest limits — a typechecked but never-executed import write path behind an unwired modal.
tags: [import-export, csv, learner-intake, reconciliation, uli, write-path, validation, fr-10]
sources:
  - id: openwiki-source-ce194fb513f902915fafa99b
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/actions.ts
  - id: openwiki-source-6c5e30490a0c4602d7931405
    resource: repo://docs/adr/ADR-001-billing-and-domain-model.md
  - id: openwiki-source-bac9ca9767a57004b7fbd175
    resource: repo://lib/supabase/database.types.ts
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
  - id: openwiki-source-0a5743f3b49f658216da5228
    resource: repo://tests/unit/sidebar.test.ts
  - id: openwiki-source-9643403557bfc8e75aa7f9e4
    resource: repo://tests/unit/t2mis.test.ts
---

# Import and Export

This module holds both halves of FR-10 that are not a report screen. **Export** is real and live:
[reports](reports-and-t2mis-export.md) consumes the `T2MIS_COLUMNS` layout from `domain/t2mis.ts`
and writes the workbook, and `modules/batches/data/learners.ts` imports `ageOn` from the same file
to derive age. **Import** is the mirror image: a complete, pure domain layer — scanner, header
aliasing, validation, reconciliation — and a `data/` pipeline. Land its caller through a Server
Action — [module boundaries and the data pattern](../architecture/module-boundaries-and-data-pattern.md)
explains why `app/` owns that seam.

**Status, stated plainly.** `ui/ImportCsvModal.tsx` is the module's only UI file and it is still a
static refusal: no file input, no column list, no preview, no result summary, no `unconfigured`
branch in it. Nothing outside the module's own test imports `importLearnersCsv` — the export's
triggers live in `modules/reports/ui/ReportView.tsx`, the import's Server Action does not exist —
and no write has ever run against tenant data, so the write path is typechecked only. The module's
own `README.md` is the authority for what is outstanding: its Planned list names `TES-49` (wire the
modal) and the export triggers, though its Scope paragraph still describes a `learners`-only
import, which is stale — the code writes `learner_details` too.

Because `domain/` is where nearly all the substance lives, [rule 14](../../RULES.md) governs the
module's shape: business rules stay pure there (rule 14 is **[review]**, so nothing mechanical
enforces it), while the export keeps its DOM/Blob work in `modules/reports/ui/` and the import keeps
its Supabase work in `data/`. Rule 14 is also the only reason the parser sits in `domain/` rather
than beside the queries — see [the parser boundary](#the-parser-boundary-and-what-a-malformed-row-does).

## The UI half is unfinished

`ImportCsvModal` takes exactly one prop, `onClose`, plus an Escape listener and a click-away scrim
that both call it, and renders an `EmptyState`: "Importing T2MIS or BSRS files isn't available yet."
Nothing in it can reach `importLearnersCsv`, and `tests/unit/sidebar.test.ts` pins that by asserting
the component receives *only* `onClose` and raises no toast — the toast plumbing in `SidebarOverlays`
exists but sits unused for this modal, unlike `SettingsModal`, which gets props and an `onSaved`.

It is reachable, via a path that never names it: `Sidebar.tsx` maps the Operations list entry
`{ label: 'Import records', op: 'import' }` onto `NavRow`'s `onOp`, which closes the drawer, sets
`activeOp`, and lets `SidebarOverlays` render the modal. `resolveOperations` keeps only
`o.op === 'settings'` from the Operations list on a trainer route, so **Import records is
office-only** — the same boundary the learner read policy draws. The caller is `modules/shell`, not
a route. `Sidebar` also suspends its own Escape handling while `activeOp` is set, precisely because
it expects the op modal to own Escape; a rewired modal that stops doing so leaves Escape dead.

## The pipeline, in order

`importLearnersCsv(batchId, csvText)` in `data/learnerImport.ts` is sequential; each stage can end
it. The write plan is `reconcile → split → insert step → update step → summarise`.

1. **`isSupabaseConfigured()` gate** → `{ status: 'unconfigured' }`. Here `unconfigured` means
   *disable the importer*; there is nothing to render.
2. **`parseLearnerCsv`** — pure. `empty`, `missing-columns` and `multiple-batches` each become a
   `validation-failed` with a distinct message before any network call.
3. **`validateRows`** — pure. Surviving rows are the plan; rejects become `RowError`s. If *no* row
   survives, `validation-failed` with one `Row N: <reason>` per row; otherwise the rejects become
   `skipped` and the import continues.
4. **Read the batch's `tenant_id`** off the `batches` row (an RLS-scoped select) rather than
   accepting it as an argument, so a write can never target a tenant the caller could not already
   read ([rule 2](../../RULES.md)).
5. **Read the batch's existing `(id, uli)`**, reconcile in application code, split into `toInsert`
   (`existingId === null`) and `toUpdate`, insert unmatched rows and their details, then update the
   matched rows one at a time.
6. **`summariseWrites`** grades from saved counts alone: `ok` when both steps finish,
   `sync-failed` when nothing saved, `partial` with real counts and the raw error in between.

```mermaid
flowchart TD
  A["importLearnersCsv(batchId, csvText)"] --> B{"isSupabaseConfigured()"}
  B -- no --> U["unconfigured"]
  B -- yes --> C["parseLearnerCsv (pure)"]
  C -- empty, missing-columns or multiple-batches --> V["validation-failed"]
  C -- ok --> D["validateRows (pure)"]
  D -- no row survives --> V
  D -- some survive, rest rejected --> E["select batch tenant_id (RLS)"]
  E --> F["select existing id and uli for the batch"]
  F --> G["reconcileWithExisting, split toInsert and toUpdate"]
  G --> H["insert learners, then their details"]
  H -- error --> S["summariseWrites"]
  H -- ok --> I["update matched learners one at a time"]
  I --> S
  S --> R["ok, partial or sync-failed"]
```

An insert failure skips the update step entirely (`const updated = inserted.error ? { saved: 0,
error: null } : await updateLearners(...)`), so a broken insert never also half-applies
updates; the update step is passed a literal rather than the failed result, so the insert's error is
the one `summariseWrites` reports.

Steps 1–3 and 6 are pure functions, which is why so much of the pipeline is directly unit-tested.
`summariseWrites` is even *exported* from `data/` — the one symbol the I/O file exposes for test —
solely so the grading rule can be exercised without a client. Everything from
`createSupabaseServerClient()` inward is asserted only as types.

### The result kinds, and what a caller owes each one

`LearnerImportSnapshot` is a closed five-way union and it is the contract any future action or
screen must satisfy. Only `ok` and `partial` carry counts, `skipped` and a per-row
`rowNumber`/`uli`/`reason`; the other three are terminal.

| `status` | meaning | what the caller must do |
| --- | --- | --- |
| `unconfigured` | no Supabase env | disable the importer; do **not** render an empty result (rule 19 bars fabricated data) |
| `validation-failed` | nothing reached the database | list every `errors` string verbatim — they are `Row N: <reason>` and already actionable |
| `sync-failed` | nothing saved | surface the sync-failed banner, which rule 19 requires and which an "empty first" guard clause would swallow |
| `partial` | some rows saved, the rest are not, forever | state saved-vs-not explicitly and list `skipped`; offer no "undo" — there is none |
| `ok` | all valid rows applied | still render `skipped`, which may be non-empty |

`partial` is the kind that invites a wrong caller. It is not a failure the user can retry from
scratch: re-importing the file converges (rows match on ULI, details upsert), so the honest
instruction is "fix the rejected rows and import again", not "start over". Treating `partial` as an
error hides real saved rows; treating it as `ok` hides that some never landed.

## The parser boundary, and what a malformed row does

`domain/csv.ts` is a hand-rolled RFC 4180 scanner: a character loop with a quote-state flag, `""`
unescaped to `"`, `\r` swallowed, `\n` ending the row, a trailing unterminated cell flushed, and
all-empty rows filtered out. It is deliberately dependency-free, and it lives in `domain/` because
[rule 14](../../RULES.md) keeps `domain/` pure — so the parser sits beside validation, not in
`data/`.

That boundary is why **the scanner must never be reimplemented with `split(',')`**: embedded commas,
embedded newlines and doubled quotes inside a quoted cell all survive the character loop and would
shred under a split. A name written `"Dela Cruz, Maria"` is the everyday case, not a contrived one.

`rowsToRecords` then keys each row by trimmed, lowercased header, and `normalizeHeader` maps a small
fixed alias table onto canonical names before lookup (so `surname` reaches `last name`, `assessment
results` reaches `assessment result`, `ext.` reaches `extension name`). Two consequences of the
keying: column lookup is case-insensitive, and where the T2MIS sheet repeats "Municipality City" and
"Province" for provider and learner, the **later — learner — cell wins** the record key; the
provider cells are lost to this import, which is correct because an import targets a batch the user
already chose.

Aliasing is a one-way door for the export. An exported T2MIS sheet is quoted cell by cell — header
row included — so the scanner sees every cell as quoted content and its embedding commas and
`Province ` trailing space survive, which is what makes `tests/unit/t2mis.test.ts`'s round-trip case
(export a row → re-import it → the same learner and detail values come back) pass at all. A new
sheet header therefore has to be quoted likewise or the round trip breaks, and a header the alias
table canonicalises differently from the export side silently stops matching its column.

`validateRows` rejects a row at the **first** matching reason, in this fixed order: missing
last/first name → `uli` outside `/^[A-Za-z0-9-]{8,20}$/` → any `problems` collected during parse →
ULI already seen earlier in the file. Two properties of that ordering are load-bearing:

- **An empty or garbage `uli` is always refused** before the duplicate check can run, so the
  seen-set only ever holds well-formed keys. The `uli` on a `SkippedRow` is whatever the cell held
  (or `null`), so the operator can still find the line. `rowNumber` counts the header as row 1 and
  starts at 2, matching a spreadsheet's own numbering.
- **A row is rejected wholesale, never partially.** Any single unreadable cell discards the whole
  row rather than importing a learner with one field silently dropped, and there is no drop-column
  or "ignore errors" mode to reach for. `problems` are joined with `; ` into one reason, so a row
  can fail for several cells at once while still being one rejection; the row number, the ULI and
  every detail can be individually correct and the row still be lost to one bad `Sex` cell.

Three parse-time decisions shape what reaches validation:

- A **blank `Assessment Results` cell becomes `pending`**, but an unrecognised one is refused
  instead — importing `Competnt` as `pending` would quietly understate the batch.
- `readAssessmentResult` returns `'pending'` as its own fallback, so a rejected row's
  `assessmentResult` is never a third, unknown value.
- Cell problems name the source header in the sheet's own words (`Sex "X" is not recognised`,
  `"date of birth" value "31/12/1990" is not a date`) rather than the database column, so the
  reason is actionable against a spreadsheet.

The `invalid` shape of `parseT2misDate` is not a separate error channel: it is one of the `problems`
that rejects the row, so a `MM/DD/YYYY` date that reads as a valid date is accepted even when the
sheet meant `DD/MM/YYYY` — `02/04/1961` becomes 4 February, silently. `31/12/1990` is not an error
at all: the day exceeds 12 and cannot be a month, so it parses as 31 December and the row falls only
on its unrecognised sex. Dates in a TESDA sheet are unambiguous only while the day is above 12.

Rows rejected here become `skipped` in an otherwise-successful `ok`/`partial` result; only a file
where nothing survives is `validation-failed`. So a partly good file still imports — and every row
it rejected is gone from it until someone fixes and re-runs.

## One batch per file

The import takes a `batchId` and files every row under it, with no per-row batch routing. A
whole-school T2MIS export would therefore be mis-filed whole, so a file whose `training calendar
code` — or, failing that, `qualification program title` — carries **more than one distinct value**
is rejected as `multiple-batches`, naming the values. Splitting the sheet is the operator's job.
(ADR-001 R2/T2 describe a richer single-file commit and a mandatory preview; what ships is the
narrow single-batch form, and it shrinks the blast radius of the rules being application-side
rather than a database contract.)

## Two accepted shapes, one narrow write

The parser accepts both the narrow roster CSV (`Last Name`, `First Name`, `ULI`, `Assessment
Result`) and a T2MIS "terminal" sheet saved as CSV. The second shape is far wider than the write,
and the split is deliberate:

- **`learners` write** — a fixed identity literal only, built explicitly rather than spread, so no
  sheet column can leak in: `learner_no`, the four name columns, `assessment_result` (plus `uli`,
  `tenant_id`, `batch_id` on insert). The update literal carries the same column set without the
  keys, which is the literal mechanism behind ADR-001 T2's "nothing ever deleted".
- **`learner_details` write** — the 23 personal/training/employment cells named in
  `DETAIL_COLUMNS`, typed as a `Partial` so only filled cells are carried. Provider and
  qualification columns (Region, CTPR, Delivery Mode, …) are dropped entirely.

Because the details object is a `Partial`, a names-only file never touches `learner_details` at
all: `writeDetails` returns before the query when the object is empty.

Row fields are read into a draft (`ParsedLearnerRow`) and only mapped into insert/update shapes at
the query site. The split is not cosmetic: `learner_details` needs its own readers, and RLS filters
rows, not columns, so on `learners` a trainer's `can_read_batch` read would put contact details,
birth dates and salary ranges one API call away. The details table is office-roles-read and
`can_manage_tenant`-write; the full policy argument is
[the data model](../architecture/data-model-and-rls.md)'s topic.

## The T2MIS layout: one ordered list, two consumers

`domain/t2mis.ts` is this module's other export. `T2MIS_COLUMNS` is an ordered list of
`{ header, value }` pairs — one entry per sheet column, `value` a function of
`{ tenant, batch, scholar }` — and `T2MIS_HEADERS` / `buildT2misRows` are derived from it. The
layout is one source of truth **on purpose**: the export writes it left to right, the import reads
the same header strings back, and `tests/unit/t2mis.test.ts` pins the list against a verbatim copy
of row 1 of the TESDA sheet, so a header added, reordered or retyped on one side fails the other.
The strings are TESDA's including `'Province '` with its trailing space and the two duplicate
"Municipality City" columns — do not tidy them. Import and export are therefore one file format read
in two directions, and the `HEADER_ALIASES` escape hatch (`assessment results` → `assessment result`)
is what lets a roster CSV and an exported sheet both parse.

Three failure modes live in that file and all three lean blank rather than guess: `'Age'` prints
`''` when `ageOn` returned 0 or less (no birth date, or one after the as-of date); the qualification
cells fall back to `''` when the batch has no `tenant_qualifications` link; and `buildT2misRows`
maps `?? ''` over each value, so a tenant the caller has no catalog row for yields blank provider
cells instead of `undefined`. Dates cross the boundary in both directions — `parseT2misDate` in,
`isoToT2misDate` out — and `parseT2misDate` accepts a bare Excel serial only in the 20000–80000
range, so an age or a headcount written into a date cell is rejected instead of read as a date in
1900. `parseT2misDate` also validates calendar reality (`02/30/2026` is `'invalid'`), which is what
lets `readDetails` turn a wild cell into a row `problem` rather than a corrupt `date_of_birth`.

Date parsing, the sex normalisation, and the deliberate absence of `CHECK` on coded values are
sourced here but exercised through the import path; the assembled workbook, its triggers, and the
copy discipline are [reports and T2MIS export](reports-and-t2mis-export.md)'s subject.

## Export-side blind spots the import can trip over

Two asymmetries matter more than the layout itself, because an applied migration makes them real
data rather than hypothetical.

- **`uli` is nullable.** The column is `text` with no `not null`, and the unique index only covers
  `where uli is not null`, so a null-ULI learner is legal and can be multiplied inside a batch —
  and the applied table holds no `(tenant_id, batch_id, learner_no)` constraint to stop it either.
  `reconcileWithExisting` builds its `Map` from `existing.filter((l) => l.uli)`, so a null-ULI row
  can never be matched: a re-import of that learner inserts a second copy rather than updating.
  Because the import refuses a row without a valid ULI and the export writes a blank cell for a
  null one, this bites learners created outside the import far more than imported ones. The
  import's own ULI requirement protects only the files it handles, not the batch it lands in.
- **The export fills absent cells from the batch.** `'Date Started'`, `'Date Finished'` and
  `'Type of Scholarships'` fall back to `batch.trainingStart` / `trainingEnd` / `program`, while
  `parseLearnerCsv` reads only `DETAIL_COLUMNS` headers — and the two dates are not among them — so
  both are dropped on re-import and keep coming from the batch. That is consistent, but it means a
  poster cannot override a learner's start date through an export→import edit.

Both are visible in `modules/batches/data/learners.ts`, which is the read side the export builds
from, and in `tests/unit/t2mis.test.ts`'s fixtures — the null `learner_no` and the batch-level
dates are there, not invented here.

## Why reconciliation is application-side on ULI

`reconcileWithExisting` matches each valid row against the batch's existing ULIs and returns
`existingId: null` for inserts, an id for updates. It is a `Map` lookup, not a database upsert,
because **no index exists that supabase-js `onConflict` could target**. `learner_no` is optional and
absent from most source reports; the ULI index migration `20261111120000` adds
(`learners_tenant_batch_uli_key` on `(tenant_id, batch_id, uli)`) is **partial** (`where uli is not
null`), which disqualifies it as an `ON CONFLICT` target even if it were the intent; and the
separate `learners_uli_idx` is non-unique and equally useless as a conflict target.

So ULI — the permanent learner key, a locked domain fact and ADR-001 Q1 — is what makes a re-import
idempotent rather than duplicative. Three invariants have to hold together:

- Reconciliation is **inside one batch**, so the same ULI at another school inserts rather than
  colliding (ULI uniqueness is by value across tenant-scoped rows, not a shared row).
- The **in-file duplicate rejection** keeps the write from ever tripping that partial index.
- ULI is **required per row**: a row without one could never be reconciled on a re-import.

UNIQUE plus an in-memory seen-set is still check-then-act: two concurrent imports into one batch
can both pass `reconcileWithExisting` and race into the index. Anything keyed off name, row order
or `learner_no` instead reintroduces duplicates. The `ULI_PATTERN` is a soft shape check, not
TESDA's algorithm, so a file carrying two real-world spellings of one ULI survives validation and
the insert is where a `23505` from the partial index would first appear.

Updating `learners` one call at a time is a deliberate scale deferral — supabase-js has no bulk
per-row update — written for a single batch's roster. `saved` increments only once a row's learner
update *and* its details upsert both succeed, so a `partial` count always means fully-applied rows.
One consequence worth naming: `writeDetails` upserts `learner_details` with `onConflict:
'learner_id'`, so an existing details row is *found* by that key — a re-import cannot duplicate it,
in the same way the in-file seen-set cannot duplicate a learner.

**A matched row is updated, not skipped.** ADR-001 T2 says a re-import is an additive merge with
"existing skipped, nothing ever deleted"; the shipped reconciler refreshes the matched row's
identity and assessment columns instead. Since the update literal omits `uli`, `tenant_id` and
`batch_id`, that set is fixed and nothing is ever removed (T2's "nothing deleted" holds literally),
and a blank assessment cell on an unmatched insert is the only way this pipeline creates a
`pending` row — a blank cell alone never clears an existing result.

## Failure modes and what they leave behind

`learners` and `learner_details` are written in **separate requests**, so there is no transaction
and no rollback: `partial` is a real, reachable, persistent state. `writeDetails` runs per row after
its learner row, and a details error stops the loop — rows already saved stay saved. A learner id
that cannot be recovered from the insert's `.select('id, uli')` is reported as a saved learner whose
details could not be linked, which is why the insert step reports before it starts writing details.
The upsert's only real trick is that it is single-object: it updates just the columns it carries, so
a sparser re-import never blanks earlier details. Raw database text (table, column, constraint
names) escapes into `sync-failed` and `partial`; the file carries a `TODO` to map it at the action
boundary, which [rule 6](../../RULES.md) requires and nothing does yet.

Reads are not separately guarded: a failed tenant read, a failed roster read and a thrown error all
collapse to `sync-failed` with whatever message the driver or the `catch` produced. A batch the
caller cannot see yields "Batch not found or not accessible." — a not-found and a not-permitted case
are indistinguishable to the caller, which is the honest answer given RLS.

An insert into an empty batch fails to `sync-failed`; an insert batch that fails *after* its select
returns can still be `partial` with zero saved, because `saved` is already `toInsert.length` by
then. That edge is the one place a caller sees `partial` with nothing actually saved — worth
handling with the same copy as `sync-failed` rather than inventing a sixth state.

Extension seams the code anticipates: per-row batch routing, mapped error copy, and (from the file
header) being revisited if the pipeline ever takes multi-thousand-row files.

## Scope boundary

This is an **internal working copy**, not an integration: `learners` + `learner_details` only. It
does not create batches, link `tenant_qualifications`, write documents, evidence or `activity_log`,
and it never deletes. There is no preview step, so the PRD's mandatory preview (ADR-001 T2) is not
built, and none of the reconciliation logic — match on ULI, additive merge — runs before bytes hit
the database.

## What is tested and what is not

`tests/unit/learner-import.test.ts` asserts the parser (plain, quoted-with-escaped-quotes, no
trailing newline), header keying, `empty`, `missing-columns`, blank→`pending`, every row rejection
reason, the second-occurrence duplicate rule and the ULI match marking an update. It also asserts an
`ok`/`partial`/`sync-failed` grading from counts, but that does not reach the write:
`summariseWrites` is handed `{ saved, error }` literals and never sees a client. Note what the file
*imports*: `parseCsvRows`, `rowsToRecords`, `parseLearnerCsv`, `validateRows`,
`reconcileWithExisting` and `summariseWrites` — nothing from the I/O half.
**`importLearnersCsv` has never executed**: no Supabase env exists in this environment.

The same rule that keeps the scanner in `domain/` puts the anti-regression coverage in the export
suite: `tests/unit/t2mis.test.ts` holds the 48-header check, the date-serial bounds, and the
export→import round trip, and it also owns the two import cases nothing else covers — multi-batch
rejection and the `Competnt`-style unrecognised assessment result. So the honest reading is not
"the import is untested" but "the import's pure rules are all tested, in the file next door, exactly
as long as the two halves share a header contract."

That contract is also why a green suite reads as "the rules work", not "import works". Every
policy, FK or constraint failure would surface for the first time in production. Do not describe
the write path as verified.

## Constraints on a change here

- **Wire the modal before widening the write path.** The missing piece is a caller action: a file
  input, bytes to text, `importLearnersCsv(batchId, text)`, an `unconfigured` disable, and a
  renderer for each of the five result kinds above. Nothing changes in `data/` for this — the
  Server Action seam is `app/(dashboard)/t/[tenantCode]/actions.ts`, which today holds
  `setBatchRqmCodeAction`: it resolves the route scope and role first, validates through domain
  code, writes through a module's `data/`, returns a discriminated state and never throws, which is
  the shape an `importLearnersAction` should copy, and it sits in `app/` because an action composes
  several modules' data layers that may not import each other ([rule 7](../../RULES.md), lint-
  enforced). Easiest first cut: `SidebarOverlays` already holds the resolved `tenant`, so the
  action can resolve the target batches from it.
- **Pick the batch deliberately.** The batch is not resolved anywhere today — the modal opens from a
  global sidebar with no batch context, so the wiring also has to choose one. `SidebarOverlays`'
  toast plumbing (`useState<ToastData>`) already sits there for `SettingsModal`'s `onSaved`; the
  import can borrow it, which means `tests/unit/sidebar.test.ts`'s "passes only `onClose`"
  assertion has to change in the same edit.
- **Satisfy [rule 24](../../RULES.md)** when the modal becomes a real screen: loading, empty,
  no-results, error/sync-failed, permission-denied and stale-data are all six required states, and
  `unconfigured` must disable the importer rather than render an empty result.
- **Map the raw error text** to user copy at the action boundary ([rule 6](../../RULES.md)) before
  a human sees it.
- **Never add a destructive mode.** "Nothing ever deleted" (ADR-001 T2) is currently literal and
  holds only because the update literal omits the keys; any per-row delete or full-replace would
  break attendance and document history that hangs off `learners.id`.
- **Keep hooks out of `domain/`** ([rule 14](../../RULES.md)) and keep `data/` the only Supabase
  layer ([rule 10](../../RULES.md), lint-enforced). New columns land in `learner_details` and
  `DETAIL_COLUMNS`, never on the fixed `learners` literal, or a names-only re-import starts blanking
  data.
- **Adding a column means a migration first**, then `lib/supabase/database.types.ts`, then the
  parser map ([rule 20](../../RULES.md)). The schema this depends on (migration `20261111120000`)
  is **APPLIED**; coded values are plain `text` with no `CHECK` on purpose, since a wrong value
  list would reject rows T2MIS accepts (`sex` is the one exception, `check (sex in ('Male',
  'Female'))`, which is why `SEX_ALIASES` normalises before the write).
- **A header change is a two-sided change.** It belongs in `DETAIL_COLUMNS` *and* `T2MIS_COLUMNS`,
  spelled identically, or `tests/unit/t2mis.test.ts`'s header and round-trip cases are what catch
  you — which is the point of the shared contract, not an inconvenience to route around.
- Finally, the obvious gap: **there is no test for the I/O half.** Anything added there should bring
  one, and the fixture-less `importLearnersCsv` should be the first client a test doubles.