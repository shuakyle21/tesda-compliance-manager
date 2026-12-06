---
type: module
title: Import and Export — the CSV Import Pipeline, ULI Reconciliation, and the T2MIS Layout
description: How the CSV import parses, validates and writes learners against ULI as the permanent learner key, every way a file is refused, the partial-accept policy, and the pipeline behind a modal that is still unbuilt.
tags: [import-export, csv, learner-intake, reconciliation, uli, write-path, validation, fr-10]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
---

# Import and Export

This module holds both halves of FR-10 that are not a report screen. **Export** is real and live:
[reports](reports-and-t2mis-export.md) consumes the `T2MIS_COLUMNS` layout from `domain/t2mis.ts`
and writes the workbook, and `modules/batches/data/learners.ts` imports `ageOn` from the same file
to derive age. **Import** is the mirror image: parser, row validation and ULI-keyed reconciliation
in `domain/`, a Supabase write pipeline in `data/` — and, at the end of it, a modal that says the
feature does not exist.

**Status, stated plainly.** `ui/ImportCsvModal.tsx` is the module's only UI file and it is a stub:
one prop (`onClose`), an Escape listener, a click-away scrim, and a fixed `EmptyState` — "Importing
T2MIS or BSRS files isn't available yet." No file input, no column list, no preview, no result
summary, no `unconfigured` branch. Nothing in `app/` calls `importLearnersCsv` — no Server Action
exists for it — and no write has ever run against tenant data, so the write path is typechecked
only. The module `README.md` is the authority for what is outstanding (`TES-49`: wire the modal);
its Scope paragraph still describes a `learners`-only import, which is stale, since the code writes
`learner_details` too. `README.md`'s status table still lists CSV import as **Planned**. A change
here is therefore a change to a pure domain layer two tests half-cover, reachable only once a
caller exists.

## The pipeline, in order

`importLearnersCsv(batchId, csvText)` in `data/learnerImport.ts` is sequential; each stage can end
it. The plan is `parse → validate → reconcile → split → insert step → update step → summarise`:

1. **`isSupabaseConfigured()` gate** → `unconfigured`. Here that means *disable the importer*.
2. **`parseLearnerCsv`** — pure. `empty`, `missing-columns`, `multiple-batches` each become a
   `validation-failed` with a distinct message before any network call.
3. **`validateRows`** — pure. Survivors are the plan, rejects become `RowError`s. If *no* row
   survives, `validation-failed` with one `Row N: <reason>` per row; otherwise rejects become
   `skipped` and the import continues.
4. **Read the batch's `tenant_id`** off the `batches` row (RLS-scoped) rather than accepting it as
   an argument, so a write cannot target a tenant the caller could not already read
   ([rule 2](../../RULES.md)).
5. **Read the batch's existing `(id, uli)`**, reconcile in application code, split into `toInsert`
   and `toUpdate`, insert unmatched rows and their details, then update matches one at a time.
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

The returned `LearnerImportSnapshot` is a discriminated union: the caller switches on `status`, and
only `ok` and `partial` carry counts, `skipped` and a per-row `rowNumber`/`uli`/`reason`.
`rowNumber` counts the header as row 1, so a reason points at the operator's line.

Steps 1–3 and 6 are pure, which is why so much is directly testable. `summariseWrites` is even
*exported* from `data/` — the one symbol that file exposes for test — solely so the grading rule can
run without a client. Everything from `createSupabaseServerClient()` inward is asserted as types
only.

## ULI is the key, and what follows from it

ULI is the permanent learner key (ADR-001 Q1; also a RULES locked domain fact). Every rule below
derives from it: a re-import must **update** a learner rather than duplicate one, so a row is
writable only if it carries a usable ULI, and the match is on ULI and nothing else — not name, row
order or `learner_no`.

