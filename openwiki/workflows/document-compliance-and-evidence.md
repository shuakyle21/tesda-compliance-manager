---
type: workflow
title: "Workflow: Document Compliance and Evidence"
description: The compliance path from a program requirement catalog to a counted blocker or a closed billing gate — how ADR-004's untracked third state is produced at the data layer and read oppositely by measurement and gating, plus the evidence upload whose storage key keeps the object in its tenant.
tags: [documents, compliance, evidence, adr-004, workflow, gates, billing-readiness]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
sources:
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-b2197972d3af51fefd258a4a
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/documents/page.tsx
  - id: openwiki-source-377995b97e2edfb728fa1c9e
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/table-view/page.tsx
  - id: openwiki-source-9c4f624af786337110d6df8a
    resource: repo://docs/adr/ADR-004-untracked-document-semantics.md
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
generated: { by: "openwiki/0.9.0", at: "2026-12-05T03:58:21.008Z" }
---

# Workflow: Document Compliance and Evidence

A program configures which documents a batch must produce. When one of those requirements reaches a
batch, the batch either carries a record for it or it does not, and the second case is ADR-004's
**untracked** — represented as *absence*, not as a `DocStatus` member
([D5](../../docs/adr/ADR-004-untracked-document-semantics.md)):

```mermaid
stateDiagram-v2
    state "untracked (absent key)" as untracked
    [*] --> untracked: catalog applies, no record
    untracked --> missing: record exists, nothing provided
    untracked --> pending: record exists, file in transit
    missing --> submitted: uploaded
    pending --> submitted: uploaded
    submitted --> verified: admin or coordinator verifies
    verified --> submitted: falls back down the ladder
```

*`untracked` is the top state because every other state presupposes a record; an untracked key is the
input the whole regime exists to classify, and only `verified` and `submitted` are "in hand".*

A requirement nobody is required to track is not a pending obligation. Untracked exists so the two
questions asked of a batch get honest, separate answers, and each one is decided in exactly one place.

## Why the third state exists, and the two symmetric bugs

Before ADR-004, each surface invented its own answer to "no record for a required document": the mock
metrics counted it as **verified**, the donut skipped it but still printed **0%**, two views crashed
with a `TypeError`, analytics plotted it as non-compliant, and both billing gates folded it into
**missing**. Folding into `missing` is still the natural default, and the ADR's lasting point is that
it is wrong in both directions:

- **Counted as `missing`, `untracked` blocks a packet that is otherwise ready.** The catalog extends
  past what this batch (or this program) ever tracked, so a ready batch acquires blockers it cannot
  clear without recording documents nobody asked it for.
- **Counted as satisfied, an absence releases the blocker.**
  A gate opens on evidence nobody recorded, and the packet looks settled.
- **Counted as satisfied, an absence clears the gate.**
  A gate opens on an unevaluated checklist and nothing on screen contradicts it.
- **Counted as satisfied, `untracked` ships<|place_holder_mm_span_0442|>-unproven evidence.** The gate opens on a checklist
  whose entries were never evaluated — invisible to the reader, because "ready" looks like a pass.

The two directions therefore diverge on purpose and both fail safe: **measurement declines to judge**,
**gating fails closed** ([D2, D4](../../docs/adr/ADR-004-untracked-document-semantics.md)). Both read
the same `docRecordFor(batch, key)` return, so the fork is one `null` check in the domain layer and
never a per-call-site decision.

## One vocabulary, and what produces an absent key

`compliance.ts` names each read by the question it answers: `isDocTracked` ("is there a record"),
`isDocOnFile` (the gate predicate, `record !== null && ON_FILE_STATUSES.has(record.status)` with
`{verified, submitted}`), and `blockerReasonFor` returning its own gate-shaped vocabulary
`'untracked' | 'missing' | 'pending'` — not a `DocStatus` subset, because `untracked` is a state no
row can carry. Because it reads through `isDocOnFile` rather than counting statuses, `submitted`
clears a blocker without ever being verified; the ADR-001 §7.2.4 reading is that an uploaded manual
attendance sheet is legitimate billing evidence.

