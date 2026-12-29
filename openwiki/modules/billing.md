---
type: module
title: Billing — Document Engine, Readiness Gate and Packet Queue
description: Billing as a document-generating engine under ADR-001 and its ADR-003 packet-queue amendment — the rate reference and its null-rate contract, the statement builder, the two readiness signals, the derived packet projection, recorded vs derived due dates under ADR-008, guard ordering, and what is still unbuilt.
tags: [billing, packets, readiness-gate, statements, adr-001, adr-003, adr-004, adr-008, fr-09]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-29T07:18:23.836Z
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
  - id: openwiki-source-fa1460427741e716baf8631a
    resource: repo://modules/batches/data/batches.ts
  - id: openwiki-source-ad910b8b276ad30bfcde3f16
    resource: repo://modules/batches/data/learners.ts
  - id: openwiki-source-b465e228246df6e8641b81df
    resource: repo://modules/batches/domain/urgency.ts
  - id: openwiki-source-3301966e0c11cef07712db36
    resource: repo://modules/batches/ui/billTone.ts
  - id: openwiki-source-9a24e697708df788c06f44e3
    resource: repo://modules/billing/data/billing.ts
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
  - id: openwiki-source-bd48892717b83e124fb024a
    resource: repo://tests/unit/status-render.test.ts
  - id: openwiki-source-4a8c4e61ab290d00b22b6541
    resource: repo://tests/unit/urgency.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-11T11:52:07.506Z" }
---
# Billing — Document Engine, Readiness Gate and Packet Queue

Billing is the one workflow where a wrong number lands on a document a school signs. ADR-001 (**V2**/**W1**/**AA2**) made billing a **document-generating engine**: the app populates the school's own `.docx` templates for Training Cost, TSF/Allowance and Entrepreneurship. The Assessment Center bills the Assessment Fee separately, so it is out of scope and deliberately absent from the `billing_type` enum. The enum mirrors `BillingTrackId` exactly, so the mapper needs no enum bridge ([migration](../../supabase/migrations/20260910120000_add_adr001_billing_domain.sql), [tracks.ts](../../modules/billing/domain/tracks.ts)). Every status on this screen is internal only — TESDA SIS/T2MIS/BSRS stay authoritative (ADR-003 **P3**, `RULES.md` rule 27/rule 30).

