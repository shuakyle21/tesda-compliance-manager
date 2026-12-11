---
type: workflow
title: "Workflow: Document Compliance and Evidence"
description: How a program requirement catalog becomes a counted blocker or a closed billing gate — ADR-004's untracked third class, why measurement and gating answer it oppositely, and the evidence path that is not connected to any screen.
tags: [documents, compliance, evidence, adr-004, workflow, gates, billing-readiness]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-11T11:52:07.506Z
sources:
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-b2197972d3af51fefd258a4a
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/documents/page.tsx
  - id: openwiki-source-377995b97e2edfb728fa1c9e
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/table-view/page.tsx
  - id: openwiki-source-9c4f624af786337110d6df8a
    resource: repo://docs/adr/ADR-004-untracked-document-semantics.md
  - id: openwiki-source-c06996997d123afe275c62d8
    resource: repo://docs/security/FINDINGS.md
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-fa1460427741e716baf8631a
    resource: repo://modules/batches/data/batches.ts
  - id: openwiki-source-9244ced37838980939ffbdc8
    resource: repo://modules/batches/domain/alerts.ts
  - id: openwiki-source-1caf7c8c52bb540019284653
    resource: repo://modules/batches/domain/attention.ts
  - id: openwiki-source-6af3f09918cb46eabe775144
    resource: repo://modules/batches/domain/metrics.ts
  - id: openwiki-source-2cad937ecfecf0d996572e65
    resource: repo://modules/batches/ui/KpiSummary.tsx
  - id: openwiki-source-d21b62c6d3c4c60e842f579f
    resource: repo://modules/batches/ui/ntpPdfText.ts
  - id: openwiki-source-9a24e697708df788c06f44e3
    resource: repo://modules/billing/data/billing.ts
  - id: openwiki-source-24135802ec9b42acc8123951
    resource: repo://modules/billing/domain/packets.ts
  - id: openwiki-source-59b33492a169d8eadf1c8ad1
    resource: repo://modules/billing/domain/readiness.ts
  - id: openwiki-source-fed00d96acb205744511b2bb
    resource: repo://modules/documents/data/documents.ts
  - id: openwiki-source-05b5b2c042bb4f3b47496b1f
    resource: repo://modules/documents/data/evidence.ts
  - id: openwiki-source-764eda3eb972fdc48c5584a5
    resource: repo://modules/documents/domain/compliance.ts
  - id: openwiki-source-be3f0a5796d4e999957e9c91
    resource: repo://modules/documents/domain/evidencePath.ts
  - id: openwiki-source-fddaa3a3b7b0306dccc1c813
    resource: repo://modules/documents/ui/DocumentsView.tsx
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-d9a6154810528b0710445f92
    resource: repo://shared/types.ts
  - id: openwiki-source-a4d15f880d5422e77435eccd
    resource: repo://shared/ui/FilePreviewModal.tsx
  - id: openwiki-source-03656dd9cbbc89345a506c19
    resource: repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql
  - id: openwiki-source-9db8826ef803807be7854211
    resource: repo://supabase/migrations/20260910120000_add_adr001_billing_domain.sql
  - id: openwiki-source-2020074c6fdeab02aae020b7
    resource: repo://tests/unit/batches.test.ts
  - id: openwiki-source-9fbefbe8f4ad257f300bdc09
    resource: repo://tests/unit/billing-readiness.test.ts
  - id: openwiki-source-892600aba8a4baaca4ccc7a9
    resource: repo://tests/unit/doc-blockers.test.ts
  - id: openwiki-source-dcc0272e0da8a35716ea3b26
    resource: repo://tests/unit/doc-compliance.test.ts
  - id: openwiki-source-4029f22d57710f525e978978
    resource: repo://tests/unit/evidence-path.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-11T11:52:07.506Z" }
---

# Workflow: Document Compliance and Evidence

Trace one requirement from the catalog to the one moment it stops costing anything: the document is on
file. A `program_document_requirements` row reaches a batch as a key in `Batch.documents`, and a
requirement whose key never arrives is ADR-004's **untracked** — represented as *absence*, not as a
`DocStatus` member ([D5](../../docs/adr/ADR-004-untracked-document-semantics.md)). Everything on this
page hangs off the single `DocumentRequirement` → `docRecordFor` lookup, because an absent record is the
input the whole regime exists to classify.