`blockingDocuments` (FR-06 AC-2) collects it, partitions criticals first with two filters rather than a
comparator, and surfaces `count` and `criticalCount`; `blockingDocumentNames` maps to `label` because
FR-06 AC-1 forbids rendering a raw key. Everything here is pure ([rule 14](../../RULES.md)): no clock,
no network, which is what lets the fixed-date specs pin a branch.

An absent key is produced by the data layer, not by a UI accident. Both producers of
`Batch.documents` backfill `MISSING_DOC` for every key of the batch's *own* catalog and only then
overlay real rows (`mapDocumentsMap` in `modules/batches/data/batches.ts` and its twin
`mapDocumentRows` in `modules/documents/data/documents.ts`), so "no submitted row ⇒ `missing`" is
settled before any renderer sees the map ([D1](../../docs/adr/ADR-004-untracked-document-semantics.md)),
and a key that survives the backfill can only be one the batch's own catalog never listed. The
duplication is forced by import direction — another module's `data/` is private
([rule 8](../../RULES.md), [lint](../../eslint.config.mjs)) — and the `documents.ts` copy documents
the contract in full.

That leaves two honest producers, and each has a guard:

- **Partial catalogs.** `/documents` builds its columns with `requirementCatalogOf(batches)`, a union
  across every shown program. `DocumentsView.docOf` therefore re-narrows on
  `b.documentRequirements.some(...)` *before* `docRecordFor`, so a leftover row for an out-of-catalog
  key still renders "Not tracked" rather than a live status; the cell is `disabled` and skips the
  click handler.
- **Empty catalogs.** `/billing` passes `const documentRequirements: DocumentRequirement[] = []`, and
  `/table-view` passes no flat catalog at all. `getDocumentRequirementsSnapshot(programId)` exists but
  nothing calls it, because no route holds a program id; the catalog rows do reach the batches
  snapshot through `mapBatchRow`'s embedded `scholarship_programs.program_document_requirements` join,
  so `/documents` still has columns while `/billing` has none.

ADR-004 is binding on the semantics here — the three states, the two directions, and the
"nothing tracked ⇒ unknown" rule ([D3](../../docs/adr/ADR-004-untracked-document-semantics.md)) are
the ADR's, and `compliance.ts` carries the same statements as its header.

```mermaid
flowchart LR
  A["catalog plus document rows"] --> B["mapper: backfill MISSING_DOC, overlay rows"]
  B --> C{"key present in batch.documents?"}
  C -->|no| U["untracked"]
  C -->|yes| S["record.status"]
  U --> M["measurement: out of numerator and denominator"]
  U --> G["gating: not on file, fail closed"]
  S --> M
  S --> G
  M --> P["percentage, or null when nothing is tracked"]
  G --> R["blocker list and closed billing gate"]
```

*Absence, not a status: one `null` from `docRecordFor` feeds two opposite verdicts.*

## Gating: two billing surfaces, in step

Both consumers of the on-file predicate are billing, and both read the catalog handed to them in the
same `aou/ntp/tip/train` stage set — one as critical-filtered supporting documents, one unfiltered:

| Surface | Catalog it reads | On-file test | Untracked outcome |
| --- | --- | --- | --- |
| `deriveDocReadiness` ([`billing/data/billing.ts`](../../modules/billing/data/billing.ts)) | `critical` requirements whose stage is in `SUPPORTING_DOC_STAGES` | `isDocOnFile`; `submitted` counts | denominator already excludes it, `verified` never increments, `billingGate` stays shut |
| `buildPacket` ([`billing/domain/packets.ts`](../../modules/billing/domain/packets.ts)) | requirements whose stage is in `PRE_BILLING_STAGES` — the **same four stages**, not critical-filtered | `isDocOnFile` for `satisfied` | `PacketDoc.status === 'untracked'` (the one `DocStatus \| 'untracked'` projection, D5), `satisfied: false`, named in the blocker sentence, `state` forced to `draft` |

Because the readiness denominator is already the full supporting set, an untracked requirement is a
non-satisfied entry rather than an excluded one, and `verified` cannot reach `requiredTotal`. The empty
catalog — `/billing`'s actual state — is guarded twice, one layer apart:

- `billingGate` computes `docs.requiredTotal > 0 && docs.verified >= docs.requiredTotal`, so an
  unevaluated checklist reads `docsVerified: false` and an empty catalog can never open billing.
