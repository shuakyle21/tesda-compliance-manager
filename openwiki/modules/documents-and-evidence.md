---
type: Reference
title: Documents Module — Requirements, Cells and Evidence
description: The documents module as code — the backfilled Batch.documents contract, how the module represents ADR-004's untracked state as absence and emits it to measurement and gating, the inert cell click behind FilePreviewModal, and the path and file validation in front of the private evidence bucket.
tags: [documents, evidence, storage, compliance, adr-004, module]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
---

# Documents module — requirements, cells and evidence

`modules/documents` is the code side of FR-06. It owns four things: a second producer of
`Batch.documents`, the one implementation of ADR-004's untracked rule, the matrix screen and the
evidence path/file contract in front of the private `compliance-evidence` bucket.

Everything else around it is owned elsewhere. **Why** `untracked` exists and what each rule means at
product level is on [Document Compliance and Evidence](../workflows/document-compliance-and-evidence.md);
the `documents` / `program_document_requirements` columns and their policies on
[Data Model and RLS](../architecture/data-model-and-rls.md); readiness topology on [Billing](billing.md).
This page answers what the module does, and what it deliberately does not.

Documents-module code is not equally live. `data/documents.ts` has **no importer** — the `/documents`
route reaches batches through `batches.ts` instead. `domain/evidencePath.ts` and `data/evidence.ts`
have no UI caller; the one external import of anything here is `modules/batches/ui/ntpPdfText.ts`
taking `EVIDENCE_MAX_BYTES` for its own size cap. What runs on every page load is
`domain/compliance.ts` and `ui/DocumentsView.tsx`.

## `Batch.documents` and its two producers

`Batch.documents` is `Record<string, DocRecord>` keyed by `document_key`. `DocStatus` at
`shared/types.ts:36` is a four-member union — `verified`, `submitted`, `pending`, `missing` — mirroring
the DB `document_status` enum and assigned straight off a row, never derived. `DocRecord` also carries
`url`, `updated`, `source` and the optional verify attribution.

Two independent mappers backfill every key in the batch's **own** program catalog to a shared
`MISSING_DOC` constant before overlaying real rows, so "no submitted row" is decided at the data layer
and not by each caller (ADR-004 D1):

- `mapDocumentRows` + `getBatchDocumentsSnapshot` in `modules/documents/data/documents.ts` — uncalled.
- `mapDocumentsMap` in `modules/batches/data/batches.ts`, fed by the embedded
  `scholarship_programs.program_document_requirements(*)` select in `getBatchesSnapshot` — the live
  path.

The copy is forced, not careless: `eslint.config.mjs` builds one `import/no-restricted-paths` zone per
entry in its `domains` array (which includes `documents`), making each module's `data/` private to every
other module (RULES §2 rule 8). So `batches.ts` cannot import `documents.ts`, and the backfill loop,
`MISSING_DOC` copy, timestamp preference, `source` label and `DOCUMENT_ICONS` are all carried twice —
once as an exported mapper, once as a private copy. [Data Model and RLS](../architecture/data-model-and-rls.md)
holds the RLS detail that makes the duplication safe; here the rule is narrower: **an icon, a
timestamp preference or a backfill edit lands in both files or the two producers of `Batch.documents`
disagree about what "no row" means.**

One divergence is deliberate and both copies are right. `batches.ts` maps `required_for_stage` with
`?? ''`; `documents.ts` bridges through a total `STAGE_TO_UI` map, so the `completed` and `blocked` DB
stages yield `''`. Stage values reaching billing's `SUPPORTING_DOC_STAGES` come from the batches path.

`tests/unit/documents.test.ts` pins the mapper contract on the documents copy only: a known key gets
its own icon, an unknown key falls back to `file`, each stage bridges — but only the `documents.ts`
version is covered, so a change to `batches.ts`'s copy is unpinned. `tests/unit/batches.test.ts` does
exercise the backfill indirectly (`documents.aou.status === 'verified'` beside `documents.ntp.status ===
'missing'`).

### The requirement catalog

`program_document_requirements` rows **are** the catalog, scoped per `program_id`. Neither producer
hardcodes a key list, so adding a requirement is a data edit, not a code change.

`getDocumentRequirementsSnapshot(programId)` is the uncalled reader, and its snapshot type is the
outlier here: it deliberately has **no** `no-tenant-access`. The catalog is per-program reference data,
so a caller attached to no school reads the same rows, and an empty result means "unseeded", never
"you have no access". Because no screen holds a program id to call it with, the matrix builds its
columns from `batch.documentRequirements` on the batches snapshot instead — hence the module README's
"Planned" note that program-id wiring is a separate change.

