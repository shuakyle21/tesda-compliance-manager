---
type: Reference
title: Documents, Compliance and Evidence
description: The documents module — the per-program requirement catalog, the two backfill producers of Batch.documents, why ADR-004 turns an absent key into a third state that measures as unknown and gates as unsatisfied, and the path/tenant-segment contract of the private compliance-evidence bucket. Also records the LAMR evidence seam, which is schema plus a README and no code.
tags: [documents, evidence, lamr, storage, compliance, rls, adr-004, module]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-11T03:35:17.637Z
---

# Documents, Compliance and Evidence

`modules/documents` owns FR-06: the requirement catalog a program is audited against, the per-batch
status map those requirements resolve to, the compliance and blocker arithmetic over both, and the
`compliance-evidence` bucket. It is the module ADR-004 exists to defend, because the interesting part
is not the happy path but what happens when a caller asks about a requirement the batch never carried a record for.

> [!IMPORTANT]
> **Status.** `domain/compliance.ts` is live and load-bearing: twelve files import it, including
> both billing gates, the `/documents` route, the dashboard KPI and the attention queue. Everything
> else in the module is a seam with **no caller** — neither `getDocumentRequirementsSnapshot` nor
> `getBatchDocumentsSnapshot` is imported anywhere (the `/documents` route reaches batches through
> `batches.ts` instead), no component imports `uploadEvidence` or `getSignedEvidenceUrl`, and the
> three blocker helpers have no importer outside the module and their spec. The README lists
> evidence upload under *Planned*, and the Storage round trip has never been exercised.
>
> The sibling LAMR evidence module (FR-08) is further behind still: `modules/lamr/` is a seven-line
> README, so the four `lamr_*` tables, their policies and the ADR-001 requirement behind them have no
> code at all. See [LAMR: schema without a module](#lamr-schema-without-a-module).

A batch embeds `documents: Record<string, DocRecord>` keyed by `document_key`, plus its own
`documentRequirements`. `DocStatus` is a four-member union — `verified`, `submitted`, `pending`,
`missing` — mirroring the DB `document_status` enum and assigned straight off a row
([shared/types.ts](../../shared/types.ts)). Column and policy detail behind both is on
[Data Model and RLS](../architecture/data-model-and-rls.md).

**Compliance is not a dashboard-only concern.** The same `isDocOnFile` predicate that decides whether
a matrix cell reads as on file also feeds the billing readiness gate and the packet blocker list, so a
change to the rule here is a cross-module event — it can open or close billing for a whole cohort.
That predicate is billing's release condition as well as this page's subject; the readiness topology
itself lives on [Billing](billing.md).

## Who may clear a blocker

A blocker is not cleared by a UI affordance. `ON_FILE_STATUSES` in
`modules/documents/domain/compliance.ts` is exactly `verified` and `submitted`, so a blocker stops
blocking two ways: a row arrives with status `submitted` (evidence attached and recorded), or a row
reaches `verified` (an admin accepts it). `pending` and `missing` block.

The database decides who may produce either transition, and the two are different populations. On
`public.documents`, admin and coordinator write through `can_manage_tenant`; a trainer inserts and
updates only inside a batch they are assigned to, only when the requirement's `audience` is
`trainer`/`all`, and on update only their own submission (`submitted_by = current_profile_id()`).
Select is split three ways the same way — management, a viewer path scoped by `can_access_tenant`,
and the trainer path. A viewer never appears in a write predicate at all (RULES [rule
4](../../RULES.md)). The catalog table is looser: `program_document_requirements` is
world-readable to authenticated users and admin/coordinator-managed.

What matters here is that **the module exposes no write path of its own**. `DocumentsView` reads, and
the "verify" it offers is a local-state override (below). The policy map belongs to the data-model page.

## Two data layers, and the obligation to keep them in sync

Two independent paths produce `Batch.documents`:

- `modules/documents/data/documents.ts` — `getBatchDocumentsSnapshot(batchId, requirements)` plus its
  private `mapDocumentRows`. Nothing calls it; the route reaches batches through `batches.ts`.
- `modules/batches/data/batches.ts` — `mapDocumentsMap(rows, scholarship_programs.program_document_requirements)`,
  fed by the embedded select in `getBatchesSnapshot`. This is the path the `/documents` route takes,
  and the one that populates the `stage` the billing gate filters on.

The duplication is **wider than the mappers**, and the `data/`-privacy rule is what forces it:
`eslint.config.mjs` puts every domain in its `domains` array into an `import/no-restricted-paths` zone
making that module's `data/` private to every other module (RULES [rule 8](../../RULES.md)), `[lint]`,
so `batches.ts` cannot import `documents.ts`. Copied by hand on each side: `MISSING_DOC`,
`mapDocumentRow`, the backfill loop, `DOCUMENT_ICONS` and the `'file'` fallback, the `?? ''` stage
default, and the very comment that explains the copy. `domain/` and `ui/` cross the boundary freely;
only `app/` may fetch across it. The cost is a standing obligation — a change to the backfill, the
timestamp preference, the `source` label, a note or an icon must land in both files or the two
producers of `Batch.documents` drift.

Both backfill every key in the batch's **own** catalog to `MISSING_DOC` (`status: 'missing'`) before
overlaying real rows, so "no submitted row" is decided at the data layer rather than in each caller
(ADR-004 **D1**). A key *still* absent after that backfill is one this batch's catalog never listed —
the only remaining absence, and the one the domain layer interprets. A submitted row *outside* the
catalog is kept anyway, so a stale upload survives in the map and the domain layer rules on it.

The three parts of that contract are also structurally identical, which keeps the two copies honest:

- **Timestamp precedence** is `verified_at ?? submitted_at ?? updated_at`, i.e. the most recent thing
  that happened to the document, verifying superseding submitting.
- **`source` is a derived label**, `'Uploaded file'` when a `storage_path` exists, else
  `'External link'`, else `null`.
- **`url` is `storage_path ?? external_url`** — a bare Storage object key, never a signed URL.

One divergence between the copies is real: `batches.ts` maps `required_for_stage` with `?? ''`, while
`documents.ts` bridges through a **total** `STAGE_TO_UI` map. Null and the `completed`/`blocked` DB
stages therefore yield `''` on both paths — but on the `documents.ts` path a new DB stage fails
compilation until a treatment is chosen (RULES [rule 18](../../RULES.md)), while the batches path
silently collapses it. In practice every stage value in play arrives typed, because the batches path
consumes `public.lifecycle_stage` rows, so the untyped copy is the one that matters without being the
one that is checked.

## The requirement catalog

`program_document_requirements` rows *are* the catalog, scoped per `program_id` with
`unique (program_id, document_key)`, so "which documents must this batch carry" is a data question,
never a hardcoded list. `getDocumentRequirementsSnapshot` returns it in `sort_order`; its snapshot type
deliberately has **no** `no-tenant-access` member, because the catalog is reference data — a caller
attached to no school still reads the same requirements, and an empty catalog therefore means
"unseeded", never "you have no access". The `documents` rows are audience-scoped by the policies above
instead: a trainer's query never receives admin- or coordinator-only rows, and no data layer
re-filters by role in JS (RULES [rule 1](../../RULES.md)).

Because no program id is wired to a screen yet, every live caller of `DocumentsView`, `TableView`,
`AlertsPanel` and `DocumentStatusDonut` passes a **catalog the batch's own program supplies** —
`Batch.documentRequirements`, mapped in `mapBatchRow` — rather than one fetched from the catalog
table. `getDocumentRequirementsSnapshot` is therefore reference-only code until a screen has a
program id to call it with.

The catalog is *configured data*, not a closed enum. `mapRequirementRow` resolves an icon from a
`Partial` key map with a generic `file` fallback, and `buildEvidencePath` shape-validates
`document_key` rather than checking membership. Anything assuming a fixed key set is wrong at the
seam. The dev seed leans on the same rule from the other side: it inserts only the eight catalogued
keys, because `documents.document_key` is plain `text` with no foreign key, so a row for an
uncatalogued key is an orphan that reads as untracked
([seed](../../supabase/seeds/20260831120000_seed_dev_operational_data.sql)).

The same table also owns the only unique index over `documents`, and it lives in the seed rather than a
migration: `documents_batch_id_document_key_key` on `(batch_id, document_key)`, added so the seed's own
`on conflict` target is well-defined — with a note that the missing constraint also meant a real upload
path would silently duplicate rows. A duplicate-key collision would therefore surface as a mapper
overwrite rather than an error on any database the seed has not run against.

Consequently a requirement added after a batch started legitimately diverges from that batch's tracked
keys: the new row is backfilled on the next read, a stale snapshot — or a requirement from a program
the batch is not in — is not. Merging the catalogs was rejected so the mismatch stays visible;
ADR-004's job is to make it legible instead of fatal.

## Untracked: a third state carried by absence

Read every status through `modules/documents/domain/compliance.ts` — the single home of the rule
(D6). Indexing `batch.documents[key]` outside a `data/` layer is the pattern the ADR removes, and an
unguarded `documents[key].status` threw a `TypeError` on live batches before it landed.

- `docRecordFor(batch, key)` returns the record or **`null`**. `null` *is* untracked.
- There is deliberately **no `'untracked'` member of `DocStatus`** (D5). The union mirrors the DB enum
  and is assigned straight off a row; a UI-only variant no row can produce would force every consumer
  to handle a phantom case. Untracked is represented as absence, read only through `docRecordFor`.
  The one exception is `PacketDoc.status` (`DocStatus | 'untracked'`), a derived projection in billing
  that is never assigned from a row — and even there the projection is fed by the same
  `docRecordFor` call, not by its own index.

The three public readers are `docRecordFor`, `isDocTracked` ("does the batch carry a record at all")
and `isDocOnFile` (the gate predicate). Both predicates re-derive from `docRecordFor`
(`isDocOnFile` additionally checks membership of `ON_FILE_STATUSES`), so the rule cannot be re-decided
per call site.

Virtualized status has two families. The **four**-value counted vocabulary
(`verified`/`submitted`/`pending`/`missing`) stays the row-level fact. Two consumer families then
answer the same batch in opposite directions, and that divergence is the design:
(`verified`/`submitted`/`pending`/`missing`) stays the row-level fact. Two consumer families then
answer the same batch in opposite directions, and that divergence is the design:

| Consumer | Function | Untracked answer |
| --- | --- | --- |
| Measurement (KPI, donut, table cell, analytics, alert counts) | `summarizeDocCompliance` / `summarizeBatchDocCompliance` / `summarizeOwnCatalogCompliance` | excluded from numerator **and** denominator |
| Gating (billing readiness, packet blockers, blocking strip) | `isDocOnFile`, `blockerReasonFor` | **not satisfied** — the gate stays closed |

`pct()` returns `null` when the denominator is zero, so `onFilePct` and `verifiedPct` are `null` —
never `0`, never `100` — when nothing is tracked. That `null` is the type-level forcing function
(`DashboardMetrics.docCompliancePct` is `number | null`): the UI must render "—" plus words, never a
percentage (RULES [rule 23](../../RULES.md)) ("a metric with no source renders '—' + what is missing,
never 0", and status never by colour alone).

The asymmetry is stated in the module header: a measurement counting an unseen requirement as verified
reads as a cleared checklist, one counting it as missing asserts absence of a document nobody
required, so *both* directions of the split fail safe. A gate that treated untracked as satisfied
would open on evidence nobody has seen.

```mermaid
flowchart TD
    Q["caller asks about a requirement key"] --> R{"docRecordFor returns a record?"}
    R -- "null (absent key)" --> U["untracked"]
    R -- "record" --> S{"status"}
    S -- "verified or submitted" --> F["on file"]
    S -- "pending or missing" --> B["blocking"]
    U -- "measurement" --> X["excluded from numerator and denominator"]
    U -- "gate via isDocOnFile / blockerReasonFor" --> G["not satisfied, gate stays closed"]
    B --> G
    F --> OK["satisfied"]
```

*The same absence measures as "not judged" and gates as "not satisfied" — the ADR-004 asymmetry.*

Where the gate lands: `deriveDocReadiness` in `modules/billing/data/billing.ts` counts `isDocOnFile`
over the critical requirements in `SUPPORTING_DOC_STAGES` and keeps its denominator at the full
supporting set; `billingGate` requires `requiredTotal > 0` **and** `verified >= requiredTotal`, so an
untracked batch reads 0 of n and readiness stays shut — and an empty catalog stays shut too.
`buildPacket` does the same per pre-billing requirement, labels the status `'untracked'` on the
projection and turns each unsatisfied one into a named `blocker` line. Neither function is told
*why* a doc is unsatisfied; `isDocOnFile` collapses untracked, `missing` and `pending` into one
`false`, so the gate's copy says "not yet on file" for all three.

Two counting surfaces keep untracked *out* of their headline number rather than counting it, and both
pay for it. `deriveDashboardMetrics` reads `summarizeOwnCatalogCompliance`, so `docMissing` counts
tracked-missing only — untracked lands in `docUntracked`, which no card renders (only the domain test
asserts it), so the KPI silently under-reports blocking by exactly that count. `attentionItems`'
`documents-missing` item filters on `docRecordFor(...)?.status === 'missing'`, so a required document
nobody recorded never enters the attention queue. The alert engine guards the same way from a third
angle — `batchAlerts` only raises `doc-missing` when `tracked > 0` — so three surfaces declining to
judge a requirement the gate is blocking all follow D2 and all disagree with the gate about the same
batch.

## The blocking strip

`blockingDocuments` / `blockerCount` / `blockingDocumentNames` build the named strip on top of D4.
They return `label`s, never keys, because FR-06 AC-1 forbids rendering a raw `document_key`; the
blocker vocabulary is its own `DocBlockerReason` (`untracked` / `missing` / `pending`) rather than a
subset of `DocStatus`. `blockingDocuments` partition-and-concatenates criticals first, and an empty
catalog yields an empty summary — asking about nothing is not a problem, unlike measuring nothing,
which is unknown.

`blockerReasonFor` is the private decision point all three share, so `blockerCount` cannot drift from
`blockingDocuments().count` (a test pins them equal on every fixture). The strip is **written but
unrendered**: none of the three has an importer outside the domain file and
`tests/unit/doc-blockers.test.ts`, which also carries the "gate and measurement disagree" test — one
verified doc plus one untracked reads `onFilePct: 100` *and* `blockerCount: 1` — so a refactor cannot
quietly align the two rules.

## The matrix screen

The route (`app/(dashboard)/t/[tenantCode]/(sections)/documents/page.tsx`) applies `withTenantAccess`
to the batch snapshot, renders `NoTenantAccessState` on `no-tenant-access` — an all-blank matrix would
read as "your batches are missing everything" instead of "you have no school" — and passes
`requirementCatalogOf(batches)` as the columns: the union of every shown program's catalog, first
occurrence per key, **for display only**. The role passed to the island is the trusted
`profiles.role`, narrowed through `toOfficeRole`, so anything but admin/coordinator lands as a
read-only role in the UI.

`DocumentsView` re-narrows in `docOf()`: `b.documentRequirements.some(...)` runs *before*
`docRecordFor`, so a leftover row for a key outside the batch's catalog still renders "Not tracked"
rather than a live status, and a local override can only refine a record that already exists.
Untracked cells are `disabled`, carry the `.na` treatment with an explanatory `title`, and are
skipped by the click handler — nothing to preview, nothing to attach against. With no catalog the
view renders one "Document requirements unavailable" state instead of a grid of empty rows, because
headers with zero rows would read as "this batch requires nothing"; per-batch completeness scores
criticals against that batch's own catalog, with `pct === null` when it tracks none, printing "—" and
"No required documents tracked" plus a word-only count of untracked requirements. A `syncFailed`
snapshot still renders the matrix plus a warning callout rather than the catalog-missing state, so a
failed sync never masquerades as an unseeded catalog.

State ladder per cell: `verified` and `submitted` open `FilePreviewModal`; `pending` and `missing`
raise an "Attach document" toast for admin/coordinator; untracked is inert. Verification is an
**admin-only override in local state** — `{ status: 'verified', verifiedBy, verifiedDate, updated, source }`
keyed `batchId:key` — refused when the profile has no display name, so a record is never attributed to
nobody. It is the only write the screen performs: "Attach document", "changes requested" and the
preview's own controls are toasts, not calls. A verification lost to a reload therefore costs no gate
anything, because `submitted` already opened it. One subtlety: because the override must be a
`Partial<DocRecord>`, it cannot *add* a record, so an untracked cell can never be verified from this
screen even by an admin.

The header copy is the module's closest approach to RULES [rule 27](../../RULES.md) ("UI copy must
never imply official TESDA approval or submission"): "Critical documents must be verified before
billing" states an internal ordering, and the toasts announce acceptance rather than claiming anything
outside the tool.

## Evidence storage

The pure half lives in `modules/documents/domain/evidencePath.ts` (`buildEvidencePath`,
`validateEvidenceFile`, `EVIDENCE_MAX_BYTES`, `EVIDENCE_REJECTION_COPY`); `modules/documents/data/evidence.ts`
is the Supabase Storage I/O around it. The same `data/`-privacy rule keeps the data half unreachable
from consumers, and both halves are **unexercised** — no route or component imports the upload or
signed-URL functions. The only cross-module mention is `modules/batches/ui/ntpPdfText.ts` importing
`EVIDENCE_MAX_BYTES`.

**Path convention:** `{tenant_id}/{batch_id}/{document_key}/{filename}`. The key is composed from the
loaded tenant, batch and requirement; the browser contributes only the file name. This is a security
boundary, not formatting. The bucket's select, insert and update policies each authorize with
`app_private.can_access_tenant((storage.foldername(name))[1]::uuid)`, so Postgres splits the object
name and hands **segment 1** to the membership function — segment 1 *is* the tenant check. A
`filename` containing a `/` does not produce a weird name; it shifts every segment and relocates the
object into a folder whose first segment is no longer the caller's tenant. An escape into a tenant the
caller also belongs to is then not denied at all — which is why RULES [rule 1](../../RULES.md) keeps
the *validation* defence in depth rather than the control. Because the object key joins the same
identity triple that `documents_batch_id_document_key_key` keys on, a distinct file name is also what
keeps each upload an insert rather than an update.

```mermaid
sequenceDiagram
    participant U as Browser
    participant P as buildEvidencePath (domain)
    participant D as uploadEvidence (data)
    participant S as Supabase Storage
    participant PG as RLS on storage.objects
    U->>P: filename only (ids come from the loaded batch)
    P-->>D: path or a rejection reason
    alt rejected
        D-->>U: rejected, no bytes sent
    else valid
        D->>S: upload key, upsert false
        S->>PG: policy checks foldername(name)[1] against can_access_tenant
        PG-->>S: allow or deny
        S-->>D: url or error
        D-->>U: ok path / sync-failed (opaque)
    end
```

`uploadEvidence` validates the **file first, then the path**, so an oversized or mistyped file is
reported as a file problem rather than as a path problem, and a bad request costs no round trip.
`buildEvidencePath` itself validates in a fixed order — tenant id, batch id, document key, filename —
so the outermost problem is the one reported. Ids are anchored UUID v1–v8 regexes (they are
interpolated *before* Postgres casts them); `document_key` is `^[a-z0-9][a-z0-9_-]{0,63}$`; filenames
reject separators, C0/C1 control characters, bare `.`/`..`, percent-encoded separators (`%2f`, `%5c`,
`%2e%2e`) that clients decode in transit, surrounding whitespace, and length over 200. That guard is
also what keeps a stored key unambiguous when it is re-parsed.

Every entry point returns a discriminated result instead of throwing, because FR-06 needs *invalid
type*, *upload rejected* and *upload failed* to stay three distinguishable states;
`EVIDENCE_REJECTION_COPY` supplies copy per reason and leaks no identifier, table or bucket name
(RULES [rule 6](../../RULES.md)). `tests/unit/evidence-path.test.ts` is mostly separator-injection
coverage, including that the tenant check runs first.

`validateEvidenceFile` enforces `EVIDENCE_MAX_BYTES` (52 428 800) inclusively, rejects
non-finite/≤0 sizes, normalizes MIME parameters and case, and tests size before type so an oversized
file is not blamed on its format. `ALLOWED_EVIDENCE_MIME_TYPES` is deliberately narrow — PDF, JPEG,
PNG, WebP, Word, Excel — because a compliance archive is a poor place for arbitrary binaries. The
bucket's `file_size_limit` carries the same literal — set on the bucket row in the canonical migration
— so a client believing in a larger limit produces uploads Storage refuses, and a test pins the
constant to `52428800`. The value in `supabase/config.toml` under `[storage]` (`file_size_limit =
"50MiB"`) is the **local CLI stack's** project-wide default, not a per-bucket statement: the
checked-in `[storage.buckets.*]` block is still commented out, so the local bucket gets its limit from
the migration exactly like the hosted one. Quoting the config value as authority would let the two
drift unnoticed. Note also that `ntpPdfText.ts` borrows the constant for a *different* purpose (an
NTP PDF read in the browser, never uploaded), so the number now governs two unrelated limits.

Failure and policy facts that shape the code:

- The bucket is **private** (`public = false`). Every read is a signed URL —
  `getSignedEvidenceUrl` defaults to 300 s — and no public-URL path may be added.
- `uploadEvidence` passes `upsert: false`, so re-submitting evidence creates a new object and leaves
  the prior one intact; a compliance archive must not silently overwrite a file an auditor referenced.
- `data/evidence.ts`'s header still claims no DELETE policy exists and that this is why no
  `deleteEvidence` ships. `20260910120000` added the policy since (its own comment says the earlier
  state left files undeletable), so the seam is open and the function is simply not written.
- That DELETE policy is gated on `can_manage_tenant` — tighter than the `can_access_tenant` siblings,
  because reading and uploading are ordinary trainer work and destroying evidence is not. A viewer
  cannot delete; nor, by `can_manage_tenant`, can a trainer.
- Every call returns `unconfigured` when Supabase is unset and an opaque
  `'The file could not be uploaded. Try again.'` when Storage refuses or throws; a reply with no URL
  and no error is also a failure (`signedUrlOutcome` checks both, because `createSignedUrl` reports a
  missing URL without an error).
- `storage_path` is unconstrained `text` in the canonical migration, so `getSignedEvidenceUrl`
  re-parses the stored key back through `buildEvidencePath` and rejoins the trailing segments with
  `/`. Rejoining rather than taking segment 4 makes a key with extra segments fail `isSafeFilename`
  instead of validating a shorter path than the one that gets signed.
- `modules/documents/README.md` still lists evidence upload under *Planned* and its Contents section
  names only `compliance.ts` among domain files, so it does not yet describe `evidencePath.ts`.

The last known divergence is at the UI seam: `mapDocumentRow` sets `url` to `storage_path` (a bare
object key) or `external_url`, and `FilePreviewModal` treats any non-null `url` on a non-`missing` row
as present (`hasFile`), appends `.pdf` and renders a simulated page — no signed URL is ever minted and
the object key is never resolved. Seeded `storage_path`s are deliberately NULL (a dead link is worse
than a visibly absent one), so the uploaded-file path is untested end to end, and the same reasoning
keeps the demo honest: an absent file renders "No file uploaded" rather than a page image of nothing.

## LAMR: schema without a module

LAMR evidence is the documents module's sibling, not its responsibility — but the two meet, and the
seam is worth knowing before planting code on either side.

Four tables exist, all tenant-scoped and all `on delete cascade` downward:
`lamr_reports` (header, plus `source_document_id` → `documents`), `lamr_outcomes` under a report,
`lamr_activities` under an outcome, and `lamr_entries` marking one learner against one activity with
`is_completed` and `assessment_result`. Uniqueness is tenant-scoped at each level. There is **no
application code**: `modules/lamr/README.md` says "No code yet" and names `data/lamr.ts` and a `ui/`
as planned. The dev seed leaves all four tables empty, and
[DEMO_DATA_VALIDATION_PLAN](../../docs/DEMO_DATA_VALIDATION_PLAN.md) records why — "four tables, zero
rows, and `modules/lamr/` is a README. Seeding would produce data no screen reads."

Three consequences for this page's subject:

- **LAMR is one catalog key, not a special case.** `lamr` is one of the eight catalogued
  `document_key`s (icon `file-text`), and the matrix, blocker and gate arithmetic treat it exactly like
  any other requirement, stage `train`. The structured report behind it is invisible to them. The
  classification workflow the arithmetic implements is on [Document Compliance and
  Evidence](../workflows/document-compliance-and-evidence.md).
- **`documents` is referenced, not owned.** `lamr_reports.source_document_id` is nullable and
  `on delete set null`, so a LAMR may point at the document row that supplied its source file, and the
  row survives a document deletion. `source_storage_path` / `source_external_url` duplicate the two
  `documents` file columns on the LAMR side, which means the same evidence can exist in two places and
  the `compliance-evidence` path contract covers only one of them.
- **ADR-001 §11 is unimplemented.** It calls for one LAMR per module per batch with
  `lamr_reports.module_id` → `program_modules` and `unique (tenant_id, batch_id, module_id)`, and
  defines a missing LAMR as "program modules with no matching report". Neither the table nor the FK
  exists, so "missing LAMR" is a catalog `missing` today and would become a per-module computation
  later.

Writes, when they come, are already decided by policy: admins and coordinators via
`can_manage_tenant`, or an assigned trainer via `can_trainer_write_batch` — the same two-population
split as `documents`, and the reason a trainer can author evidence without seeing an admin-only
requirement. Reads are `can_read_batch`, so viewers read LAMR like everything else.

## Failure modes worth knowing

- **Treating untracked as satisfied.** A batch whose catalog never mentioned a document passes a gate
  nobody verified. Do not "fix" it by mapping untracked onto `submitted`.
- **Reading `batch.documents[key]` directly.** Works with a fixture, throws on any live batch whose
  catalog lacks the key. Use `docRecordFor`.
- **Rounding a null percentage to zero.** "0 of 0 verified" is a lie the DB will not catch; only the
  `null` distinguishes unknown from measured.
- **Rendering a `document_key`.** The flag is internal; render `label`.
- **Overwriting on upload.** `upsert: true` loses the version an auditor may cite.
- **Adding a public bucket URL.** The bucket is private by design.
- **Fixing only one copy of the duplicated mapper, icon table or backfill.** The two producers of
  `Batch.documents` then disagree about what "no row" means.
- **Trusting a comment over the migration.** `evidence.ts` says deletion is impossible and
  `validateEvidenceFile` is client-side courtesy; the first is stale, the second is why both sides
  must call it.
- **Trusting `supabase/config.toml` as the bucket contract.** Only the migration's `insert into
  storage.buckets` actually sets this bucket's limit and privacy.
- **Widening the compliance rule without checking billing.** `isDocOnFile` is the billing gate as well
  as a cell colour, so a loosened `ON_FILE_STATUSES` silently opens readiness for every batch.
- **Shipping a write against `documents` from this module.** The screen's "verify" is local state;
  two admins verifying the same document in two tabs is not reconciled.
- **Writing LAMR code against a module-shaped assumption.** There is no `data/` layer, no mapping and
  no `module_id`; the structured tables are not yet reachable from the catalog, so any LAMR work
  starts at the migration, not the component.