- `buildPacket` checks `requirementsUnavailable` *before* the unsatisfied branch, so the blocker reads
  "catalog unavailable" instead of the honest-looking "0 supporting documents are not yet on file".

Both orderings are load-bearing and neither is pinned by a test that fails on reorder.
`billing-readiness.test.ts` asserts the outputs, not which branch produced them — moving the `> 0`
behind the comparison, or `requirementsUnavailable` below the `else if`, closes the gap between "no
documents" and "gate open" silently. `/billing`'s empty catalog therefore leaves every card degrade-correct
and not yet useful until a program id is wired through; see [Billing](billing.md) for readiness
topology and [Data Model and RLS](../architecture/data-model-and-rls.md) for the table side.

`tests/unit/doc-blockers.test.ts` pins the intended disagreement end to end: one verified requirement
plus one untracked measures `onFilePct: 100` while `blockerCount` returns 1. "100% compliant and still
blocked" is the correct answer, so aligning the two is the regression to watch.

## Measurement, and what watches it

`summarizeDocCompliance` counts untracked in its own field and drops it from both sides of `pct()`,
returning `null` rather than `0` or `100` when nothing tracked remains — the type
(`docCompliancePct: number | null`) forces every consumer to handle unknown. The count that actually
reaches a coordinator is the dashboard KPI's `docMissing`
(`deriveDashboardMetrics` → `summarizeOwnCatalogCompliance` → `summarizeBatchDocCompliance`), which is
tracked-`missing` only, so the screen under-reports blocking by exactly the untracked count.

Consumers further out all take the measurement side and are correspondingly silent on untracked:
`batchAlerts` raises its missing-critical-docs row only when `tracked > 0 && missing > 0`, and
`attentionItems`'s `documents-missing` item filters
`docRecordFor(...)?.status === 'missing'`. Meanwhile `blockingDocuments`, `blockerCount` and
`blockingDocumentNames` have no caller outside the module and its spec, so the gate-side answer is
true but unrendered. The convention for saying "not tracked" on screen — wording, tooltip, `—` over a
percentage, and never colour alone — belongs to the design system, not this page:
[Design System](../architecture/design-system.md).

`summarizeOwnCatalogCompliance` scores each batch against its own `criticalRequirements(...)`, which is
the distinction the billing gates do *not* make: they trust whatever catalog they are handed, so
passing the cross-program union to a gate blocks one program on another's documents.

## Evidence: the object key is the authorization

Evidence is what the on-file half of `isDocOnFile` consumes. An upload is built in two halves — pure
composition and validation in `modules/documents/domain/evidencePath.ts`, the Storage calls in
`modules/documents/data/evidence.ts` — against the private `compliance-evidence` bucket.

`buildEvidencePath` composes `{tenant_id}/{batch_id}/{document_key}/{filename}` and validates tenant
id, batch id, key, filename, in that order, so the outermost problem is the one reported. That order
is a security boundary rather than formatting: the bucket's select, insert and update policies
authorize with `app_private.can_access_tenant((storage.foldername(name))[1]::uuid)`
([canonical migration](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql)), so
Postgres splits the object name and hands **segment 1** to the membership function. What makes an
object reachable for the right tenant is therefore exactly that the first segment is a tenant UUID the
caller belongs to.

The failure mode is a segment shift. A `filename` containing `/` adds a segment and moves the object
into a folder whose first segment is the *next* piece of the name, so the policy matches a different
tenant — and if the caller belongs to that tenant too, nothing denies the write at all. The same
applies to ids that are not bare UUIDs (`${TENANT}/..`), which is why every id is anchored-regexed and
a filename is rejected for separators, control characters, `.`/`..`, percent-encoded separators
(`%2f`, `%5c`, which some clients decode in transit) and over-long names. `document_key` is
per-program configured data, so it is shape-checked (`[a-z0-9][a-z0-9_-]{0,63}`) rather than matched
against a closed enum.

`tests/unit/evidence-path.test.ts` is separator-injection coverage, not formatting coverage: it drives
each escape (`a/b.pdf`, `a\b.pdf`, `%2e%2e/x.pdf`, a NUL, an upper-case key, a non-UUID id) and asserts
the tenant-id check fires first when everything is wrong at once.