`mapRequirementRow` resolves the icon from a `Partial` map with a generic `file` fallback, and
`buildEvidencePath` shape-checks `document_key` (`^[a-z0-9][a-z0-9_-]{0,63}$`) rather than checking
membership. Both are correct because the key set is configured data: anything assuming a closed
enumeration of document types breaks at the seam, and neither the icon table nor the regex should be
"simplified" into a literal key list.

## Untracked, as the module represents it

The rule is ADR-004; `modules/documents/domain/compliance.ts` is where the module *represents* it, and
D6 puts it in exactly this one file because `domain/` is public across modules. The representation is
**absence, never a status member** (D5).

- `docRecordFor(batch, key)` returns the record or **`null`**; `null` *is* untracked.
- There is no `'untracked'` member of `DocStatus`. The union mirrors the DB enum, so a UI-only variant
  would force every consumer to handle a case no row can produce. The one exception is `PacketDoc.status`
  (`DocStatus | 'untracked'`) — a derived projection in billing, not a row type.
- `isDocTracked` answers "does a record exist at all"; `isDocOnFile` is the gate predicate. Both
  re-derive from `docRecordFor`, so no call site can re-decide the rule. Indexing
  `batch.documents[key]` outside a `data/` layer is the pattern the ADR exists to remove — an unguarded
  read threw a `TypeError` in `TableView` and this module's own view before it landed.

The module then emits untracked in two **opposite** directions, and the module header states the
asymmetry as design:

| Emission | Entry points | Untracked verdict |
| --- | --- | --- |
| Measurement | `summarizeDocCompliance` / `summarizeBatchDocCompliance` / `summarizeOwnCatalogCompliance` | counted in `untracked`, excluded from numerator **and** denominator |
| Gating | `isDocOnFile`, `blockerReasonFor` | **not satisfied**, gate stays closed |

`pct()` returns `null` on a zero denominator, so both percentages are `null` — never `0`, never `100` —
when nothing is tracked. That null is a type-level forcing function (`DashboardMetrics.docCompliancePct`
is `number | null`) and the UI must render "—" plus words (RULES §4 rule 23: no source, no number).

```mermaid
flowchart TD
    Q["caller asks about a requirement key"] --> R{"docRecordFor returns a record?"}
    R -- "null (absent key)" --> U["untracked"]
    R -- "record" --> S{"status"}
    S -- "verified or submitted" --> F["on file"]
    S -- "pending or missing" --> B["blocking"]
    U -- "measurement (summarize*)" --> X["excluded from numerator and denominator"]
    U -- "gate (isDocOnFile / blockerReasonFor)" --> G["not satisfied, gate stays closed"]
    B --> G
    F --> OK["satisfied"]
```

*One absence, two verdicts: the module emits "not judged" to counters and "not satisfied" to gates.*

Both consumers of the gate are billing: `deriveDocReadiness` filters to critical supporting-stage
requirements but keeps the denominator at the full set, so an untracked batch reads 0 of n;
`buildPacket` reads `docRecordFor(...)?.status ?? 'untracked'` per pre-billing requirement and turns
each unsatisfied one into a named blocker line. On the counting side, `requirementCatalogOf` unions
every shown program's catalog for display columns only — scoring a batch against it would charge one
program for another's documents, which is why `summarizeOwnCatalogCompliance` scores each batch against
its own `batch.documentRequirements`.

The blocker strip (`blockingDocuments` / `blockerCount` / `blockingDocumentNames`) sits on the gating
side and returns `label`s, never keys, because FR-06 AC-1 forbids rendering a raw `document_key`;
`DocBlockerReason` (`untracked` / `missing` / `pending`) is its own gate-shaped vocabulary and not a
subset of `DocStatus`. The private `blockerReasonFor` is the single decision point all three share.
An empty catalog yields an empty summary — asking about nothing is not a problem, unlike *measuring*
nothing, which is unknown. All three are **written but unrendered**: no `.tsx` file imports them.

## The matrix screen