`reconcileWithExisting` returns `existingId: null` for inserts, an id for updates. It is a `Map`
lookup, not a database upsert, because **no index exists that supabase-js `onConflict` could
target**: `20261111120000` adds `learners_tenant_batch_uli_key` on `(tenant_id, batch_id, uli)`, but
it is **partial** (`where uli is not null`), which disqualifies it.

Three invariants hold that together: reconciliation is **inside one batch**, so the same ULI at
another school inserts rather than colliding; the **in-file duplicate rejection** is what keeps the
bulk insert off that partial index (the index is the backstop, not the mechanism); and **ULI is
required per row**, or the row could never be reconciled. The pattern is a soft shape check, not
TESDA's algorithm, so two real-world spellings of one ULI survive validation and a `23505` would
first appear at the insert.

A match is an **update, not a skip** — ADR-001 T2 says "existing skipped"; the shipped code
refreshes the matched row's identity and assessment columns instead. The update literal omits
`uli`, `tenant_id` and `batch_id`, so that set is fixed and nothing is ever removed: T2's "nothing
ever deleted" holds literally. Two limits sit outside the rules — `learners.uli` is nullable and
its index covers only non-null values, so a null-ULI learner in the batch can never be matched and
re-import inserts a copy; and check-then-act lets two concurrent imports race into the index. [The
data model](../architecture/data-model-and-rls.md) owns the column and policy detail.

## The parser boundary

`domain/csv.ts` is a hand-rolled RFC 4180 scanner: character loop, quote-state flag, `""`
unescaped, `\r` swallowed, `\n` ending the row, trailing unterminated cell flushed, all-empty rows
dropped. Dependency-free, and in `domain/` because [rule 14](../../RULES.md) keeps that layer pure —
so the scanner sits beside validation, not in `data/`. That is why **it must never be reimplemented
with `split(',')`**: embedded commas, embedded newlines and doubled quotes inside a quoted cell
survive the loop and would shred. A name written `"Dela Cruz, Maria"` is the everyday case.

`rowsToRecords` keys each row by trimmed, lowercased header, and `normalizeHeader` maps a small
fixed alias table before lookup (`surname` → `last name`, `assessment results` → `assessment
result`, `ext.` → `extension name`). Lookup is case-insensitive; where the sheet repeats
"Municipality City" and "Province" for provider and learner the **later — learner — cell wins**, and
the provider cells are lost, correctly, because an import targets a batch already chosen.

Aliasing is a one-way door for the export. An exported sheet is quoted cell by cell — header row
included — so its embedded commas and the `Province ` trailing space survive, which is what makes
`tests/unit/t2mis.test.ts`'s round trip (export a row → re-import it → the same values) pass at
all. A new header must be quoted likewise; a header the alias table canonicalises differently from
the export side silently stops matching its column.

## The validation failure modes

Everything a file can be refused for. All of it is pure and fires before any network call.

**Bad headers.** `last name`, `first name` and `uli` are required; missing ones come back by name
as `Missing required column(s): …`. An `Assessment Result` column may be absent. Only the header
row is consulted, so an unknown header is simply not read.

**Empty files.** No header, or no data rows → `empty`, reported as "The file has no data rows."

