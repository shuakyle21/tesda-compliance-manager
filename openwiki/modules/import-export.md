---
type: module
title: Import-Export — CSV Parsing, ULI Reconciliation and the Write Pipeline
description: The import-export module's pure domain layer (RFC 4180 scanner, header aliasing, row validation, ULI-keyed reconciliation), its I/O half's stage ordering and failure conversions, and the header contract the T2MIS export shares with the importer — with the untested I/O boundary stated plainly.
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
  - id: openwiki-source-ded9051d7a8b9e1e5d0e2c6f
    resource: repo://lib/supabase/server.ts
  - id: openwiki-source-2b1d2e6c87bc1a8bd7a55d1b
    resource: repo://tests/unit/supabase-server.test.ts
verified:
  - by: openwiki/0.9.0
    at: 2026-12-11T03:35:17.637Z
---

# Import and Export

This page owns the **learner import pipeline** — the CSV scanner, header mapping, row validation,
ULI reconciliation and the write stages behind `importLearnersCsv`. The workbook export's triggers
and assembled sheet are [reports and T2MIS export](reports-and-t2mis-export.md)'s subject; here the
export appears only where its header strings are the import's contract.

**Status in one line.** Every pure rule is written and tested; **the I/O half has never run.**
`data/learnerImport.ts` is typechecked only — no Supabase env exists in this environment — and
nothing in `app/` calls `importLearnersCsv`: the sidebar renders `ImportCsvModal` with a single
`onClose` prop and the modal still says importing is unavailable (TES-49). The module's own
`README.md` is the authority for what is outstanding: its Planned list names `TES-49` (wire the
modal) and the export triggers, though its Scope paragraph still says the pipeline imports the
`learners` column set only — stale, since the code writes `learner_details` too.

The import owns all of the module's correctness surface: quoting safety, header aliasing, ULI shape
and duplicate handling are each decided in the pure layer described below, and the export deliberately reuses that layer's
header contract rather than re-deriving it. [Rule 14](../../RULES.md) governs the shape: `domain/` holds the rules and
nothing else, which is why the scanner sits beside the validator instead of next to the queries.

## Entrypoint, and the UI that cannot reach it

The single entrypoint is `importLearnersCsv(batchId, csvText)`, exported from `data/` together with
`summariseWrites` — the one other symbol the I/O file exposes, and exposed only so its grading rule
can be exercised against literals ([rule 19](../../RULES.md) is the behaviour it encodes).

`ui/ImportCsvModal.tsx` is the module's only UI file and is still a static refusal: it takes exactly
one prop, `onClose`, plus an Escape listener and a click-away scrim, and renders an `EmptyState`
saying importing is not available. Nothing in it can reach the pipeline — no file input, no column
list, no preview, no result renderer, no `unconfigured` branch. `tests/unit/sidebar.test.ts` pins
that by asserting the component receives *only* `onClose` and raises no toast, so the first wiring
edit has to change that assertion too.

It is reachable only by a path that never names it: `Sidebar.tsx` maps the Operations list entry
`{ label: 'Import records', op: 'import' }` onto `NavRow`'s `onOp`, which closes the drawer, sets
`activeOp`, and lets `SidebarOverlays` render the modal. `resolveOperations` filters that list to
`o.op === 'settings'` on a trainer route, so **Import records is office-only**. `Sidebar` also
suspends its own Escape handling while `activeOp` is set, precisely because it expects the op modal
to own Escape — a rewired modal that stops doing so leaves Escape dead.

## The pipeline, in order

The stages run in this fixed order; each can end the run. The plan is `parse → validate → read
tenant → read existing → reconcile → split → insert step → update step → summarise`, all inside one
`try`.

1. **`isSupabaseConfigured()` gate** → `{ status: 'unconfigured' }`. Here the kind means *disable the
   importer*; there is nothing to render.
2. **`parseLearnerCsv`** — pure. `empty`, `missing-columns` and `multiple-batches` each become a
   `validation-failed` with a distinct message before any network call.
3. **`validateRows`** — pure. Surviving rows are the plan; rejects are `RowError`s. If *no* row
   survives, `validation-failed` with one `Row N: <reason>` per row; otherwise the rejects become
   `skipped` and the run continues.