The route (`app/(dashboard)/t/[tenantCode]/(sections)/documents/page.tsx`) folds the batch snapshot
through `withTenantAccess`, renders `NoTenantAccessState` on `no-tenant-access`, and builds the columns
with `requirementCatalogOf(batches)` — first occurrence per key. The `role` it passes is the trusted
`profiles.role`, so anything but admin/coordinator is read-only. `app/(dashboard)/documents/page.tsx` is
only a redirect; the trainer upload screen under `trainer/classes/[batchId]/documents` is still
placeholder copy, and it names different keys (`training_sched`, `progress_rpt`, `trainer_qual`) from
the live seeded set.

`DocumentsView` re-narrows in `docOf()`: `documentRequirements.some(...)` runs **before** `docRecordFor`,
so a leftover row for a key outside this batch's own catalog renders `Not tracked` rather than a live
status. Untracked cells render as `na` with an `info-circle` icon, a `title` explaining the absence,
`disabled`, and skip the click handler — no record, nothing to preview, nothing to attach against.
With no catalog the view renders one "Document requirements unavailable" state instead of a header row
over zero rows, because that would read as "this batch requires nothing". Per-batch completeness scores
criticals against that batch's own catalog, prints "—" and "No required documents tracked" when
`pct` is `null`, and writes the untracked count out in words rather than leaning on the bar's colour.

Cell ladder: `verified` and `submitted` open `FilePreviewModal`; `pending` and `missing` raise an
"Attach document" toast for admin/coordinator; untracked is inert. Verification is an admin-only
**local-state override** keyed `batchId:key` with ISO to match `verified_at` formatting, refused when
the profile has no display name so a record is never attributed to nobody. Nothing writes to the
database from this screen, so a reload drops the override — cost is zero for gating, because the row was
already `submitted` and the gate had already opened.

```mermaid
stateDiagram-v2
    [*] --> untracked: no record for the key
    untracked --> pending: row exists, no file
    untracked --> missing: row exists, nothing provided
    pending --> submitted: upload recorded off-screen
    missing --> submitted: upload recorded off-screen
    submitted --> verified: admin override in local state
    verified --> verified: reload re-reads the stored submitted row
```

#### Preview: a modal, not a renderer

`shared/ui/FilePreviewModal.tsx` is shared, not documents-owned, so this module must feed it a shape
without depending on where it lives. `DocumentsView.buildPreview` supplies the requirement `label` as
`name`, plus batch, program, tenant, `docKey`, `url`, status and attribution. Inside, the modal computes
`hasFile = !!file.url && file.status !== 'missing'`, derives the filename as `label + '.pdf'`, and
renders `FPSimulatedPage` — a typeset dummy with a VERIFIED or FOR REVIEW stamp — when `hasFile`, and
a "No file uploaded" panel otherwise.

The consequences are worth naming because they are where preview breaks:

- **No URL is ever resolved.** `mapDocumentRow` sets `url` to a bare `storage_path` object key or an
  `external_url`; `getSignedEvidenceUrl` is never called. A stored key renders as a page, not as the
  document, and `getSignedEvidenceUrl`'s rejection/`sync-failed` states reach no screen.
- **`.pdf` is appended unconditionally**, so a JPEG, Word or Excel evidence file previews as a
  simulated *paper page*. Nothing here routes by MIME; `validateEvidenceFile`'s allow-list is what a
  future renderer would branch on.