ADR-003 (Accepted) amends ADR-001 §4 (`RULES.md` rule 30) by adding a *packet queue* over the engine — a tracking surface only — while explicitly upholding **NoLedger** (no envelope, no balance, no over-billing guard; the TESDA Provincial Office reconciles) and **JJ1** (alerts computed on read; no cron, no email). Neither the queue nor the statements it opens get a store of their own. Where ADR-003 could not keep the Figma wording, it deviated in the open and the code keeps the deviation: "invoice" → "packet", "Send reminder" → "Flag for follow-up" (**P4**), "Paid this cycle" → "Recorded as paid" (**P3**/**P6**). Do not re-sync the design's labels back over them; `BillingQueueView.tsx`'s header comment lists the same deviations so a reviewer meets them at the source.

Identifiers inside the module still say "packet" (**P1**'s word for the projection) and "statement" (what ADR-001 V2 generates); the row is not an invoice and the modal produces no file.

`modules/billing/` splits into pure `domain/` rules (rates, tracks, statement, amount-in-words, readiness, packets), a `data/` projection, and `ui/` (the queue and the statement modal). Everything is a deterministic function of a batch — the whole module is testable against a fixed fixture without a database, and `domain/` stays I/O-free (rule 14).

## Two readiness signals that must never be merged

`domain/readiness.ts` exports both, and the split is the module's most-regressed invariant (restated in `modules/billing/README.md`):

- **`isBillingReady(batch)`** — `status === 'ongoing' && progressPct >= BILLING_READY_THRESHOLD` (80). Threshold only, no document component. This is the **prep signal**: `modules/batches/domain/alerts.ts` renders the green "reached the billing progress threshold" row and the batch surfaces render it as a badge. Touching no documents, it says nothing about whether the paperwork is in hand, so no alert or badge copy may claim readiness to bill — the alert's own text ("reached the billing progress threshold") is the wording to copy.
- **`billingGate(batch, docs)`** — ADR-001 §Ready: threshold reached **and** every required supporting document on file. It returns `thresholdMet`, `docsVerified`, the counts, and `ready` so the UI can show each half with its own text and icon (rule 23). This is the generate-gate.

Merging them fails in both directions: folding documents into `isBillingReady` silences every dashboard badge for a reason it does not display, and dropping the document half lets a document-less batch generate a statement.

`docsVerified` requires `requiredTotal > 0`, so an empty requirement catalog reads **not verified**, never auto-ready. `tests/unit/billing-readiness.test.ts` pins all four combinations including the zero-requirement case.

Where the halves meet: `billingGate`'s `thresholdMet` *is* `isBillingReady`, so a **completed** batch has `ready: false` even at 100 % with a full document set — while the packet projection still marks that batch `settled`. `buildBillingCards` filters completed batches out of the card list, so only a caller building a card directly meets that.

The 80 is now a single module literal — `packets.ts` imports `BILLING_READY_THRESHOLD` instead of declaring its own — but it is still not the settings knob: `tenant_settings.progress_threshold_percent` and `program_billing_rules.progress_threshold_percent` both exist and no code reads either. A tenant-configured threshold would need the literal and the dashboard's metric to move to one source together, or the numbers disagree for that tenant.

## The rate reference and its null-rate contract

`domain/rates.ts` is ADR-001 **BB1**'s component table flattened to constants (TSF ₱160/day, New Normal ₱1,000, Insurance ₱100.80, Entrepreneurship ₱800, ₱8 nominal session hours, plus per-qualification nominal hours and training cost). Per **BB1-prune** it holds current rates only — no `circular_no`, no `effectivity_date`. Version safety lives in the batch snapshot, so a rate change must never be made by editing history.

Every lookup answers `null` for a qualification the table does not know, never a guessed default:

- `nominalHoursFor` → nominal hours or `null`; `tsfDaysFor` → `Math.round(hours / 8)` or `null`; `trainingCostFor` → per-scholar cost or `null`.
- `tsfDaysForBatch(batch)` → the batch's own snapshotted `totalSessions` when it is finite and positive (ADR-001 **E2**), else `tsfDaysFor(qualification)`, else `null`.

So an unmapped qualification is *visible* rather than billed at a stand-in: the statement carries `RATE_UNAVAILABLE` ("Rate unavailable for this qualification") and a `—` total, and the packet takes a rate blocker (below). Because the keys are matched by exact string while `Batch.qualification` carries the free-text `qualification_title` (no FK to the `qualifications` registry), any live title spelled differently from a table key lands on this path — now honestly unpriced rather than silently mispriced.

Only the Agricultural Crops ₱15,390 figure is verbatim from the source template; the other per-qualification costs (and Cookery's 320 hours) are representative until the data catches up, and the table is singular-fixed. The rate source the migration already creates is `scholarship_cost_schedule` (`training_hours`, `training_days`, `training_cost`, `tsf_day_rate` default 160, `new_normal`, `insurance_fee`, `entrepreneurship_fee`, keyed program + qualification); nothing reads it, and `rates.ts` keeps one qualification table where the schema keeps a program axis too. The file's own comment names that future table `program_qualification_rates`, a name no migration defines.

## Tracks: Entrepreneurship is CFSP-only

`domain/tracks.ts` is the **TVI-scope** list. `tracksForProgram` always returns Training Cost and TSF/Allowance and appends Entrepreneurship only when `isCfsp(program)` — a trimmed, case-insensitive `'CFSP'` compare. TWSP routes Entrepreneurship through PAFSE, so on a TWSP batch the tab simply does not exist rather than rendering empty. The migration states the same scope from the other side: adding an assessment member to `billing_type` "would imply the app generates billing it must not generate".

One `docTitle` is program-aware at build time: on TWSP the TSF cover reads "Training Support Fund (TSF)" instead of the CFSP title that would claim a New Normal component the program does not pay. Cover copy is compliance copy, not cosmetic.

## The statement builder

`domain/statement.ts` — `buildStatement(batch, trackId, tenant)` — is the whole document engine, kept pure so the preview and the eventual `.docx` share one source of truth. It builds the cover header (school, region, uppercased program banner, docTitle, `batch.rqmCode` or `null`, a training period), dispatches on the track, and finalizes with `totalLabel`, `grandTotal`, `grandTotalLabel`, `grandWords` and `unavailableReason`. `BillingStatementModal` is its only consumer: it re-derives through a `useMemo` keyed on batch, tenant and track, so nothing is memoized across track tabs.

Scholars are printed `LAST, First MI` via a local `scholarName`, uppercasing the surname and leaving the given name as provided — a cousin of the roster ordering rule, not a substitute for it.

Math per track, all per scholar:

| Track | Per-scholar total |
| --- | --- |
| `training_cost` | `trainingCostFor(qualification)` (flat) — the artefact reproduces the source docx exactly |
| `tsf_allowance` | `tsfDaysForBatch(batch) × ₱160` plus, **CFSP only**, ₱1,000 New Normal and ₱100.80 Insurance |
| `entrepreneurship` | ₱800 flat |

`tsfDaysForBatch` prefers the batch's own snapshotted session count and consults the qualification table only when the snapshot is absent, so 45 sessions → 45 × ₱160 = ₱7,200, ADR-001 §BB1's worked example. Each per-scholar figure is then multiplied by the roster length for the grand total.

**A total is either complete or absent.** `grandTotal` is `number | null`: `null` when no rate is available (`RATE_UNAVAILABLE`) or the roster was never attached (`ROSTER_NOT_LOADED`), and then `grandTotalLabel` and `grandWords` are `"—"` while `unavailableReason` joins the reasons; the modal prints "Total unavailable: …" instead of amount-in-words. TSF is one per-scholar figure, so a missing TSF day count nulls the total rather than summing a partial one — though the summary still prices the CFSP components it can. The one honest zero is a *loaded* empty roster: `scholars_list: []` gives `grandTotal: 0` with no reason, while `scholars_list === undefined` gives a zero-row table, `"—"` in the pax cell and a missing-roster reason.

`summary` lines and `subtitle` restate the same arithmetic legibly (`"TSF: 45 days at ₱160 a day, for 17 scholars"`, `"₱7,200.00 per scholar · 17 pax"`) so a reader can check the total without re-deriving the table.

The modal survives the empty roster with its own sentence — "No scholar roster available for this batch." — and the RQM cell falls back to "Not recorded" rather than a synthesized code. `scholars_list` is **not** part of the batches snapshot — `shared/types.ts` classes it as enrichment-derived and only the report route attaches it via `attachRoster`, whose roster fetch is already ordered `last_name`, `first_name`, `id`, satisfying ADR-001 **Order**. The billing route never attaches it, so every statement on this screen previews with a zero-row table, a missing-roster reason and a `—` total.

Not implemented, and a change must not assume them: ADR-001 **FF2**'s absence deduction on the final tranche (no per-scholar absence count is passed in), **Entre**/**Flag-3x**'s exclusion of dual-trained scholars from the ₱800, tranche percentages, and signatories/letterhead/addressee from `tenant_settings` (the columns exist — `prepared_by`, `approved_by`, `letterhead_ref`, `addressee` — but `buildStatement` never reads them, and the tenant record it does take carries only name and region). The "60 training-day split", "calendar-duration split" and "single payment · 3-day block" captions on the tracks portray the ADR's tranche schedules; they are not a computed ladder, and each names only one band of it.

`domain/amountInWords.ts` renders `grandWords` (**AmtWords**): "… Pesos and NN/100 only", centavos padded to two digits. A negative or non-finite amount collapses to "Zero Pesos only" rather than emitting a malformed string.

## The packet projection

`domain/packets.ts` implements ADR-003 **P1**: a packet is a **projection** of `(batch_id, billing_type, tranche_no)`, not an entity and not an invoice — which is why NoLedger survives intact. `buildPackets` emits one packet per batch and numbers the display-only `ref` as `PKT-NNN`; every identity field is derived, and the table stores none of them. `batchName` additionally strips a trailing " · Batch N" so the row does not repeat the section the ref already implies.

The TSF day rate and the progress threshold are *imported*, not re-declared: `TSF_DAY_RATE` from `rates.ts` and `BILLING_READY_THRESHOLD` from `readiness.ts`, so the queue's amount and blocker copy move with the statement and the gate.

Two consequences of the derivation being incomplete:

- **One packet per batch.** The type and tranche axes are named in the key but not in the projection, so a batch that will eventually bill three documents (and, under ADR-001 §4.1/§4.2, several tranches) bills one row.
- **The ref is positional.** It is stable only by position, so `filterPackets` matches a number that means nothing outside the screen — and renumbering on the next load means a ref copied out of one session can point at a different batch. Searching `INV-042` (the design's label) finds nothing. The search box really matches ref, batch name, qualification, school code and program; the school code is `"—"` for every row because the route passes an empty map, `buildPackets` falls back per tenant, and `buildPacket` stores that fallback.

The row's `amount` is the **TSF component only** — `totalDays × ₱160 × scholars`, via the module's own `tsfAmount` (the source comment says the Training Cost half needs the per-qualification cost schedule the batch does not carry). Training Cost is therefore not summed, so on a TWSP batch the "TSF amount" column misstates what will be billed on that track and all four tiles understate the total. `totalDays` is itself a **deprecated** compatibility alias for `total_sessions`, defaulted to `0` when absent, so an unrecorded session count bills ₱0 — and because the row reads the alias while the statement reads `tsfDaysForBatch`, the two can still disagree for the same batch even with one rate constant.

`state` is derived, never read. In order: `settled` when `batch.status === 'completed'` (the due label then becomes "Settled") — an ADR-002 prototype portrayal, since no state store exists; the queue filters completed batches out anyway, so in practice `settled` only shows on a caller that builds a packet directly. Otherwise `ready` when `blockers` is empty, `draft` when it is not.

Blockers are human sentences assembled from three independent facts: progress below `BILLING_READY_THRESHOLD`, supporting documents not on file, and a qualification the rate reference cannot price — `trainingCostFor(qualification) === null || tsfDaysForBatch(batch) === null` adds "No rate is set for this qualification.", one line rather than two. If the requirement list is empty the blocker is "catalog unavailable" instead — an unevaluated checklist must never look satisfied. The detail panel prints `blockers.join(' ')` and is the only place a reader learns why a packet is stuck. Blockers do not depend on status, so a completed batch is `settled` and still lists them.

`summarizePackets` sums over the projection into four tiles. Ready and pending both exclude overdue packets, while `overdue` collects every live overdue packet — a deliberate bucketing, so the overdue figure and its count are not a subset double-count. "Recorded as paid" is an **observation** total (**P3**/**P6**): the tile's sub-line says "from batches marked completed" because that is what the derivation reads, not a mark a person made. The source comment flags the day the wording must change.

### Pre-billing document scope

`PRE_BILLING_STAGES = ['aou', 'ntp', 'tip', 'train']` deliberately excludes `assess` and `bill` stage documents, because billing *produces* those and requiring them would make readiness circular and leave Generate permanently dead. `data/billing.ts` holds the same set as `SUPPORTING_DOC_STAGES` and additionally requires `r.critical`, so only critical pre-billing requirements reach the denominator. The two sets are hand-kept duplicates; widening one alone splits the queue's blockers from the gate.

Both surfaces route through `isDocOnFile` (`modules/documents/domain/compliance.ts`), the single document-compliance rule — see [documents and evidence](documents-and-evidence.md) for the state machine. That predicate is `record !== null && status ∈ {verified, submitted}`. Under ADR-004 **D4** gating inverts the measurement rule: an **untracked** requirement reads as not on file, never satisfied, and so does `pending`. `submitted` **is** satisfied — ADR-001 §7.2.4 accepts an uploaded manual attendance sheet as billing evidence, so verification is not a release blocker. A packet doc keeps `'untracked'` as its own status (ADR-004 **D5**'s one exception) and renders "not tracked" rather than flattening into `missing`, which would assert a document is absent that nobody ever recorded.

Note the double scope closure: the queue filters by stage inside `buildPacket` while `deriveDocReadiness` filters the same list again. An empty list closes both gates independently — neither opens on an unloaded catalog. The `requirementsUnavailable` check tests raw `requirements.length`, not the stage-filtered list, so a non-empty catalog with no pre-billing rows falls through to the unsatisfied-documents branch instead of the catalog-unavailable sentence; that branch yields "0 … not yet on file: …" with an empty list.

### Due dates: the deadline is recorded, the packet date is not

`daysToDue` is `batch.daysToBilling`; the label is "No deadline recorded" for a non-finite count and otherwise "Nd past due" / "Due today" / "Due tomorrow" / "Due in Nd". The packet stores no date of its own and `isOverdue` is `state !== 'settled' && Number.isFinite(daysToDue) && daysToDue < 0`, so the screen inherits the route's "Data as of" stamp instead of drifting.

What is derived is now the *countdown*, not the deadline. ADR-008 (Accepted, amending ADR-003 P5 for the batch level only) makes **`batches.billing_deadline`** a nullable date entered by a person (**BD1**) and leaves packet `due_date` untouched (**BD5**), so the countdown reads a recorded column and the screen has no derivation of its own. **Null means "not recorded"** (**BD2**), never "no deadline" and never inferred from `end_date`. Two consequences for this screen:

- BD5 deliberately sanctions today's arrangement rather than blessing it as final: a per-packet due date derived from the tranche schedule is still the target, and if the two must reconcile that is a future ADR. Do not derive a second, quiet date here without revising ADR-008.
- The column is live but the migration is not in the ledger: `supabase/migrations/README.md` records `20261024110000_add_dashboard_operational_fields` as recorded ❌ with objects only partly checked, and `lib/supabase/database.types.ts` carries `billing_deadline` by hand. ADR-008's Accepted status plus the live column are the evidence, not the version row — and rule 36 still forbids statements against the project without permission. The mapper reads `row.billing_deadline ?? null` precisely so a database without the column degrades to "not recorded", and `tests/unit/batches.test.ts` pins the null, unparseable and absent-column cases. See [data model and RLS](../architecture/data-model-and-rls.md).

`daysToBilling` comes from the mapper's `daysUntil(row.billing_deadline ?? null)`, which returns an `Infinity` sentinel for a null *or unparseable* date. A batch with **no recorded deadline** therefore carries `daysToDue: Infinity` and renders "No deadline recorded" — BD2's explicit unavailable state — while counting as neither ready-pending nor overdue. `tests/unit/billing-rates.test.ts` pins that label and the not-overdue result, `urgencyTier` reads the sentinel as `muted`, and `deriveBillTone` gives `muted` the neutral info tone that `tests/unit/bill-tone.test.ts` pins as never red. How `urgencyTier`, BD4's `hasOpenBillingObligation` and the deadline itself behave elsewhere belong to [batches and lifecycle](batches-and-lifecycle.md).

### Packet lifecycle

The state set is ADR-003 **P2**'s. Only `ready → generated` would append to `billing_records`; `submitted` and `settled` are a person's marks (**P3**). Of the five states, only `draft`, `ready` and `settled` are ever produced by `buildPacket` — nothing in the UI produces `generated` or `submitted`, and closing the preview toasts "nothing was saved... nothing was submitted to TESDA".

```mermaid
stateDiagram-v2
    [*] --> draft: a blocker is present
    [*] --> ready: no blockers
    draft --> ready: the last blocker clears (re-derived on reload)
    ready --> draft: a blocker appears (re-derived on reload)
    ready --> generated: P2 writes a billing_records snapshot
    generated --> submitted: coordinator records it outside the app (P3)
    submitted --> settled: coordinator records payment outside the app (P3)
    ready --> settled: today, batch.status becomes completed
    draft --> settled: today, batch.status becomes completed
    note right of ready
        draft, ready and settled are re-derived on every read.
        generated and submitted have no writer anywhere.
    end note
```

Solid arrows are what `buildPacket` can actually produce; the others are ADR-003 **P2**/**P3** targets with no writer in the module. Because the state is re-derived on each read, the draft ⇄ ready edge is a gain or loss of blockers, not a stored transition — and the completion edge is the only way a packet ever leaves `ready` today.

The screen labels the states to match: `draft` prints "Awaiting docs", `ready` "Ready", `generated` "Generated", `submitted` "Submitted", `settled` "Recorded paid". An overdue packet overrides the label with "Overdue" plus the `missing` tone; `ready` gets `verified`, `settled` the muted `na`, `generated`/`submitted` `submitted`, and `draft` `pending`. All five states carry an icon as well as text.

## The data projection

`data/billing.ts` is the only place the screen's inputs are assembled: `deriveDocReadiness` (critical pre-billing requirements only, via `isDocOnFile`), then `billingGate`, `tracksForProgram` and `resolveTenant`. `BillingCard` carries the whole `Batch` precisely because the statement modal needs it.

`resolveTenant(batch.tenantId, [])` is called with an **empty tenant list**, so the statement header prints the raw tenant UUID as the school name and leaves the region blank. Rule 6 forbids leaking internal IDs to the UI; this is a known breach on a document-shaped surface, not a design choice — passing the route's `resolved.profile.tenants` is the fix.

`buildBillingCards` drops completed batches (their billing is history) and sorts ready-first, then by descending progress. It maps `visible`, not `batches`, so a forced-empty preview empties the queue *and* the gate lookups together — one array, no chance of a card whose packet is missing.

**The catalog gap is vestigial by now.** The route still passes `const documentRequirements = []` (and an empty `schoolCodes` map) with a comment claiming `Batch` carries no program id — but `Batch.programId` now exists and `Batch.documentRequirements` is mapped from the embedded `scholarship_programs.program_document_requirements` select, and the documents route already builds its catalog with `requirementCatalogOf(batches)` over the same field. Until billing reads it, the gate and every packet blocker stay closed for every batch on a live database; the closed gate is what disables both generate actions, so a live queue merely *looks* calm.

## Route and access

`app/(dashboard)/t/[tenantCode]/(sections)/billing/page.tsx` is a thin Server Component — sequence: `requireScope`, profile snapshot, the trusted-role redirect, tenant-access fold-in, `getBatchesSnapshot`, then packets and cards. Packets are built from `selectBatchesForDisplay(snapshot)` (which is `[]` on any non-`ok` snapshot) and cards from the same array, so the queue and the gate lookups can never disagree about which batches exist. Every early return sits above `buildPackets`, so all four forced/preview arm-branches — `?state=denied|sync-failed|empty`, the snapshot's own `sync-failed`, and `no-tenant-access` — are handled here, which is why the view can assume a non-empty packet list. `app/(dashboard)/billing/page.tsx` is only a `legacyRoute('billing')` forwarder to the caller's default school, with search params intact.

**The trainer denial** runs on `resolveTrustedRole(dbRole)` — `profiles.role` only — and `redirect('/trainer')` fires **before** the batch fetch, so no billing figure is ever serialized into a trainer's payload (rule 5, the omission half; see [tenant scoping and role authority](../workflows/tenant-scoping-and-role-authority.md)). `?role=` is presentation only: `toOfficeRole(await resolveRouteRole(params, dbRole))` runs *after* the redirect and picks the render variant, so a real trainer adding `?role=admin` still lands on `/trainer`. `resolveRouteRole` prefers the `?role=` override and otherwise falls through to the trusted role; `toOfficeRole` narrows anything that is not an office role — including a previewed `trainer`, for which the view has no variant — to read-only `viewer`.

`canWrite` (`role !== 'viewer'`) hides the header's Generate and the panel's Preview, and a viewer also gets an inline read-only banner. RLS is the boundary and is stricter than the gate. The `billing_records` policies grant SELECT to an explicit `admin, coordinator, viewer` allowlist — deliberately **not** `can_read_batch`, which would admit an assigned trainer whom rule 5 keeps away from financial fields — and INSERT to `can_manage_tenant`, with no UPDATE or DELETE policy, so append-only is enforced by the database rather than convention. The migration comment anticipates the usual "tidy-up": adding either policy back turns a generation log into a mutable ledger. The table is live (the migration is recorded as applied), but nothing writes it yet.

Guard ordering follows rule 19: the `forcedState === 'denied'` preview returns first, then `syncFailed && batches.length === 0` returns the retry state **before** the "No batches to bill yet" and `no-tenant-access` branch, so a failed fetch can never read as an empty queue.

### The queue view

The view is a thin client island over those two projections. It owns selection (packet `ref`), the search box and the open preview, but no rule. Its selection is `filtered.find(ref) ?? filtered[0]` — the first *filtered* row — so changing the query silently changes which packet the detail panel describes. Its one join is `cards` to packets on `batchId`, and it gates both the header's "Generate packet" and the panel's "Preview statement" on `gate.ready`; the header falls back to the first generable card. Choosing from either therefore means the same thing; neither action trusts the packet state chip. The header button is separately disabled when `summary.readyCount === 0` or no `cards` were passed at all, and `openPreview` re-checks `gate.ready`, so a missing or unready card makes the action inert rather than wrong.

Both actions land on the same modal, and the modal's footer offers only "Close preview" — there is no save or generate step behind it, so nothing reaches `billing_records`. The header's "Export summary" button has no handler and does not download anything (the download path is [reporting and export](../workflows/reporting-and-export.md)); the panel's "Review documents" and "Flag for follow-up" have no handler either, so P4's in-app follow-up is copy today, not behaviour.

Table rows are `tabIndex={0}` with Enter/Space activation and mark the current row with `aria-current` — not `aria-selected`, because the table is not declared a `role="grid"` and would then promise arrow-key navigation it does not implement. The detail aside is `aria-live="polite"`, so the blocker sentence is announced when selection moves.

Footer copy carries the rule rather than the design's framing: the preview footer reads "Internal working copy · TESDA SIS and BSRS remain authoritative", the modal subtitle is "internal working copy", and the queue's closing callout explains that generation appends a snapshot and never overwrites one. Any new copy here inherits ADR-003 **P3** — no TESDA approval or official-submission implication (rule 27). No UI element gets colour alone: state is always text plus icon.

## Failure modes worth knowing

- **Merging the two signals** — see above; also makes the alert row claim document readiness it never checked.
- **Adding `assess`/`bill` to `PRE_BILLING_STAGES`** — Generate goes dead for every batch.
- **Widening only one of the two stage sets** — the queue's blockers and the gate's denominator stop describing the same documents.
- **Treating untracked as satisfied** — a batch whose catalog never mentioned a document passes a gate nobody verified; do not "fix" this by mapping untracked to `submitted`.
- **Re-introducing a default rate** — the lookups now answer `null`; a 360-hour / ₱15,000 fallback would silently bill a stand-in again. Add the table key (spelled as the batch's `qualification_title`) instead.
- **Treating a `null` total as zero** — `grandTotal: null` means "no rate / no roster" and renders `—`; only a loaded empty roster is a genuine ₱0.
- **Reading the packet `amount` as the bill** — it is TSF only, over the deprecated `totalDays` alias that defaults to 0, and it does not read `tsfDaysForBatch` the way the statement does.
- **Adding an UPDATE or DELETE policy to `billing_records`** — the append-only guarantee is the *absence* of those policies.
- **Assuming a stored state or a ledger** — nothing is persisted: state is recomputed each read, and Generate writes no `billing_records` row yet.
- **Deriving a packet due date from the tranche schedule without revising ADR-008** — BD5 leaves today's `billing_deadline` countdown sanctioned, but a second derivation must not quietly disagree with BD3's urgency read.

## Planned surface — do not assume it exists

- Any writer for `generated`: `.docx` population (ADR-001 §W1) and the append-only `billing_records` snapshot. The table, its unique `(tenant_id, batch_id, billing_type, tranche, version)` key and its policies are live; no code queries or writes them.
- The 20/50/80 (`7.2.3`) TSF and 5.1.x Training Cost tranche ladder with per-tranche checklists (**LL1**); the screen shows one compound gate.
- Billing reading `Batch.documentRequirements`, a real tenant list and school-code map, a roster on the batch, a `billing_records` fetch behind the same `BillingCard` shape, FF2 absence deduction, Entre/Flag-3x dual-training exclusion, a settings-sourced progress threshold, and signatory/letterhead population from `tenant_settings`.

Tests: `tests/unit/billing-readiness.test.ts` pins the gate matrix, `tests/unit/billing-rates.test.ts` pins the statement's exact labels and summaries, the unmapped-qualification path (null total, reason, single rate blocker), roster-not-loaded versus loaded-empty, `tsfDaysForBatch`'s snapshot preference and the "No deadline recorded" label, `tests/unit/bill-tone.test.ts` pins the billing-block tones, `tests/unit/urgency.test.ts` pins the muted reading of a missing deadline, and `tests/unit/batches.test.ts` covers the `billing_deadline` mapper (null, unparseable, absent column) plus one `buildStatement` assertion (a real RQM code, or `null`). Still unpinned: `pesosInWords`, `buildStatement`'s TSF/Entrepreneurship grand totals and the unavailable-total paths across tracks, `filterPackets`, and `summarizePackets`' ready/pending bucketing beyond the overdue count.

The document status ladder is [documents and evidence](documents-and-evidence.md); the batch-level `billing_deadline`, `daysToBilling`, urgency and ADR-008 belong to [batches and lifecycle](batches-and-lifecycle.md). The report route's roster fetch and its `attachRoster` ordering are covered under [reporting and export](../workflows/reporting-and-export.md). UI token and typography rules are `RULES.md` §4.