4. **`fetchBatchTenant`** reads the `batches` row's `tenant_id` through an RLS-scoped select rather
   than accepting it as an argument, so a write can never target a tenant the caller could not
   already read ([rule 2](../../RULES.md)). A miss yields
   `sync-failed` "Batch not found or not accessible." — not-found and not-permitted are
   indistinguishable, which is the honest answer under RLS.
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
  D -- some survive, rest rejected --> E["fetchBatchTenant (RLS)"]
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

Two ordering facts are load-bearing. An insert failure skips the update step entirely, so a broken
insert never also half-applies updates — the update step is passed a literal `{ saved: 0, error:
null }` rather than the failed result, so the insert's error is the one reported. And a row's `saved`
increments only after its learner statement **and** its details upsert both succeed, so a `partial`
count always means fully-applied rows.

`summariseWrites` grades `ok` when neither step carries an error, `sync-failed` when the two saved
counts sum to zero, and `partial` with the real counts and the raw error in between.

## The result kinds, and what a caller owes each one

`LearnerImportSnapshot` is a closed five-way union and it is the contract any future action or
screen must satisfy. Only `ok` and `partial` carry counts, `skipped` and a per-row
`rowNumber`/`uli`/`reason`; the other three are terminal.

| `status` | meaning | what the caller must do |
| --- | --- | --- |
| `unconfigured` | no Supabase env | disable the importer; do **not** render an empty result ([rule 19](../../RULES.md) bars fabricated data) |
| `validation-failed` | nothing reached the database | list every `errors` string verbatim — they are `Row N: <reason>` and already actionable |
| `sync-failed` | nothing saved | surface the sync-failed banner, which rule 19 requires and which an "empty first" guard clause would swallow |
| `partial` | some rows saved, the rest are not, forever | state saved-vs-not explicitly and list `skipped`; offer no "undo" — there is none |
| `ok` | all valid rows applied | still render `skipped`, which may be non-empty |

`partial` is the kind that invites a wrong caller. It is not a failure the user can retry from
scratch: re-importing the file converges (rows match on ULI, details upsert), so the honest
instruction is "fix the rejected rows and import again", not "start over". Treating `partial` as an
error hides real saved rows; treating it as `ok` hides that some never landed.

## Failure modes and how the pipeline collapses them

Reads are not separately guarded: a failed tenant read, a failed roster read and a thrown error all
collapse to `sync-failed` with whatever message the driver or `catch` produced. The `catch` is a
real one, not decoration — `createSupabaseServerClient` is awaited **inside** the `try`, and its
`accessToken` callback throws `NO_CLERK_TOKEN_MESSAGE` when Clerk issues no session token. That
throw is deliberate ([rule 3](../../RULES.md) forbids a silent `anon` query: RLS would answer zero
rows with no error) and the importer's catch is what converts it into a visible `sync-failed`, so a
signed-out import reads as a sync failure rather than "0 learners". The importer is therefore one of
the callers `lib/supabase/server.ts` documents that conversion for; hoisting the client creation
above the `try` would turn the entire token failure into an unhandled rejection.

Raw database text (table, column, constraint names) reaches the caller inside `sync-failed` and
`partial`; the file carries a `TODO` to map it at the action boundary, which [rule 6](../../RULES.md)
requires and nothing does yet.

The tenant re-read has a second edge. Nothing checks that the batch belongs to the tenant the caller
is browsing, so a `batchId` from another school the caller can read imports happily into *that*
school; the sidebar's resolved `tenant` is not consulted.

Two state edges worth knowing before writing UI copy: an insert into a batch whose rows all matched
nothing fails to `sync-failed`, but an insert step that fails **after** its statement returns is
already `saved = toInsert.length`, so the caller can see `partial` with counts reported for learners
whose details never landed. And because `learners` and `learner_details` are written in separate
requests, there is no transaction and no rollback — `partial` is a real, persistent state, and
re-importing the same file is the only convergence path.

## The parser boundary, and what a malformed row does