The workflow is a classification, not a table shape. Two things break it silently: a surface that folds
untracked into `'missing'`, and a *readiness check that reads an absent record as compliant*. Either
moves a number with no type error and no trace on screen.

```mermaid
flowchart LR
  C[program_document_requirements row] --> M[mapDocumentsMap / mapDocumentRows<br/>backfill MISSING_DOC, overlay rows]
  M --> K{key present?}
  K -->|no| U[untracked: absence]
  K -->|yes| S[record.status<br/>missing / pending / submitted / verified]
  U --> MEAS[measurement: out of numerator<br/>and denominator]
  U --> GATE[gating: not satisfied]
  S --> MEAS
  S --> GATE
  MEAS --> P[pct or null]
  GATE --> B[billingGate shut / PacketDoc draft]
  GATE --> BLK[blocker: reason 'untracked']
```

## Where untracked is produced, and what holds it in place

Both producers of `Batch.documents` backfill first, overlay second: `mapDocumentsMap`
(`modules/batches/data/batches.ts`) and `mapDocumentRows` (`modules/documents/data/documents.ts`)
write `MISSING_DOC` for every key of the batch's *own* catalog, then overwrite with real rows. "No
submitted row" is settled at the data layer ([D1](../../docs/adr/ADR-004-untracked-document-semantics.md)),
so untracked is not a synonym for "not synced" — it is strictly "this batch's catalog never listed this
key". The duplication is deliberate: another module's `data/` is private
([rule 8](../../RULES.md), [lint](../../eslint.config.mjs)), so the mapper is kept in step by hand rather
than imported. The batch mapper reads the rows from `mapBatchRow`'s embedded
`scholarship_programs.program_document_requirements` join; `getDocumentRequirementsSnapshot(programId)`
exists but no page calls it.

The production shape that keeps keys missing is the matrix column set: `DocumentsView`'s columns are
`requirementCatalogOf(batches)`, the union across every shown program, so a Program A requirement is
untracked on a Program B column by construction. `docOf` therefore narrows on the batch's own catalog
*before* calling `docRecordFor`, so a leftover row for an out-of-catalog key is still rendered "Not
tracked" rather than as a live status — and the mapper keeps every row it is given, so such a leftover
is real, not hypothetical.

`DocumentsView` also short-circuits on an empty column list into a "Document requirements unavailable"
state before rendering the grid, because headers with zero rows would read as "this batch requires
nothing"; `/table-view` passes no flat catalog at all, measuring each row against
`batch.documentRequirements` instead. The live hazard is the cascade between those two shapes: the
columns are a cross-program *union*, while completeness pairs
`criticalRequirements(b.documentRequirements)` with `docOf` — an own-key guard — so another program's
requirement is never scored against this batch. That guard is exactly what the billing gates below lack.

## The split point

`docRecordFor(batch, key)` returns the record or `null`, and every consumer forks on that one return.
The two directions are deliberately opposite and both fail safe: **measurement** drops `null` from
numerator and denominator, so nothing tracked yields `null` from `pct()`
([D2, D3](../../docs/adr/ADR-004-untracked-document-semantics.md)); **gating** treats `null` as not
satisfied, because a gate must never open on evidence nobody recorded
([D4](../../docs/adr/ADR-004-untracked-document-semantics.md)).

`tests/unit/doc-blockers.test.ts` pins the disagreement end to end: one verified requirement plus one
untracked measures `onFilePct: 100` while `blockerCount` returns 1. "100% compliant and still blocked"
is the correct answer, so aligning the two is the regression to watch.

On the gate side, `isDocOnFile` is `record !== null && ON_FILE_STATUSES.has(record.status)` with
`ON_FILE_STATUSES = {verified, submitted}`. `submitted` clears a gate without ever being verified, so
**verification is not a release blocker** — a document that slips back down the ladder costs no gate
anything. The ADR-001 §7.2.4 reading behind it is that an uploaded manual daily attendance sheet is
legitimate billing evidence.

`blockerReasonFor` is the inverse and returns its own narrow vocabulary — `'untracked' | 'missing' |
'pending'`, not a `DocStatus` subset, because `untracked` is a state no row can carry. It reads through
`isDocOnFile` rather than counting statuses, which is what keeps the fork from being re-decided per
call site. `blockingDocuments` collects it, partitions criticals first with two filters rather than a
comparator, and surfaces `count` and `criticalCount`; `blockingDocumentNames` maps to `label` because
FR-06 specifies names, never keys. An empty catalog yields an empty summary, not a blocked batch — the
opposite of measurement, where nothing tracked is `null`.