`validateEvidenceFile` runs size before type and treats `EVIDENCE_MAX_BYTES` (52 428 800, the bucket's
own `file_size_limit`) as inclusive. `uploadEvidence` validates file then path, so a bad request costs
no round trip, then writes with `upsert: false` so the prior object an auditor may cite stays intact;
failures split into `rejected` (bytes never sent) and `sync-failed`, and the message handed back is
deliberately opaque ([rule 6](../../RULES.md)). Reads are signed URLs only, `getSignedEvidenceUrl`
defaulting to 300 s. Policy shapes are on
[Data Model and RLS](../architecture/data-model-and-rls.md).

```mermaid
sequenceDiagram
    participant U as Caller
    participant P as buildEvidencePath
    participant E as uploadEvidence
    participant S as Storage and RLS
    U->>P: tenant, batch, key, filename
    P-->>E: path, or a rejection reason
    alt rejected
        E-->>U: rejected, no round trip
    else valid
        E->>S: upload with upsert false
        S-->>E: segment 1 checked against can_access_tenant
        E-->>U: path, or opaque sync-failed
    end
```

*Validated before send, authorized by the key's first segment, never overwritten.*

The whole Storage half plus both I/O calls currently have **no UI caller**. The documents matrix raises
an "Attach document" toast on a blocking cell and `FilePreviewModal` renders a simulated paper page
(`hasFile = !!file.url && file.status !== 'missing'`) rather than signing `file.url`; only
`EVIDENCE_MAX_BYTES` is imported elsewhere, by `modules/batches/ui/ntpPdfText.ts`. Even a real upload
completes nothing: `uploadEvidence` returns `{path}` and no code writes `documents`, so the transition
to `submitted` is a second write the caller owns and two states can disagree silently — a `submitted`
row whose object is missing, or an object whose requirement is still `missing`. Deriving one from the
other in the domain layer would put Storage I/O in front of every compliance figure. The `documents`
table's own policies stop a trainer's ladder early: admins and coordinators manage rows, trainers insert
for assigned batches, and trainers update only their own `submitted_by` row — `verified` is an
admin/coordinator act.

## Failure modes, plainly

- **Folding untracked into `missing`.** Shifts denominators, makes `batchAlerts` fire on catalogs
  nobody recorded, and blocks for the wrong reason.
- **Treating `untracked` as satisfied.** An unevaluated checklist ships; the mirror of the first bug
  and the harder one to see.
- **A catalog from the wrong program at a gate.** Passing `requirementCatalogOf`'s union to
  `deriveDocReadiness`/`buildPacket` silently blocks Program B on Program A's documents; only the
  matrix's completeness cards guard against it.
- **Printing `0` or `100` over an untracked set.** Both prior sites are named in ADR-004: an
  "absent ⇒ verified" counter that read as a cleared checklist, and an all-absent donut that still
  printed `0%`. Note the mirror image: one verified requirement on an otherwise unrecorded batch is a
  legitimate `100` beside a blocker count of 1.
- **Reading a `0` count as a cleared gate.** `blockingDocuments` answers an empty catalog with an empty
  summary, which is right for a strip and wrong as a readiness answer — the empty-catalog guards above
  are what keep the two apart.
- **A key with extra segments in `storage_path`.** `getSignedEvidenceUrl` rejoins the trailing segments
  rather than taking segment 4 alone, so such a key fails `isSafeFilename` instead of signing a shorter
  path than the one validated; reading segment 4 directly restores the gap.
- **Reordering the empty-catalog guards** (`requiredTotal > 0` first; `requirementsUnavailable` before
  the `else if`), which opens the gap between "no documents" and "gate open" without failing a test.
- **Indexing `batch.documents[key]` directly.** Pre-ADR this threw a `TypeError`; a new counting
  surface that indexes the map reintroduces it for every partial catalog.
- **Letting the browser supply a path segment.** A filename with `/`, an id that is not a bare UUID,
  or `upsert: true` on upload — each stops segment 1 being the tenant or loses the cited object.
- **A clock or a network read inside `compliance.ts` or `evidencePath.ts`.** Both specs are fixed-date;
  a `Date.now()`-derived branch escapes them.