`domain/csv.ts` is a hand-rolled RFC 4180 scanner: a character loop with a quote-state flag, `""`
unescaped to `"`, `\r` swallowed, `\n` ending the row, a trailing unterminated cell flushed, and
all-empty rows filtered out. It is deliberately dependency-free, and it lives in `domain/` because
[rule 14](../../RULES.md) keeps `domain/` pure — so the parser sits beside validation, not in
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
import targets a batch the user already chose.

Aliasing is also a one-way door for the export. An exported T2MIS sheet is quoted cell by cell —
header row included — so the scanner sees every cell as quoted content, and its embedded commas and
`'Province '` trailing space survive, which is what lets `tests/unit/t2mis.test.ts`'s round trip
(export a row → re-import it → the same learner and detail values come back) pass at all. A new
sheet header has to be quoted likewise or the round trip breaks, and a header the alias table
canonicalises differently from the export side silently stops matching its column.

`validateRows` rejects a row at the **first** matching reason, in this fixed order: missing
last/first name → `uli` outside `/^[A-Za-z0-9-]{8,20}$/` → any `problems` collected during parse →
ULI already seen earlier in the file. Three properties of that ordering are load-bearing:

- **An empty or garbage `uli` is always refused** before the duplicate check can run, so the
  seen-set only ever holds well-formed keys. The `uli` on a `SkippedRow` is whatever the cell held
  (or `null`), so the operator can still find the line. `rowNumber` counts the header as row 1 and
  starts at 2, matching a spreadsheet's own numbering.
- **A row is rejected wholesale, never partially.** Any single unreadable cell discards the whole
  row rather than importing a learner with one field silently dropped, and there is no drop-column
  or "ignore errors" mode. `problems` are joined with `; `, so a row can fail for several cells at
  once while still being one rejection; name, ULI and every other detail can be individually correct
  and the row still be lost to one bad `Sex` cell.
- **Only the second and later duplicate is rejected**; the first occurrence stays valid and becomes
  the one written. That is what makes in-file ULIs a safe key for pairing inserted ids back to rows.

Three parse-time decisions shape what reaches validation:

- A **blank `Assessment Results` cell becomes `pending`**, but an unrecognised one is refused
  instead — importing `Competnt` as `pending` would quietly understate the batch.
- `readAssessmentResult` returns `'pending'` as its own fallback, so a rejected row's
  `assessmentResult` is never a third, unknown value.
- Cell problems name the source header in the sheet's own words (`Sex "X" is not recognised`,
  `"date of birth" value "31/12/1990" is not a date`) rather than the database column, so the reason
  is actionable against a spreadsheet.

The `invalid` shape of `parseT2misDate` is one of those `problems`, not a separate error channel, so
a `MM/DD/YYYY` date that reads as a valid date is accepted even when the sheet meant `DD/MM/YYYY` —
`02/04/1961` becomes 4 February, silently. `31/12/1990` is correctly 31 December only because the day
exceeds 12; such a row falls solely on its unrecognised sex. Dates in a TESDA sheet are unambiguous
only while the day is above 12.

Rows rejected here become `skipped` in an otherwise-successful result; only a file where nothing
survives is `validation-failed`. A partly good file still imports, and every row it rejected is gone
from it until someone fixes and re-runs.

## One batch per file

The import takes a `batchId` and files every row under it, with no per-row batch routing. A
whole-school T2MIS export would therefore be mis-filed whole, so a file whose `training calendar
code` — or, failing that, `qualification program title` — carries **more than one distinct non-blank
value** is rejected as `multiple-batches`, naming the values. The check runs before row parsing and
short-circuits on the first key with a conflict. Splitting the sheet is the operator's job. (ADR-001
R2/S1 describe a single-file commit and a parse → enrich → commit wizard with preview; what ships is
the narrow single-batch, batch-already-chosen form.)

## Two accepted shapes, one narrow write

The parser accepts both the narrow roster CSV (`Last Name`, `First Name`, `ULI`, `Assessment
Result`) and a T2MIS "terminal" sheet saved as CSV. The second shape is far wider than the write, and
the split is deliberate:

- **`learners` write** — a fixed identity literal only, built explicitly rather than spread, so no
  sheet column can leak in: `learner_no`, the four name columns, `assessment_result` (plus `uli`,
  `tenant_id`, `batch_id` on insert). The update literal carries the same set without the keys.
- **`learner_details` write** — the 23 personal/training/employment cells named in
  `DETAIL_COLUMNS`, typed as a `Partial` so only filled cells are carried. Provider and
  qualification columns (Region, CTPR, Delivery Mode, …) are dropped entirely.

Because the details object is a `Partial`, a names-only file never touches `learner_details` at all:
`writeDetails` returns before the query on an empty object. The upsert is single-object with
`onConflict: 'learner_id'`, so it updates just the columns it carries and a sparser re-import never
blanks earlier details.

Row fields are read into a draft (`ParsedLearnerRow`) and only mapped into insert/update shapes at
the query site. The split is not cosmetic: `learner_details` needs its own readers, and RLS filters
rows, not columns, so on `learners` a trainer's `can_read_batch` read would put contact details,
birth dates and salary ranges one API call away. The details table is `can_manage_tenant` only — the
policy argument is [the data model](../architecture/data-model-and-rls.md)'s topic.

## Why reconciliation is application-side on ULI

`reconcileWithExisting` matches each valid row against the batch's existing ULIs and returns
`existingId: null` for inserts, an id for updates.

It is a `Map` lookup, not a database upsert, because **no index exists that supabase-js `onConflict`
could target**. `learner_no` is optional and absent from most source reports; the ULI index migration
`20261111120000` adds (`learners_tenant_batch_uli_key` on `(tenant_id, batch_id, uli)`) is **partial**
(`where uli is not null`), which disqualifies it as an `ON CONFLICT` target; and the separate
`learners_uli_idx` is non-unique and equally useless as one.

So ULI — a locked domain fact (ADR-001 Q1) — is what makes a re-import idempotent rather than
duplicative. Three invariants hold together:

- Reconciliation is **inside one batch**, so the same ULI at another school inserts rather than
  colliding (ULI uniqueness is by value across tenant-scoped rows, not a shared row).
- The **in-file duplicate rejection** keeps the write from ever tripping that partial index.
- ULI is **required per row**: a row without one could never be reconciled on a re-import.

UNIQUE plus an in-memory seen-set is still check-then-act: two concurrent imports into one batch can
both pass `reconcileWithExisting` and race into the index. `ULI_PATTERN` is a soft shape check, not
TESDA's algorithm, so a file carrying two real-world spellings of one ULI survives validation and the
insert is where a `23505` would first appear. `reconcileWithExisting` also builds its `Map` from
`existing.filter((l) => l.uli)`, so a **null-ULI** learner already in the batch can never be matched
and a re-import inserts a second copy — remember the column is nullable and the index is partial, so
such rows are legal. The import's own ULI requirement protects only the files it handles, never the
batch it lands in.

Updating `learners` one call at a time is a deliberate scale deferral — supabase-js has no bulk
per-row update — written for a single batch's roster.