Both halves are pure ([rule 14](../../RULES.md)), no clock and no network, which is what lets the
fixed-date specs pin a branch at all.

## The blocker that gates readiness

`isDocTracked` answers "does the batch carry a record", `isDocOnFile` answers "is it in hand", and the
billing gate consumes only the second. The two downstream sets differ before untracked even enters:

| Gate | Catalog it reads | On-file test | Untracked outcome |
| --- | --- | --- | --- |
| `deriveDocReadiness` ([`billing/data/billing.ts`](../../modules/billing/data/billing.ts)) | critical requirements whose stage is in `SUPPORTING_DOC_STAGES` (`aou/ntp/tip/train`) | `isDocOnFile`; `submitted` counts | denominator already excludes it, `verified` never increments, `billingGate` stays shut |
| `buildPacket` ([`billing/domain/packets.ts`](../../modules/billing/domain/packets.ts)) | requirements whose stage is in `PRE_BILLING_STAGES` — the **same four stages** | `isDocOnFile` for `satisfied` | `PacketDoc.status === 'untracked'` (the one `DocStatus \| 'untracked'` projection, D5), `satisfied: false`, named in the blocker sentence, `state` forced to `draft` |

`SUPPORTING_DOC_STAGES` and `PRE_BILLING_STAGES` look like twins and are not: the first is
`critical`-filtered, the second is not. A non-critical `train`-stage requirement therefore drops out of
the readiness denominator — it can never make `requiredTotal` unmet — yet it still appears in
`buildPacket`'s `docs`, and when untracked it is counted in the "not yet on file" sentence and named.
The two surfaces can disagree about *which* documents block while agreeing that the batch is not ready.

The empty-catalog guard sits in both halves, one layer apart:

- **`billingGate`.** `docsVerified` is `docs.requiredTotal > 0 && docs.verified >= docs.requiredTotal`,
  and `ready` ANDs it with `thresholdMet`. The `> 0` is the first operand, so an empty catalog never
  reaches the count comparison and reads `docsVerified: false` — pinned by
  `tests/unit/billing-readiness.test.ts`'s zero-requirement case, which also asserts `requiredTotal: 0`
  survives into the returned gate for display.
- **`buildPacket`.** `requirementsUnavailable` is checked before the unsatisfied-filter branch, so the
  blocker reads "catalog unavailable" rather than "0 supporting documents are not yet on file". The
  ordering is stated in the source precisely because the same code path would otherwise produce the
  honest-looking zero.

This mirrors [RULES.md rule 19](../../RULES.md) one layer down. Rule 19 warns that a guard list
answering "empty" before `sync-failed` swallows the banner whenever a failure yields zero rows. Here the
identical risk is expressed differently on each half — a `> 0` first operand, and a branch taken before
the empty list is counted — and both are load-bearing rather than incidental. **A refactor that reorders
`requiredTotal > 0` behind the comparison, or moves `requirementsUnavailable` below the `else if`,
closes the gap between "no documents" and "gate open" without failing any existing readiness test** —
`billing-readiness.test.ts` asserts the outputs, but nothing pins which branch produced them.

## One catalog convention underneath

Both gates pass the requirements they are handed straight to `isDocOnFile` / `docRecordFor` and rely on
the mapper's backfill. Nothing in either re-applies `docOf`'s own-catalog guard, so a requirement that
belongs to another program and is left untracked by this batch's rows blocks, and if it carries
`critical` it shrinks the readiness denominator without lowering `verified`.

Both gate signatures also take `DocumentRequirement[]`, while `batch.documentRequirements` is the UI
domain shape (`key`, `label`, `stage`, `critical`, `icon`). Postgres never produces that shape — there
is no `icon` column (both mappers invent one from their own table), and `required_for_stage` becomes
`stage` only through a mapper. A page that passes `row.scholarship_programs.program_document_requirements`
ought to typecheck only because of a structural accident, so the io/UI projection is the fabricated one
and the DB row is not. `/billing` therefore still passes
`const documentRequirements: DocumentRequirement[] = []` — `Batch` carries no program id to fetch a real
one with, and `buildBillingCard`'s own doc comment says callers pass `[]` until it does. Every billing
batch reads "catalog unavailable" and no gate opens: degrade-correct, not yet useful. Wiring it is a
per-batch catalog, not one shared list.

## What watches the blocker

