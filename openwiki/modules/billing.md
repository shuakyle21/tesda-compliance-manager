---
type: module
title: Billing — Document Engine, Rates, Readiness Gate and Packet Queue
description: Billing as a document-generating engine under ADR-001 and its ADR-003 packet queue — the null-returning rate reference, statement builder semantics, the two readiness signals, the derived packet projection and its state marks, ADR-008's recorded billing_deadline, guard ordering, and what is still unbuilt.
tags: [billing, packets, readiness-gate, statements, adr-001, adr-003, adr-004, adr-008, fr-09]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-11T11:52:07.506Z
sources:
  - id: openwiki-source-e02f03b4e1a039dfc6c941b8
    resource: repo://app/(dashboard)/billing/page.tsx
  - id: openwiki-source-a8f82cfd8b3b550b92770944
    resource: repo://app/(dashboard)/legacy-redirect.tsx
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-b2197972d3af51fefd258a4a
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/documents/page.tsx
  - id: openwiki-source-79e2020a0930b43798845956
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx
  - id: openwiki-source-6c5e30490a0c4602d7931405
    resource: repo://docs/adr/ADR-001-billing-and-domain-model.md
  - id: openwiki-source-aa73e0f7c001cde7c90e254e
    resource: repo://docs/adr/ADR-003-billing-packet-queue.md
  - id: openwiki-source-9c4f624af786337110d6df8a
    resource: repo://docs/adr/ADR-004-untracked-document-semantics.md
  - id: openwiki-source-6274a82a4962ca0eff3e198d
    resource: repo://docs/adr/ADR-008-recorded-batch-billing-deadline.md
  - id: openwiki-source-3da0446fc6c5da744a43e0a3
    resource: repo://modules/auth/data/role.ts
  - id: openwiki-source-fa1460427741e716baf8631a
    resource: repo://modules/batches/data/batches.ts
  - id: openwiki-source-ad910b8b276ad30bfcde3f16
    resource: repo://modules/batches/data/learners.ts
  - id: openwiki-source-9244ced37838980939ffbdc8
    resource: repo://modules/batches/domain/alerts.ts
  - id: openwiki-source-b465e228246df6e8641b81df
    resource: repo://modules/batches/domain/urgency.ts
  - id: openwiki-source-3301966e0c11cef07712db36
    resource: repo://modules/batches/ui/billTone.ts
  - id: openwiki-source-9a24e697708df788c06f44e3
    resource: repo://modules/billing/data/billing.ts
  - id: openwiki-source-aa799854d1a31ba883098416
    resource: repo://modules/billing/domain/amountInWords.ts
  - id: openwiki-source-24135802ec9b42acc8123951
    resource: repo://modules/billing/domain/packets.ts
  - id: openwiki-source-852e1f02d9b416ab767494ac
    resource: repo://modules/billing/domain/rates.ts
  - id: openwiki-source-59b33492a169d8eadf1c8ad1
    resource: repo://modules/billing/domain/readiness.ts
  - id: openwiki-source-1adfff0058425cb1dbb94d54
    resource: repo://modules/billing/domain/statement.ts
  - id: openwiki-source-1609d2ed970a0b6d52bddaeb
    resource: repo://modules/billing/domain/tracks.ts
  - id: openwiki-source-1161a9414ac60ca86102fa6b
    resource: repo://modules/billing/README.md
  - id: openwiki-source-998cecf14b03cb1c124f5871
    resource: repo://modules/billing/ui/BillingQueueView.tsx
  - id: openwiki-source-3b276b9b0a11fce35a33b32e
    resource: repo://modules/billing/ui/BillingStatementModal.tsx
  - id: openwiki-source-764eda3eb972fdc48c5584a5
    resource: repo://modules/documents/domain/compliance.ts
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-d9a6154810528b0710445f92
    resource: repo://shared/types.ts
  - id: openwiki-source-9db8826ef803807be7854211
    resource: repo://supabase/migrations/20260910120000_add_adr001_billing_domain.sql
  - id: openwiki-source-bde01a456257d0b7caf19920
    resource: repo://supabase/migrations/20261024110000_add_dashboard_operational_fields.sql
  - id: openwiki-source-2020074c6fdeab02aae020b7
    resource: repo://tests/unit/batches.test.ts
  - id: openwiki-source-27d287326651aceb4842dccd
    resource: repo://tests/unit/bill-tone.test.ts
  - id: openwiki-source-9fbefbe8f4ad257f300bdc09
    resource: repo://tests/unit/billing-readiness.test.ts
  - id: openwiki-source-bd488927017b83e124fb024a
    resource: repo://tests/unit/status-render.test.ts
  - id: openwiki-source-4a8c4e61ab290d00b22b6541
    resource: repo://tests/unit/urgency.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-11T11:52:07.506Z" }