**A matched row is updated, not skipped.** ADR-001 T2 says a re-import is an additive merge with
"existing skipped, nothing ever deleted"; the shipped reconciler refreshes the matched row's identity
and assessment columns instead. Since the update literal omits `uli`, `tenant_id` and `batch_id`,
that set is fixed and nothing is ever removed (T2's "nothing deleted" holds literally), and a blank
assessment cell on an unmatched insert is the only way this pipeline creates a `pending` row.

## Scope boundary

This is an **internal working copy**, not an integration: `learners` + `learner_details` only. It
does not create batches, link `tenant_qualifications`, write documents, evidence or `activity_log`,
and it never deletes. There is no preview step, so ADR-001 T2's mandatory preview and S1's enrich
step are not built, and none of the reconciliation logic runs before bytes hit the database.

## What is tested and what is not

`tests/unit/learner-import.test.ts` is the import's test file and covers only parse, validate,
reconcile and `summariseWrites`. Concretely it asserts the scanner (plain, quoted-with-escaped-quotes,
no trailing newline), header keying, `empty`, `missing-columns`, blank→`pending`, every row rejection
reason, the second-occurrence duplicate rule, the ULI match marking an update, and an
`ok`/`partial`/`sync-failed` grading from counts. Look at what it *imports*: `parseCsvRows`,
`rowsToRecords`, `parseLearnerCsv`, `validateRows`, `reconcileWithExisting` and `summariseWrites` —
**nothing from the I/O half**.

`summariseWrites` is handed `{ saved, error }` literals and never sees a client, so its cases pin the
grading rule, not the pipeline. `tests/unit/t2mis.test.ts` owns the two import cases nothing else
covers — multi-batch rejection and the unrecognised assessment result — plus the round trip that
proves the shared header contract.

**`importLearnersCsv` has never executed**, so every policy, FK or constraint failure would surface
for the first time in production. The honest reading is that the pure rules are well covered and the
I/O path is not: a green suite means "the rules work", never "import works".

## Constraints on a change here

- **Wire the modal before widening the write path.** The missing piece is a caller action: a file
  input, bytes to text, `importLearnersCsv(batchId, text)`, an `unconfigured` disable, and a renderer
  for each of the five result kinds. Nothing changes in `data/` for this. The Server Action seam is
  `app/(dashboard)/t/[tenantCode]/actions.ts`, which today holds `setBatchRqmCodeAction`: it
  validates through domain code, writes through a module's `data/`, returns a discriminated state
  and never throws — the shape an `importLearnersAction` should copy, and it sits in `app/` because
  an action composes several modules' data layers that may not import each other
  ([rule 7](../../RULES.md)). `SidebarOverlays` already holds the resolved `tenant`, so the action
  can resolve target batches without a new scope fetch — but remember it is never passed to the
  pipeline, so decide deliberately whether the batch must belong to that tenant.
- **Pick the batch deliberately.** The batch is resolved nowhere today; the modal opens from a global
  sidebar with no batch context. `SidebarOverlays`' toast plumbing (`useState<ToastData>`) already
  sits there for `SettingsModal`'s `onSaved` and the import can borrow it — which means
  `tests/unit/sidebar.test.ts`'s "passes only `onClose`" assertion changes in the same edit.
- **Satisfy [rule 24](../../RULES.md)** when the modal becomes a real screen: loading, empty,
  no-results, error/sync-failed, permission-denied and stale-data are all six required states, and
  `unconfigured` must disable the importer rather than render an empty result.
- **Map the raw error text** to user copy at the action boundary ([rule 6](../../RULES.md)) before a
  human sees it — including `NO_CLERK_TOKEN_MESSAGE`, which is legible to a developer and not to an
  office user.
- **Never add a destructive mode.** "Nothing ever deleted" (ADR-001 T2) holds only because the
  update literal omits the keys; any per-row delete or full-replace would break attendance and
  document history that hangs off `learners.id`.
- **Keep hooks out of `domain/`** ([rule 14](../../RULES.md)) and keep `data/` the only Supabase
  layer ([rule 10](../../RULES.md)). New columns land in `learner_details` and `DETAIL_COLUMNS`,
  never on the fixed `learners` literal, or a names-only re-import starts blanking data.
- **Two import directions, one surface.** `import-export` is in the eslint `domains` list, so its
  `domain/` is public and its `data/` is private like any other module's. The aging exception is
  `tests/unit/learner-import.test.ts`, which reaches straight into `data/` for `summariseWrites`; a
  real UI action in `app/` is what the rule-7/rule-8 direction is for.
- **Adding a column means a migration first**, then `lib/supabase/database.types.ts`, then the
  parser map ([rule 20](../../RULES.md)). The schema this depends on (migration `20261111120000`) is
  **APPLIED**; coded values are plain `text` with no `CHECK` on purpose, since a wrong value list
  would reject rows T2MIS accepts.
- **A header change is a two-sided change.** It belongs in `DETAIL_COLUMNS` *and* `T2MIS_COLUMNS`,
  spelled and quoted identically, or `tests/unit/t2mis.test.ts`'s header and round-trip cases are
  what catch you.
- Finally, the obvious gap: **there is no test for the I/O half.** Anything added there should bring
  one, and the fixture-less `importLearnersCsv` should be the first client a test doubles.