- `blockingDocuments`, `blockerCount` and `blockingDocumentNames` have **no caller anywhere** outside
  the module and its spec. The intended consumer is the batch card's badge next to the named strip, and
  it is unrendered; `DashboardCallouts` records that the critical-documents banner *moved* into the
  attention queue, so the strip never actually arrives there.
- The count that reaches a coordinator is the dashboard KPI's `docMissing`, computed by
  `deriveDashboardMetrics` from `summarizeOwnCatalogCompliance`. It counts **tracked-missing only**, and
  `KpiSummary.documentStatus` checks it before `docPending`; an untracked requirement blocks in the
  strip model but lands in `docUntracked`, which the card never prints, so a batch with no catalog still
  reads clean. `TableView`'s verified/tracked cell is the one place untracked surfaces, as a tooltip and
  a muted "—" cell.
- `batchAlerts` fires the missing-critical-docs row only when `tracked > 0 && missing > 0`, so untracked
  keys raise nothing and a catalog-less batch is silent for documents. ADR-004 required the
  *critical*-tracked guard so it cannot fire on a non-overlapping catalog.
- `attentionItems` (`modules/batches/domain/attention.ts`) is one of these measurement consumers: its
  `documents-missing` item filters `docRecordFor(...)?.status === 'missing'` over
  `criticalRequirements`, so untracked requirements stay out of the queue — and that queue, not the
  blocker strip, is what the landing page's cross-school exception list is built from.

## Evidence: path, upload, signed read

Evidence is what the on-file half of `isDocOnFile` consumes, and the whole Storage path plus its two I/O
calls currently have **no UI caller** — the cell click still raises an "Attach document" toast and
disables the upload, while `FilePreviewModal` renders a simulated paper page rather than signing
`file.url`. Nothing under `app/` imports `evidence.ts` or `documents.ts`'s writers; a grep for
`uploadEvidence`, `getSignedEvidenceUrl` or a `.from('documents')` write outside the readers returns the
module only.

1. **Path** ([`domain/evidencePath.ts`](../../modules/documents/domain/evidencePath.ts)).
   `buildEvidencePath` composes `{tenant_id}/{batch_id}/{document_key}/{filename}` and validates tenant
   id, batch id, key, filename — in that order, so the outermost problem is the one reported, and only
   `filename` is user-shaped. The bucket's policies authorize every operation with
   `app_private.can_access_tenant((storage.foldername(name))[1]::uuid)`, so segment 1 *is* the tenant
   check: a filename containing `/` relocates the object into a folder whose first segment is no longer
   the caller's tenant, and a tenant the caller also belongs to is not denied at all. Percent-encoded
   separators are rejected for the same reason — a client or CDN that decodes `%2f` re-introduces the
   separator after a naive check would have passed. `document_key` is per-program configured data, so it
   is shape-checked (`[a-z0-9][a-z0-9_-]{0,63}`) rather than matched against a closed enum.