**More than one batch.** See [one batch per file](#one-batch-per-file).

**Malformed or missing ULI.** Every row's `uli` is tested against `/^[A-Za-z0-9-]{8,20}$/` and
rejected as "ULI is missing or not a valid format". This runs *before* the duplicate check, so the
seen-set holds only well-formed keys, and the `uli` on a rejected row is whatever the cell held (or
`null`) so the operator can still find the line.

**Duplicate ULI within the file.** The second and each later occurrence is rejected as "Duplicate
ULI within this file"; the first survives. A duplicate *across* batches is not a file error — that
is the ordinary re-import case and becomes an update.

**Missing last or first name.** Rejected as "Missing last name or first name".

**Unreadable cells.** A `Sex` value outside the Male/Female/`m`/`f` aliases, an `MM/DD/YYYY` date
that is unreadable or unreal (`02/30/2026`), and an assessment result outside the alias map all
collect a `problem`; problems are joined with `; ` into one reason.

The order is fixed — names, ULI shape, collected problems, in-file duplicate — and **a row is
rejected at the first match**. Two properties of that are load-bearing: **a row is rejected
wholesale, never partially** (one bad `Sex` discards a row whose ULI and every other detail are
fine; no drop-column, no "ignore errors"), and **cell problems name the source header in the
sheet's own words** (`Sex "X" is not recognised`), not the database column, so the reason is
actionable against a spreadsheet.

On dates: `parseT2misDate` accepts `MM/DD/YYYY`, ISO and a five-digit Excel serial in 20000–80000,
bounding the serial so an age is not read as a date. A `DD/MM/YYYY` cell passes the regex by
accident, so `02/04/1961` becomes 4 February silently; a TESDA sheet is unambiguous only while the
day is above 12. A blank `Assessment Results` cell becomes `pending`, but an unrecognised one is
refused — `Competnt` as `pending` would quietly understate the batch.

**The partial-accept policy.** If at least one row survives, the survivors import and the rejects
are listed as `skipped`; if nothing survives, the file is refused whole as `validation-failed`.
That is the whole policy: no "import anyway", no per-row opt-in, no preview before bytes reach the
database.

## One batch per file

Every row is filed under the single batch ID handed in. A whole-school T2MIS export would be
mis-filed whole, so a file whose `training calendar code` — or, failing that, `qualification program
title` — carries **more than one distinct value** is rejected as `multiple-batches`, naming the
values. Splitting the sheet is the operator's job. (ADR-001 R2/R-S1 describe a richer single-file
commit; what ships is the narrow single-batch form.)

## Two accepted shapes, one narrow write

The parser accepts both the narrow roster CSV (`Last Name`, `First Name`, `ULI`, `Assessment
Result`) and a T2MIS "terminal" sheet as CSV. The second is far wider than the write, deliberately:
the `learners` literal is fixed and built explicitly so no sheet column can leak in (`learner_no`,
the four name columns, `assessment_result`, plus `uli`/`tenant_id`/`batch_id` on insert), while only
the 23 cells named in `DETAIL_COLUMNS` go to `learner_details` as a `Partial`; provider and
qualification columns are dropped. A names-only file therefore never touches `learner_details` —
`writeDetails` returns before the query when the object is empty — and details are upserted on
`learner_id` with a single-object payload, so a sparser re-import never blanks earlier details.

The split is not cosmetic: `learner_details` needs its own readers, and RLS filters rows, not
columns, so on `learners` a trainer's `can_read_batch` read would put contact details, birth dates
and salary ranges one API call away. The details table is `can_manage_tenant` only.

## No transaction, and what a failure leaves behind

The two tables are written in **separate requests**, so there is no transaction and no rollback:
`partial` is real, reachable and persistent. `writeDetails` runs per row after its learner row and
a details error stops the loop — rows already saved stay saved. `updateLearners` is one call per row
(supabase-js has no bulk per-row update) and counts a row saved only once its update *and* its
details upsert succeed, so `partial` counts always mean fully-applied rows. An insert failure skips
the update step entirely, so a broken insert never also half-applies updates.

Reads are not separately guarded: a failed tenant read, a failed roster read and a thrown error all
collapse to `sync-failed` with whatever message the driver or `catch` produced. A batch the caller
cannot see yields "Batch not found or not accessible." — not-found and not-permitted are
indistinguishable, the honest answer given RLS. Raw database text (table, column, constraint names)
escapes into `sync-failed` and `partial`; the file carries a `TODO` to map it at the action
boundary, which [rule 6](../../RULES.md) requires and nothing does yet.

## Scope boundary

An **internal working copy**, not an integration: `learners` + `learner_details` only. It creates no
batches, links no `tenant_qualifications`, writes no documents, evidence or `activity_log`, and
never deletes. A created learner attaches to the batch it was imported into and nothing else —
[batches and lifecycle](batches-and-lifecycle.md) owns what that batch is and the delete-less
update shape the import borrows. Anticipated seams: per-row batch routing, mapped error copy, and
revisiting the per-row update loop if the pipeline ever takes multi-thousand-row files.