- **`hasFile` is true for a key with no object behind it.** Seeded rows are deliberately NULL
  (`supabase/seeds/20260831120000_seed_dev_operational_data.sql`, "a dead link on a compliance document
  is worse than a visibly absent one"), which hides the gap — a row with a stale `storage_path` shows a
  plausible page.
- **The verify action is local to this view.** The modal's `canVerify` and `onVerify` props come from
  `DocumentsView`, so another caller of the modal gets the buttons and no persistence unless it passes
  its own handler.

#### Editable-looking copy that writes nothing

`Attachment` in the code is followed by three dead controls, all reachable here:

- **Verify document / Request changes.** The footer renders them whenever status is `submitted` and
  `canVerify`; verify sets the override, but *Request changes* only closes the modal and toasts.
- **Notify admin.** Rendered for a `submitted` doc with `canVerify` false, but `DocumentsView` never
  passes `onNotifyAdmin`, so clicking it does nothing at all.
- **Download.** Always rendered when `hasFile`, with a static `title="Download"` and no `href`.

#### RULES rule 24 shortfalls on the loaded path

Six states are required per data screen. Missing: a permission-denied state — the read-only role wins
only by absence, rendering an untracked cell with a `title` and no way to learn the role, and no cell
says "read-only". Also missing: a stale-data marker. `syncFailed` is prop-drilled into
`SyncFailedCallout` while `batches` is whatever the route passed, so a *previous* snapshot rendered
beside a live failure banner stays on screen with no old timestamp to qualify it.

#### Upload and evidence-path failure modes

Three, all upstream of any screen:

- **Wrong path segment.** A `/` in the user-supplied filename — or an id that is not a bare UUID —
  shifts the key; only `buildEvidencePath`'s anchored regexes keep segment 1 the tenant. `'a/b.pdf'`,
  `'%2e%2e/x.pdf'` and `${TENANT}/..` are each covered by `evidence-path.test.ts`, and the tenant-id
  check runs first so the reported reason names the outermost culprit.
- **Expired signed URL.** The 300 s default TTL is shorter than a long review; nothing caches or
  refreshes it, so a modal reopened after five minutes signs again, while a caller that stashed the
  string in component state renders a Storage error instead.
- **Rejected oversize against the bucket limit.** `EVIDENCE_MAX_BYTES` and the bucket literal
  `52428800` must move together; a client-accepted file above the bucket limit is refused by Storage
  *after* the round trip, so the user waits for an opaque failure the client had already cleared.

## Evidence storage

The pure half lives in `modules/documents/domain/evidencePath.ts`; `modules/documents/data/evidence.ts`
is the Storage I/O around it (`evidence.ts`, not to be confused with the SQL migration of the same
name). They are separate for the same `data/`-privacy reason as the mappers. Nothing calls either from
a screen.

**Path convention:** `{tenant_id}/{batch_id}/{document_key}/{filename}` — the ids and key are composed
from loaded state, and the browser contributes only the file name. That is a security boundary, not
formatting: the bucket's select/insert/update policies authorize with
`app_private.can_access_tenant((storage.foldername(name))[1]::uuid)`
(`supabase/migrations/20260528160300_create_tenant_scoped_schema.sql`), so Postgres splits `name` and
hands **segment 1** to the membership function. A `filename` containing `/` shifts every segment and
relocates the object into a folder whose first segment is no longer the caller's tenant — and an escape
into another tenant the caller *also* belongs to is then not denied at all. The path builder is
therefore defence in depth on the key's shape — RULES §1 rule 1 keeps the control in RLS, and RULES §2
rule 8 is why the pure builder and the I/O cannot just be one file.

```mermaid
sequenceDiagram
    participant U as Browser
    participant P as buildEvidencePath (domain)
    participant D as uploadEvidence (data)
    participant S as Supabase Storage
    participant PG as RLS on storage.objects
    U->>P: filename only (ids come from loaded state)
    P-->>D: path or a rejection reason
    alt rejected
        D-->>U: rejected, bytes never sent
    else valid
        D->>S: upload key, upsert false
        S->>PG: foldername(name)[1] against can_access_tenant
        PG-->>S: allow or deny
        S-->>D: no error, or an error
        D-->>U: ok path / opaque sync-failed
    end
```

`uploadEvidence` validates the file first, then the path, so an oversize or mistyped file is a file
problem and a bad request costs no round trip; `buildEvidencePath` itself validates tenant id, batch id,
document key, filename in that order, so the outermost problem is reported. Every entry point returns a
discriminated result rather than throwing, because *invalid type*, *upload rejected* and *upload
failed* must stay three states; `EVIDENCE_REJECTION_COPY` holds the wording and leaks no table, bucket
or identifier (RULES §1 rule 6). The caller must also pass `contentType` — `uploadEvidence` takes
`mimeType` and forwards it, and the domain MIME allow-list never reaches the Storage client, so a
`.docx` that survives validation is only labelled correctly if the caller echoes the type back.

`validateEvidenceFile` enforces `EVIDENCE_MAX_BYTES` (`52_428_800`) inclusively, rejects non-finite and
`<= 0` sizes, normalizes MIME parameters and case, and tests size before type. The bucket's
`file_size_limit` is the same literal (`values ('compliance-evidence', …, false, 52428800)` and
`file_size_limit = "50MiB"` in `supabase/config.toml`), so a client believing a larger limit produces
uploads Storage refuses; a test pins the constant to `52428800`. `tests/unit/evidence-path.test.ts` is
mostly separator-injection coverage — including tenant-before-batch ordering and the copy's identifier
leak.

Shape facts that constrain changes:

- The bucket is **private** (`public = false`). Every read is a signed URL, `getSignedEvidenceUrl`
  defaults to 300 s, and no public-URL path may be added.
- `uploadEvidence` passes `upsert: false`, so re-submitting leaves the prior object intact — an archive
  must not overwrite a file an auditor cited.
- Every call returns `unconfigured` when Supabase is unset and the opaque
  `'The file could not be uploaded. Try again.'` when Storage refuses or throws; a reply with neither
  URL nor error is also a failure.
- `storage_path` is unconstrained `text`, so `getSignedEvidenceUrl` re-parses the stored key through
  `buildEvidencePath` and rejoins trailing segments with `/`. Rejoining rather than taking segment 4
  makes a key with extra segments fail `isSafeFilename` instead of validating a shorter path than the
  one that gets signed.
- The DELETE policy added by `20260910120000` is gated on the tighter `can_manage_tenant`; `evidence.ts`'s
  header still says no DELETE exists, and no `deleteEvidence` ships. Trust the migration over the comment.
- `evidence.ts` also warns that the Clerk/Supabase and Third-Party Auth dashboard toggles are unset
  (#122), so a live call fails with an RLS denial indistinguishable from a code defect.

## Failure modes worth knowing

- **Treating untracked as satisfied**, or **reading `batch.documents[key]` directly** — the two habit
  failures ADR-004 removes. The second throws before the first can be noticed.
- **Rounding a null percentage to 0**, which erases the only signal distinguishing unknown from
  measured.
- **Rendering a `document_key`.** Keys are internal; render `label`.
- **Fixing one copy of the duplicated backfill or timestamp preference.** The two producers then
  disagree about what "no row" means.
- **Assuming the view's verify persists.** Reload and the row is `submitted` again. Nothing was written.
- **Preview's `url` heuristic.** Any non-null `url` counts as a document, whether or not a byte exists.

## What this module does not own

- **Readiness scoring and packet composition.** `SUPPORTING_DOC_STAGES`, thresholds, packet lifecycle
  and `requiredTotal > 0` all live in `modules/billing` — `documents` supplies `isDocOnFile` and
  nothing else. See [Billing](billing.md).
- **Storage policies, the bucket row and the `file_size_limit` column.** The module only mirrors the
  limit. See [Data Model and RLS](../architecture/data-model-and-rls.md).
- **Presentation primitives.** `FilePreviewModal`, `StatusBadge`, `Icon`, `Toast` and `EmptyState` are
  `shared/ui`; `DocumentsView` composes them under RULES §4 rule 25. The grid and pill CSS classes
  (`doc-grid`, `doc-row`, `doc-status`, `completeness-bar`) are referenced *only* from
  `DocumentsView.tsx` and are not defined in any tracked `.css` source.
- **The `documents` table's write policies** and the second write that would turn an upload into a
  `submitted` row — no server action exists.
- **Attention and alert surfacing.** `attentionItems` filters on `docRecordFor(...)?.status === 'missing'`
  and `batchAlerts` fires only once a critical document is tracked, both matching D2 — that divergence
  from the gates belongs to the batches domain.

## Tests

`tests/unit/doc-compliance.test.ts` is the ADR-004 executable: untracked is absent rather than missing,
the gate stays closed for it, percentages are `null` not zero, and `deriveDashboardMetrics` reports
`docUntracked` separately. `tests/unit/doc-blockers.test.ts` adds untracked-blocks, labels-never-keys,
critical-first order, and the explicit "gate and measurement disagree" case so a refactor cannot align
the two quietly. `tests/unit/evidence-path.test.ts` is the separator-injection suite plus the size/type
ordering and the copy's identifier leak. `tests/unit/documents.test.ts` pins the timestamp preference
and `source`/`url` derivation.

The gap is the shape of the coverage, not its absence: every pin drives a pure function. No test calls
`isDocOnFile` across two calls to prove the split, none reaches `uploadEvidence` or
`getSignedEvidenceUrl` (the whole Storage half is uncovered), nothing renders `DocumentsView`'s cell
ladder or the modal's guards, and `batches.test.ts` exercises only backfill-then-overlay — not the
divergent `required_for_stage ?? ''` bridge. RLS and a live upload stay unverified until #122 clears. A
green suite is not proof of the bucket round trip.

The end-to-end flow these pieces serve is in
[Document Compliance and Evidence](../workflows/document-compliance-and-evidence.md); the batch side of
the same catalog is in [Batches and Lifecycle](batches-and-lifecycle.md), and module-boundary mechanics
in [Module Boundaries and Data Pattern](../architecture/module-boundaries-and-data-pattern.md).