2. **File** (`validateEvidenceFile`). Size is validated before type and `EVIDENCE_MAX_BYTES`
   (52 428 800, the bucket's own `file_size_limit`) is inclusive, matching the bucket. Every entry point
   returns a discriminated result carrying an `EvidenceRejection`, because FR-06 needs *invalid type*,
   *upload rejected* and *upload failed* distinguishable; `EVIDENCE_REJECTION_COPY` keeps the wording in
   one place so no call site invents a raw error string.
3. **Upload** ([`data/evidence.ts`](../../modules/documents/data/evidence.ts)). `uploadEvidence`
   returns `unconfigured` when Supabase is unset, validates file then path so a bad request costs no
   round trip, then writes with `upsert: false`, leaving the prior object an auditor may cite intact.
   Failures split into `rejected` (bytes never sent) and `sync-failed`; the message handed back is
   deliberately opaque, since no internal identifier may reach the screen.
4. **Read**. The bucket is private (`public = false`); reads are signed URLs only,
   `getSignedEvidenceUrl` defaulting to 300 s, and a signing reply with no URL counts as `sync-failed`
   rather than returning an empty link. `storage_path` is unconstrained `text`, so the stored key is
   re-parsed through the builder and the trailing segments rejoined with `/` rather than trusting
   segment 4 — a key with extra segments fails `isSafeFilename` instead of signing a shorter path than
   the one validated.

The contract, stated once: **the tenant in segment 1 is the only thing standing between an object and
another school's folder, and nothing in JS re-checks it.** Both sides therefore have to hold. The policy
side holds — every object operation is scoped on segment 1, and the DELETE policy added later uses the
tighter `can_manage_tenant`, since reading and uploading are ordinary trainer work and destroying
evidence is not. What does *not* hold is the codebase's own account of it: `data/evidence.ts`'s header
(`"Unverified as of 2026-09-10"`) still declares no DELETE policy and exposes no `deleteEvidence`
because of it, so the one control that would now work closes itself off.

`docs/security/FINDINGS.md` records two open findings on exactly this boundary, and neither is fixed by
the path validation above:

- **F-05 (High)** — the SELECT/INSERT/UPDATE policies ask only "is the caller a member of this school".
  Role, batch assignment and `audience` are unchecked, so a viewer (meant to be read-only) can upload
  and overwrite, and a trainer can read and overwrite every batch's evidence in the school. The finding
  also names the good parts: private bucket, segment-1 scoping, admin/coordinator-only delete, size
  limit set. Its `Verified when` bar is the one to test against.
- **F-06 (High)** — the trainer UPDATE policy constrains batch, `submitted_by` and audience but not
  `status`, `verified_by` or `verified_at`, so a trainer can post `status: 'verified'`,
  `verified_by`/`verified_at` they named themselves straight to the API. Since `verified` is what
  readiness counts, self-verification inflates every compliance figure. The evidence module's whole
  "office verifies" story is a UI story until this closes.

Nothing here is covered by a test beyond the pure half (`tests/unit/evidence-path.test.ts`), which is
written as separator-injection coverage rather than formatting coverage. The two functions also sit
behind auth toggles that are still unset (issue #122), where every call fails with an RLS denial
indistinguishable from a code defect.

## What an upload does to a catalog-backed requirement

Upload alone completes nothing. `uploadEvidence` returns only `{path}`, and no code writes `documents`
— there is no server action or route handler touching the table — so the row moves only when a caller
composes the second write. That write is not free-form, and three schema facts shape it:

- The row must carry `document_key`, `document_name`, `batch_id`, `tenant_id` and an `audience`; the
  table has no unique constraint on `(batch_id, document_key)` and no rollback of the row when an
  object write fails, so a failed second half is silent. Upserting by that pair would also fix the
  "re-upload replaces the prior evidence" gap that `upsert: false` creates on the object side, and
  would give the client check *something* durable to verify against.
- `document_key` itself is not validated against the catalog anywhere in the write path, and nothing
  writes `documents`. An upload for a key outside this batch's catalog produces a row the mapper keeps
  (rows overlay keys) but `docOf` and both billing gates never read, because they only ask about catalog
  keys. The object is stored and unreachable — the "orphan evidence" failure.
- `submitted` clears every gate (`ON_FILE_STATUSES`), so the row write is the whole release decision:
  nothing downstream re-checks the object, so a `submitted` row whose object is missing opens billing
  just as wide as a good one. Deriving one from the other inside the domain layer would put Storage I/O
  in front of every compliance figure; the row is authoritative and the object is not. And because
  `submitted` is already gate-clearing, the trainer write policy (F-06) can create that state without
  an object at all.

The status vocabulary is also not quite the four-value ladder the code assumes. `documents.status`
defaults to `'missing'`, so even an insert that forgets the column is safe; the enum simply has no
`'na'`. But `DocumentsView` has a `'na'` entry in `STATUS_LABEL` and `CELL_STATUS_ICON`, `STATUS_LABEL`
is keyed `Record<string, string>`, and `TableStatus`/`FilePreviewModal` colours `'na'`. A grid piece was
therefore ported against a fourth UI status no row can produce. `'na'` still has to mean *tracked and
not on file* once rows exist — `summarizeDocCompliance` carries it separately, and only
`verified`/`submitted` count as on file — so an `'na'` row inflates the denominator and satisfied no
gate.

`DocumentsView`'s verify flow compounds all of this: it applies a `status: 'verified'` override in local
state and disappears on reload, so even the unblocking act is not stored. A write path should add file
to `storage_path`, `status: 'submitted'`, `submitted_by`, `submitted_at` — and index that read, since
`documents` has an index on `(tenant_id, batch_id)` but not on `document_key`.

## Failure modes, plainly

- **An untracked transition that reads as satisfied.** The load-bearing case is `requiredTotal > 0`: a
  plain `verified >= requiredTotal` comparison makes an empty catalog ready, and an unevaluated
  checklist opens billing. The mirror failure is folding untracked into `'missing'`, which shifts
  denominators, makes `batchAlerts` fire on catalogs nobody recorded, and blocks for the wrong reason.
- **Branch order in `buildPacket`.** Counting `unsatisfied` before checking `requirementsUnavailable`
  turns the visible reason into "0 documents", which reads as a passed check.
- **A catalog from the wrong program.** Passing the cross-program `requirementCatalogOf` union to a
  billing gate silently blocks Program B on Program A's documents; nothing in either gate rejects it.
- **Printing `0` or `100` over an untracked set.** ADR-004 names both prior sites: an "absent ⇒
  verified" counter that read as a cleared checklist, and an all-absent donut that still printed `0%`.
  Note the mirror image: one verified requirement on an otherwise unrecorded batch is a legitimate
  `100` beside a blocker count of 1.
- **Indexing `batch.documents[key]` directly.** Pre-ADR this threw a `TypeError` in `TableView` and
  `DocumentsView`; a new counting surface that indexes the map reintroduces it for every partial
  catalog.
- **A clock or a network read inside `compliance.ts` or `evidencePath.ts`.** Both specs are fixed-date;
  a `Date.now()`-derived branch escapes them.
- **`upsert: true` on upload, or a trust-the-client key.** Loses the cited object, or lets segment 1
  stop being the tenant.
- **An upload with no row write, or a row write with no upload.** Either leaves the batch reading
  `missing` with an orphaned object, or `submitted` with nothing an auditor can open.
- **Deleting the `documents` row and stopping there.** The `storage.objects` DELETE policy is a separate
  control from the row's `on delete cascade`; nothing pairs the two halves, so the object and the row
  can be orphaned in either direction, and neither delete previews the other.

## Where to change what

- **A new counting surface** calls `docRecordFor` / `summarizeBatchDocCompliance` and handles `null`
  before any number.
- **Rendering the blocker strip** is the open job: wire `blockingDocuments` (or `blockerCount` for a
  badge) into the batch card, passing `criticalRequirements(batch.documentRequirements)`, and render
  `label`s, never keys.
- **Wiring `/billing`'s catalog** comes next. Passing a non-empty list is necessary but not sufficient:
  the list must be each batch's own program catalog, or the gate blocks on another program's documents.
  `buildPacket` and `deriveDocReadiness` take one shared `DocumentRequirement[]` per call, so the
  per-batch shape has to be chosen deliberately rather than defaulted to `requirementCatalogOf`.
- **A new evidence surface** validates file *and* path before send, checks the key against
  `batch.documentRequirements` before composing anything, then calls `uploadEvidence`, then writes the
  returned path plus `status: 'submitted'` to the `(batch, key)` row; never composes a key by hand.
  Persisting that write is what turns the local override into a stored status.
- **Touching either gate** re-reads the ordering above before the assertion. `deriveDocReadiness` keeps
  its full-set denominator precisely so an untracked key cannot also shrink it; dropping the
  `SUPPORTING_DOC_STAGES` filter would close the same hole a second way and cost the "N of M on file"
  figure its meaning.
- **The rule itself** stays in `compliance.ts`; a per-site re-decision is a regression.

Pins: `tests/unit/doc-compliance.test.ts` (D1–D4, `null`-not-zero, alert suppression on a catalog-less
batch), `tests/unit/doc-blockers.test.ts` (untracked blocks; the deliberate disagreement),
`tests/unit/billing-readiness.test.ts` (zero-requirement catalog never auto-ready),
`tests/unit/evidence-path.test.ts`, `tests/unit/documents.test.ts` (row mapping: `storage_path` wins
over `external_url`, timestamps fall back verification → submission → update),
`tests/unit/batches.test.ts` (backfill before overlay). No test touches the bucket round trip, and none
pins either gate's *branch order*.

Companions: the document module and matrix screen on
[Documents and Evidence](../modules/documents-and-evidence.md); the packet lifecycle after the verdict on
[Billing](../modules/billing.md); the catalog's batch side on
[Batches and Lifecycle](../modules/batches-and-lifecycle.md). UI rules (status text + icon, never colour
alone) are [RULES.md §4](../../RULES.md); screens must meet [rule 24](../../RULES.md). The `documents`
policies, the `compliance-evidence` bucket and the F-05/F-06 fixes are
[Data Model and RLS](../architecture/data-model-and-rls.md); the open findings are in
[`docs/security/FINDINGS.md`](../../docs/security/FINDINGS.md).