---
# Billing — Document Engine, Rates, Readiness Gate and Packet Queue

Billing is the one workflow where a wrong number lands on a document a school signs. ADR-001 (**V2**/**W1**/**AA2**) made billing a **document-generating engine**: the app populates the school's own `.docx` templates for Training Cost, TSF/Allowance and Entrepreneurship. The Assessment Center bills the Assessment Fee separately, so it is deliberately absent from the `billing_type` enum, which mirrors `BillingTrackId` exactly ([migration](../../supabase/migrations/20260910120000_add_adr001_billing_domain.sql), [tracks.ts](../../modules/billing/domain/tracks.ts)). Every status on this screen is internal only — TESDA SIS/T2MIS/BSRS stay authoritative (ADR-003 **P3**, `RULES.md` rule 27/rule 30).

ADR-003 (Accepted) amends ADR-001 §4 by adding a *packet queue* over the engine — a tracking surface only — while upholding **NoLedger** (no envelope, no balance, no over-billing guard) and **JJ1** (alerts computed on read; no cron, no email). Where ADR-003 could not keep the Figma wording it deviated in the open, and the code keeps the deviation: "invoice" → "packet", "Send reminder" → "Flag for follow-up" (**P4**), "Paid this cycle" → "Recorded as paid" (**P3**/**P6**). `BillingQueueView.tsx`'s header comment lists the same deviations; do not re-sync the design's labels back over them.

`modules/billing/` splits into pure `domain/` rules (rates, tracks, statement, amount-in-words, readiness, packets), a `data/` projection, and `ui/` (the queue and the statement modal). Everything is a deterministic function of a batch, so the module is testable without a database and `domain/` stays I/O-free (rule 14).

## Two readiness signals that must never be merged

`domain/readiness.ts` exports both, and the split is the module's most-regressed invariant (restated in `modules/billing/README.md`):

- **`isBillingReady(batch)`** — `status === 'ongoing' && progressPct >= BILLING_READY_THRESHOLD` (80). Threshold only, no document component. This is the **prep signal**: `modules/batches/domain/alerts.ts` renders the green "reached the billing progress threshold" row and the batch surfaces render it as a badge, so no alert copy may claim readiness to bill.
- **`billingGate(batch, docs)`** — ADR-001 §Ready: threshold reached **and** every required supporting document on file. It returns `thresholdMet`, `docsVerified`, the counts, and `ready` so the UI can show each half with its own text and icon (rule 23). This is the generate-gate.

Merging fails both ways: folding documents into `isBillingReady` silences every dashboard badge for a reason it does not display, and dropping the document half lets a document-less batch generate a statement. `docsVerified` requires `requiredTotal > 0`, so an empty requirement catalog reads **not verified**, never auto-ready; `tests/unit/billing-readiness.test.ts` pins all four combinations including the zero-requirement case.

Where the halves meet: `billingGate`'s `thresholdMet` *is* `isBillingReady`, so a **completed** batch has `ready: false` even at 100 % with a full document set — while the packet projection still marks that batch `settled`. `buildBillingCards` filters completed batches out, so only a caller building a card directly meets that.

The 80 is one module literal — `BILLING_READY_THRESHOLD` in `readiness.ts`, imported by `packets.ts` for its blockers — not the settings knob: `tenant_settings.progress_threshold_percent` and the matching `program_billing_rules` column both exist and no code reads either. Moving to a configured threshold means moving that literal and the dashboard metric to one source together.

## Rates and tracks

`domain/rates.ts` is ADR-001 **BB1**'s component table flattened to constants (TSF ₱160/day, New Normal ₱1,000, Insurance ₱100.80, Entrepreneurship ₱800, 8 nominal hours per session, plus per-qualification nominal hours and training cost). Per **BB1-prune** it holds current rates only — no `circular_no`, no `effectivity_date`; version safety lives in the batch snapshot, so a rate change must never be made by editing history.

The lookups are **null-returning, never defaulting**: `nominalHoursFor`, `tsfDaysFor` (nominal hours ÷ 8, rounded) and `trainingCostFor` return `null` for an unmapped qualification, and the caller shows `RATE_UNAVAILABLE` — "Rate unavailable for this qualification" — plus a `null` total and one packet blocker. `tsfDaysForBatch` prefers the batch's own snapshotted `totalSessions` when positive (ADR-001 **E2**), falls back to the qualification table, then `null`.

Two edges matter for a new qualification: the tables are keyed by exact string while `Batch.qualification` carries the free-text `qualification_title` (no FK to the `qualifications` registry, ADR-006 consequence), so any title not spelled like a table key takes the unavailable path; and only the Agricultural Crops ₱15,390 figure is verbatim from the source template — the other per-qualification costs are representative. The table is singular-fixed, whereas the migration's `scholarship_cost_schedule` keys every rate (`training_hours`, `training_days`, `training_cost`, `tsf_day_rate` default 160, `new_normal`, `insurance_fee`, `entrepreneurship_fee`) by program plus qualification, and nothing reads it.

`domain/tracks.ts` is the **TVI-scope** list: `tracksForProgram` always returns Training Cost and TSF/Allowance and appends Entrepreneurship only when `isCfsp(program)` (trimmed, case-insensitive `'CFSP'`); a TWSP batch has no Entrepreneurship tab because PAFSE routes it. The track `basis` captions — "60 training-day split", "calendar-duration split · nets ₱160/absence", "single payment · 3-day block" — portray ADR-001 §BB1's tranche schedules; they are not a computed ladder.

## The statement builder

`domain/statement.ts` — `buildStatement(batch, trackId, tenant)` — is the document engine, kept pure so the preview and the eventual `.docx` share one source. It builds the cover header (school, region, uppercased program banner, docTitle, `batch.rqmCode` or `null`, a training period from `trainingStart`/`trainingEnd` and `nominalHoursFor`), dispatches on the track, and finalizes with `totalLabel`, `grandTotal`, `grandTotalLabel`, `grandWords` and `unavailableReason`. `BillingStatementModal` is its only consumer: it re-derives in a `useMemo` keyed on batch, tenant and track, so nothing is memoized across track tabs. Scholars print `LAST, First MI`. On TWSP the TSF cover reads "Training Support Fund (TSF)" so it does not claim a New Normal component the program does not pay.

Math per track, all per scholar, then multiplied by the roster length:

| Track | Per-scholar total |
| --- | --- |
| `training_cost` | `trainingCostFor(qualification)` (flat) |
| `tsf_allowance` | `tsfDaysForBatch(batch) × ₱160` plus, **CFSP only**, ₱1,000 New Normal and ₱100.80 Insurance |
| `entrepreneurship` | ₱800 flat |

`tests/unit/billing-rates.test.ts` pins the arithmetic and the exact rendered strings: a 360-hour CFSP qualification gives 45 days ("TSF (45×₱160)", "TSF: 45 days at ₱160 a day, for 2 scholars"), ₱15,390 × 2 = ₱30,780, and the ₱800 entrepreneurship line.

**Absent and empty rosters are distinct cases.** `scholars_list === undefined` (never attached) yields `n = null`, a `null` grand total rendered "—", `grandWords` "—" and `unavailableReason` `ROSTER_NOT_LOADED`; a *loaded* empty roster keeps its honest zero, and the modal prints "No scholar roster available for this batch." for its zero-row table. A missing rate behaves the same way: `grandTotal: null` plus `RATE_UNAVAILABLE`, while the TSF summary still lists the components that do have a rate. `summary` lines and the `subtitle` restate the same arithmetic legibly so a reader can check the total without re-deriving the table.

`domain/amountInWords.ts` renders `grandWords` (**AmtWords**): "… Pesos and NN/100 only". A negative or non-finite amount collapses to "Zero Pesos only" rather than emitting a malformed string.

Not implemented, and a change must not assume them: ADR-001 **FF2**'s absence deduction on the final tranche, **entre**/**Flag-3x**'s exclusion of dual-trained scholars from the ₱800, tranche percentages, and signatory/letterhead/addressee from `tenant_settings` (columns exist, unread; the tenant record `buildStatement` takes carries only name and region).

## The packet projection

`domain/packets.ts` implements ADR-003 **P1**: a packet is a **projection** of `(batch_id, billing_type, tranche_no)`, not an entity and not an invoice — which is why NoLedger survives intact. The projection realizes the batch axis only: `buildPackets` emits one packet per batch, numbers a display-only `ref` as `PKT-NNN`, and strips a trailing " · Batch N" from `batchName`. Every identity field is derived and none is stored, so the ref is positional: it is stable only within a load, and `filterPackets` matches it alongside batch name, qualification, school code and program. The school code is "—" on every row because the route passes an empty map and `buildPackets` falls back per tenant.

The row's `amount` is the **TSF component only** — `batch.totalDays × ₱160 × batch.scholars` via `tsfAmount` — because Training Cost is not summed here; the column is headed "TSF amount". `totalDays` is a deprecated compatibility alias for the nullable `total_sessions`, defaulted to `0` by the mapper, so an unrecorded session count bills ₱0.

### State marks and blockers

`state` is derived, never read: `settled` when `batch.status === 'completed'` (its due label becomes "Settled"), otherwise `ready` when there are no blockers, otherwise `draft`. Only those three of ADR-003 **P2**'s five states are ever produced — `generated` (the one state that would append to `billing_records`) and `submitted` have no writer anywhere, and a reload re-derives the state rather than reading a store. Because the queue filters completed batches out, `settled` only shows on a direct caller.

Blockers are human sentences for four conditions: progress below `BILLING_READY_THRESHOLD`; an unavailable requirement catalog (`requirements.length === 0`, reported separately so an unevaluated checklist never reads as satisfied); unsatisfied supporting documents; and **no rate for the qualification** (`trainingCostFor(...) === null || tsfDaysForBatch(batch) === null`, one line even when both fail). Blockers are assembled independently of status, so a completed batch reads `settled` and still lists them. The `requirementsUnavailable` test looks at the raw list, not the stage-filtered docs, so a non-empty catalog with no pre-billing rows yields the unsatisfied-documents sentence with an empty list.

`summarizePackets` sums ready, pending, overdue and settled over the projection. Ready and pending exclude overdue packets while `overdue` collects every live overdue packet, so the overdue figure is not a subset double-count. "Recorded as paid" is an **observation** total (**P3**/**P6**): its sub-line says "from batches marked completed" because that is what the derivation reads, not a mark a person made.

### Pre-billing document scope

`PRE_BILLING_STAGES = ['aou', 'ntp', 'tip', 'train']` excludes `assess` and `bill` documents, because billing *produces* those and requiring them would make readiness circular and leave Generate permanently dead. `data/billing.ts` holds the same set as `SUPPORTING_DOC_STAGES` and additionally requires `r.critical`, so only critical pre-billing requirements reach the gate's denominator; the two sets are hand-kept duplicates, so widening one alone splits the queue's blockers from the gate.

Both surfaces route through `isDocOnFile` (`modules/documents/domain/compliance.ts`), the single document-compliance rule — see [documents and evidence](documents-and-evidence.md). It is `record !== null && status ∈ {verified, submitted}`: under ADR-004 **D4** an untracked requirement counts as not on file and so does `pending`, while `submitted` **is** satisfied (ADR-001 §7.2.4 accepts an uploaded manual attendance sheet). A packet doc keeps `'untracked'` as its own status (ADR-004 **D5**'s exception) and the detail panel prints "not tracked" rather than flattening it into `missing`. The double scope closure — stage filter inside `buildPacket`, the same filter again in `deriveDocReadiness` — means an empty list closes both gates independently.

### Due dates: the deadline is recorded, the packet date is not

`daysToDue` is `batch.daysToBilling`, derived by the mapper from the recorded `batches.billing_deadline` (`daysUntil(row.billing_deadline ?? null)`), so the packet holds no date of its own and `isOverdue` is `state !== 'settled' && Number.isFinite(daysToDue) && daysToDue < 0`. ADR-008 (**Accepted**, amending ADR-003 **P5** for the batch level only) makes that column a nullable date entered by a person (**BD1**), with null meaning "not recorded" (**BD2**) and never inferred from `end_date`, while leaving packet `due_date` derived (**BD5**). So what is derived is the countdown, not the deadline; reconciling a future per-tranche derivation with the batch commitment is a future ADR. The column is live while its migration `20261024110000` is unrecorded in the ledger and still carries `NOT APPLIED` in its header — hence the mapper's `row.billing_deadline ?? null`, so a database without the column degrades to "not recorded". See [batches and lifecycle](batches-and-lifecycle.md) and [data model and RLS](../architecture/data-model-and-rls.md).

The label set is "Nd past due" / "Due today" / "Due tomorrow" / "Due in Nd", plus two non-countdown cases: "Settled" for a completed batch, and **"No deadline recorded"** for a non-finite `daysToDue` — the mapper's `Infinity` sentinel for a null or unparseable date. `tests/unit/billing-rates.test.ts` pins that label and that such a packet is not overdue, so it counts in the ready/pending tiles but never in `overdue`.

### Packet lifecycle

The state set is ADR-003 **P2**'s. The screen labels it to match: `draft` → "Awaiting docs", `ready` → "Ready", `generated` → "Generated", `submitted` → "Submitted", `settled` → "Recorded paid"; an overdue packet overrides the label with "Overdue" plus the `missing` tone. All five states carry an icon as well as text (never colour alone), with the chip tone `verified`/`pending`/`submitted`/`na`.

```mermaid
stateDiagram-v2
    [*] --> draft: a blocker is present
    [*] --> ready: no blockers
    draft --> ready: the last blocker clears (re-derived on reload)
    ready --> draft: a blocker appears (re-derived on reload)
    ready --> generated: P2 writes a billing_records snapshot
    generated --> submitted: a coordinator records it outside the app (P3)
    submitted --> settled: a coordinator records payment outside the app (P3)
    ready --> settled: today, batch.status becomes completed
    draft --> settled: today, batch.status becomes completed
    note right of ready
        draft, ready and settled are re-derived on every read.
        generated and submitted have no writer anywhere.
    end note
```

Solid arrows are what `buildPacket` can produce; the rest are ADR-003 **P2**/**P3** targets. Because state is re-derived on each read, the draft ⇄ ready edge is a gain or loss of blockers, not a stored transition, and completion is the only way a packet leaves `ready` today.

## The data projection

`data/billing.ts` assembles the screen's inputs: `deriveDocReadiness` (critical pre-billing requirements only), then `billingGate`, `tracksForProgram` and `resolveTenant`. `BillingCard` carries the whole `Batch` because the modal needs it. `resolveTenant(batch.tenantId, [])` is called with an **empty tenant list**, so the statement header prints the raw tenant UUID as the school name and leaves the region blank — rule 6 forbids leaking internal IDs to the UI; passing the route's tenant list is the fix. `buildBillingCards` drops completed batches, sorts ready-first then by descending progress, and maps `visible` so the queue and the gate lookups cannot disagree.

**The route never attaches the learner roster.** `scholars_list` is optional enrichment, not part of the batches snapshot, and `attachRoster` is called only by the report route — so on this screen `buildStatement` sees `undefined`, prints the "No scholar roster available" table and a "—" total with `ROSTER_NOT_LOADED`, not a ₱0.00 figure.

**The catalog gap is the standing blocker.** The route still passes `const documentRequirements = []` (and an empty `schoolCodes` map) with a comment claiming `Batch` carries no program id — but `Batch.programId` exists and `Batch.documentRequirements` is mapped from the embedded `scholarship_programs.program_document_requirements` select, which the documents route already resolves into a catalog. Until billing reads it, the gate and every packet blocker stay closed on a live database, and the closed gate is what disables both generate actions.

## Route and access

`app/(dashboard)/t/[tenantCode]/(sections)/billing/page.tsx` is a thin Server Component: `requireScope`, profile snapshot, trainer redirect, tenant-access fold-in, `getBatchesSnapshot`, then packets and cards from the same array (`selectBatchesForDisplay(snapshot)`), so the two projections can never disagree about which batches exist. Every early return sits above `buildPackets`, covering `?state=denied|sync-failed|empty`, a failed snapshot and `no-tenant-access`, which is why the view can assume a non-empty packet list. `app/(dashboard)/billing/page.tsx` is only a `legacyRoute('billing')` forwarder with search params intact.

**The trainer denial** runs on `resolveTrustedRole(dbRole)` — `profiles.role` only — and `redirect('/trainer')` fires **before** the batch fetch, so no billing figure is serialized into a trainer's payload (rule 5; see [tenant scoping and role authority](../workflows/tenant-scoping-and-role-authority.md)). `?role=` is presentation only: `toOfficeRole(await resolveRouteRole(params, dbRole))` runs after the redirect, and `toOfficeRole` narrows anything non-office — including a previewed `trainer`, for which the view has no variant — to read-only `viewer`.

`canWrite` (`role !== 'viewer'`) hides the header's Generate and the panel's Preview and shows a read-only banner; RLS is the boundary. `billing_records` is live (migration `20260910120000` is applied and verified), with SELECT granted to an explicit `admin, coordinator, viewer` allowlist — deliberately **not** `can_read_batch`, which would admit an assigned trainer — and INSERT to `can_manage_tenant`, with no UPDATE or DELETE policy, so append-only is enforced by the database rather than convention. Guard ordering follows rule 19: the denied preview returns first, then `syncFailed && batches.length === 0` returns the retry state **before** the empty and `no-tenant-access` branches.

### The queue view

The view is a thin client island. It owns selection (packet `ref`), the search box and the open preview, but no rule. Selection is `filtered.find(ref) ?? filtered[0]` — the first *filtered* row — so changing the query silently changes which packet the detail panel describes. Its one join is `cards` to packets on `batchId`, and both the header's "Generate packet" and the panel's "Preview statement" are gated on the joined card's `gate.ready` (the header falling back to the first generable card), so the packet state chip never decides generability. The header button is separately disabled when `summary.readyCount === 0` or no `cards` were passed, and `openPreview` re-checks `gate.ready`.

Both actions land on the same modal, whose footer offers only "Close preview" — every close path toasts "Preview only. Nothing was saved. Nothing was submitted to TESDA.", so nothing reaches `billing_records`. "Export summary", "Review documents" and "Flag for follow-up" have no handler, so P4's in-app follow-up is copy today. Copy carries the rule: the preview footer reads "Internal working copy · TESDA SIS and BSRS remain authoritative" and the queue's closing callout says generation appends a snapshot and never overwrites one — any new copy inherits ADR-003 **P3** (no TESDA approval or official-submission implication, rule 27).

Rows are `tabIndex={0}` with Enter/Space activation and mark the current row with `aria-current` rather than `aria-selected`, because the table is not a `role="grid"` promising arrow-key navigation; the detail aside is `aria-live="polite"`, so the blocker sentence is announced when selection moves.

## Failure modes worth knowing

- **Merging the two readiness signals** — the alert row then claims document readiness it never checked.
- **Adding `assess`/`bill` to `PRE_BILLING_STAGES`** — Generate goes dead for every batch; **widening one of the two stage sets** splits blockers from the gate denominator.
- **Treating untracked as satisfied** — do not "fix" ADR-004 by mapping untracked to `submitted`.
- **A qualification title that is not a table key** — now visibly bills as "Rate unavailable" with a blocker rather than silently; add the key spelled as the batch's `qualification_title`.
- **Adding an UPDATE or DELETE policy to `billing_records`** — the append-only guarantee is the *absence* of those policies, and the log has no application writer yet.
- **Assuming a stored state or a ledger** — state is re-derived each read; nothing persisted.
- **Reading the packet `amount` as the bill** — TSF only, over a deprecated `totalDays` that defaults to 0.
- **Treating `Infinity` as a countdown** — a batch with no recorded deadline must read "No deadline recorded" and never count as overdue.

## Planned surface and neighbours

- No writer for `generated`: `.docx` population (ADR-001 §W1) and the append-only `billing_records` snapshot. The table, its unique `(tenant_id, batch_id, billing_type, tranche, version)` key and its policies are live; no module queries or writes them.
- The 20/50/80 (`7.2.3`) TSF and Training Cost tranche ladder with per-tranche checklists (**LL1**) — the screen shows one compound gate.
- Billing reading `Batch.documentRequirements`, a real tenant list and school-code map, a roster on the batch (`attachRoster` is called only by the report route, whose fetch is already ordered `last_name`, `first_name`, `id`, satisfying ADR-001 **Order**), a `billing_records` store behind the same `BillingCard` shape, FF2, Flag-3x, and signatory/letterhead population from `tenant_settings`.

Tests: `tests/unit/billing-readiness.test.ts` pins the gate matrix, `tests/unit/billing-rates.test.ts` pins track captions, the exact statement strings, the null-rate and roster-not-loaded semantics, `tsfDaysForBatch` precedence, the single packet rate blocker and the "No deadline recorded" label, `tests/unit/bill-tone.test.ts` pins the billing-block tones, and `tests/unit/batches.test.ts` covers the `billing_deadline` mapper. Still unpinned: `pesosInWords`, `tsfAmount` and `buildStatement`'s per-track totals beyond the two fixtures above — a golden-file fixture per track is the cheapest real protection.

The document status ladder is [documents and evidence](documents-and-evidence.md); the batch-level `billing_deadline`, `daysToBilling`, urgency and ADR-008 belong to [batches and lifecycle](batches-and-lifecycle.md); the report route's roster fetch to [reporting and export](../workflows/reporting-and-export.md). UI token and typography rules are `RULES.md` §4.