## What is tested and what is not

`tests/unit/learner-import.test.ts` asserts the parser (plain, quoted-with-escaped-quotes, no
trailing newline), header keying, `empty`, `missing-columns`, blank→`pending`, every rejection
reason, the second-occurrence duplicate rule and the ULI match marking an update — plus an
`ok`/`partial`/`sync-failed` grading from `{ saved, error }` literals that never reaches a client.
Note what it imports: `parseCsvRows`, `rowsToRecords`, `parseLearnerCsv`, `validateRows`,
`reconcileWithExisting`, `summariseWrites` — nothing from the I/O half.

`tests/unit/t2mis.test.ts` holds the 48-header check, the date-serial bounds, the export→import
round trip and the two import cases nothing else covers (multi-batch rejection, the `Competnt`
result). That does not make the import "untested" — its pure rules are all covered, in the file
next door, exactly as long as the two halves share a header contract.

**`importLearnersCsv` has never executed**: no Supabase env exists here. That is why a green suite
reads as "the rules work", not "import works" — every policy, FK or constraint failure would
surface first in production. Do not describe the write path as verified.

## Constraints on a change here

- **No screen exists, so a change is not finished when the code is.** The missing piece is a
  caller: file input → bytes → `importLearnersCsv(batchId, text)`, an `unconfigured` disable, and a
  renderer for the discriminated result. Nothing in `data/` changes for that. The Server Action
  seam is `app/(dashboard)/t/[tenantCode]/actions.ts`, whose `setBatchRqmCodeAction` validates
  through domain code, writes through a module's `data/`, returns a discriminated state and never
  throws — copy that shape. `sidebar.test.ts` asserts the modal receives only `onClose` and raises
  no toast; that assertion changes in the same edit.
- **Pick the batch deliberately.** Nothing resolves it: the modal opens from a global sidebar with
  no batch context. `resolveOperations` hides the entry on trainer routes, so Import records is
  office-only, matching the `can_manage_tenant` write policies.
- **Satisfy [rule 24](../../RULES.md)** once it is a real screen — all six states — and keep
  `unconfigured` as a disable, not an empty result. **Map the raw error text** at the action
  boundary ([rule 6](../../RULES.md)).
- **Never add a destructive mode.** "Nothing ever deleted" holds only because the update literal
  omits the keys; a per-row delete or full replace would break attendance and document history
  hanging off `learners.id`.
- **A new column is a three-file change and skipping any one silently loses data**: migration,
  then `lib/supabase/database.types.ts`, then `DETAIL_COLUMNS` in `domain/learnerImport.ts` — never
  the fixed `learners` literal, or a names-only re-import starts blanking data
  ([rule 20](../../RULES.md)). The parser reads *every* `DETAIL_COLUMNS` key, so the same edit must
  land a pass case (a filled cell reaches `details`) and a rejection case (an unreadable cell
  rejects the row) in `tests/unit/learner-import.test.ts`. Datum and reason travel together, or the
  column imports as a permanent `problem` on every row.
- **A header change is a two-sided change**: `DETAIL_COLUMNS` *and* `T2MIS_COLUMNS`, spelled
  identically, or `tests/unit/t2mis.test.ts` catches it. Keep whitespace exact — `'Province '` has
  a trailing space and two columns are both "Municipality City".
- **Keep hooks out of `domain/`** ([rule 14](../../RULES.md)); keep `data/` the only Supabase layer
  ([rule 10](../../RULES.md)). **The schema is applied**; coded values are plain `text` with no
  `CHECK` on purpose — do not add one and start rejecting rows TESDA accepts.
- Finally, the obvious gap: **there is no test for the I/O half.** Anything added there should bring
  one, and the fixture-less `importLearnersCsv` should be the first thing a test doubles.