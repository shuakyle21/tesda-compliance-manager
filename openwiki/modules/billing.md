---
type: module
title: Billing — Document Engine, Rates and the Packet Queue
description: Billing as a document-generating engine under ADR-001 and its ADR-003 packet-queue amendment — rate tables and amount-in-words, the statement builder, the doc-driven readiness gates, the derived packet projection and its due-date reconciliation with ADR-008, and the draft → ready → generated → submitted → settled lifecycle with its guards.
tags: [billing, packets, readiness-gate, statements, adr-001, adr-003, adr-008, fr-09]
sources:
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-b2197972d3af51fefd258a4a
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/documents/page.tsx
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
  - id: openwiki-source-9db8826ef803807be7854211
    resource: repo://supabase/migrations/20260910120000_add_adr001_billing_domain.sql
  - id: openwiki-source-27d287326651aceb4842dccd
    resource: repo://tests/unit/bill-tone.test.ts
  - id: openwiki-source-9fbefbe8f4ad257f300bdc09
    resource: repo://tests/unit/billing-readiness.test.ts
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
---
# Billing — Document Engine, Rates and the Packet Queue

Billing is the only workflow in TVI-CAMS where a wrong number reaches a signed document. ADR-001 (**V2**/**W1**/**AA2**) made billing a **document-generating engine**: the app populates the school's own `.docx` templates for Training Cost, TSF/Allowance and Entrepreneurship. The Assessment Center bills the Assessment Fee separately, so it is out of scope — absent from `BillingTrackId`, from `PRE_BILLING_STAGES` and from the `billing_type` enum ([ADR-001 TVI-scope](../../docs/adr/ADR-001-billing-and-domain-model.md), [migration](../../supabase/migrations/20260910120000_add_adr001_billing_domain.sql)). A track with no type value would have nowhere to land in `billing_records`, so adding one is a schema change, not a UI change. Every status on this screen is internal only — TESDA SIS/T2MIS/BSRS stay authoritative (ADR-003 **P3**, `RULES.md` rule 27).

ADR-003 (Accepted) amends ADR-001 §4 (`RULES.md` rule 30) by adding a *packet queue* over the engine — a tracking surface only — while explicitly upholding **NoLedger** and **JJ1**:

- **NoLedger** — `billing_records` is a generation *log*, not an accounts-receivable ledger. There is no envelope, no running balance and no over-billing guard; the TESDA Provincial Office reconciles totals. Do not add a journal table, a debit/credit pair or a balance column to "finish" billing.
- **JJ1** — alerts are computed on read; no cron, no e-mail. That is why the design's "Send reminder" ships as "Flag for follow-up" (P4).

Neither the queue nor the statements it opens get a store of their own. Where ADR-003 could not keep the Figma wording, it deviated in the open and the code keeps the deviation: "invoice" → "packet", "Send reminder" → "Flag for follow-up" (P4), "Paid this cycle" → "Recorded as paid" (P3/P6). Do not re-sync the design's labels back over them.

Identifiers inside the module still say "packet" (P1's word for the projection) and "statement" (what ADR-001 V2 generates); the row is not an invoice and the modal does not produce a file.

`modules/billing/` splits into pure `domain/` rules (rates, tracks, statement, amount-in-words, readiness, packets), a `data/` projection, and `ui/` (the queue and the statement modal). Everything is a deterministic function of a batch plus its documents, so any of it can be unit-tested against a fixed fixture without a database. The screen ([route](../../app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx)) is a thin Server Component and the view a thin client island: neither owns a rule.

## Two signals that must never be merged

`domain/readiness.ts` exports both, and the split is the module's most-regressed invariant (restated in `modules/billing/README.md`):

- **`isBillingReady(batch)`** — `status === 'ongoing' && progressPct >= BILLING_READY_THRESHOLD` (80). Threshold only, no document component. This is the **prep signal**: `modules/batches/domain/alerts.ts` renders the green "reached the billing progress threshold" row and `BatchCard`/`BatchModal`/`TableView` render it as a badge. Touching no documents, it says nothing about whether the paperwork is in hand, so no alert or badge copy may claim readiness to bill.
- **`billingGate(batch, docs)`** — ADR-001 §Ready: threshold reached **and** every required supporting document on file. It returns `thresholdMet`, `docsVerified`, the counts, and `ready` so the UI can show each half with its own text and icon (rule 23). This is the generate-gate.

Merging them fails in both directions: folding documents into `isBillingReady` silences every dashboard badge for a reason it does not display, and dropping the document half lets a document-less batch generate a statement.

`docsVerified` requires `requiredTotal > 0`, so an empty requirement catalog reads **not verified**, never auto-ready. `tests/unit/billing-readiness.test.ts` pins all four combinations including the zero-requirement case.

Where the halves meet: `isBillingReady` re-requires `status === 'ongoing'`, so a **completed** batch has `ready: false` even at 100 % with a full document set. `buildBillingCards` filters completed batches out, so only a caller building a card directly meets that.

The 80 here is a module constant, not the settings knob: the `tenant_settings` table exists and carries `progress_threshold_percent` (the schema guide's default is 80) and `program_billing_rules` carries a matching `progress_threshold_percent`, and no code reads either. A tenant-configured threshold would need `BILLING_READY_THRESHOLD`, `PACKET_READY_THRESHOLD` and the dashboard's metric to come from the same source together, or the numbers disagree for that tenant.

## The rate reference and its fallbacks

`domain/rates.ts` is ADR-001 **BB1**'s component table flattened to constants (TSF ₱160/day, New Normal ₱1,000, Insurance ₱100.80, Entrepreneurship ₱800, ₱8 nominal session hours, plus per-qualification nominal hours and training cost). Per **BB1-prune** it holds current rates only — no `circular_no`, no `effectivity_date` (the `scholarship_cost_schedule` table is likewise current-rates-only). Version safety lives in the batch snapshot, so a rate change must never be made by editing history.

Two lookups carry silent fallbacks, and both matter for a new qualification:

- `nominalHoursFor` falls back to `DEFAULT_NOMINAL_HOURS` (360) and `trainingCostFor` to `DEFAULT_TRAINING_COST` (15,000), so an unmapped qualification bills **without complaint** at a stand-in rate.
- Only the Agricultural Crops ₱15,390 figure is verbatim from the source template; the other per-qualification costs (and Cookery's hours) are representative until the data catches up, and singular-fixed. The real rate source the migration already creates is `scholarship_cost_schedule` (`training_hours`, `training_days`, `training_cost`, `tsf_day_rate`, `new_normal`, `insurance_fee`, `entrepreneurship_fee`, keyed program + qualification); nothing reads it yet, and `rates.ts` keeps one qualification table where the schema keeps a program axis too.

Rates are not the only table billing duplicates. `packets.ts` exports its own `TSF_DAY_RATE = 160` beside the one in `rates.ts`: both are the same figure today, but the packet `amount` is built from the local copy (see [the packet projection](#the-packet-projection-is-an-invariant-not-a-table)), so a rate change made in one file alone splits the queue total from the statement total.

## Tracks: Entrepreneurship is CFSP-only

`domain/tracks.ts` is the **TVI-scope** list, and `BillingTrackId` is the type the DB enum mirrors exactly (no enum bridge needed). `tracksForProgram` always returns Training Cost and TSF/Allowance and appends Entrepreneurship only when `isCfsp(program)` — a trimmed, case-insensitive `'CFSP'` compare. TWSP routes Entrepreneurship through PAFSE, so on a TWSP batch the tab simply does not exist rather than rendering empty.

One `docTitle` is program-aware at build time: on TWSP the TSF cover reads "Training Support Fund (TSF)" instead of the CFSP title that would claim a New Normal component the program does not pay. Cover copy is compliance copy, not cosmetic.

## The statement builder

`domain/statement.ts` — `buildStatement(batch, trackId, tenant)` — is the whole document engine, kept pure so the preview and the eventual `.docx` share one source of truth. It builds the cover header (school, region, uppercased program banner, docTitle, `batch.rqmCode` or `null`, a `${hours} hrs` training period), dispatches on the track, and finalizes with `totalLabel`, `grandTotal` and `grandWords`. `BillingStatementModal` is its only consumer: it re-derives through a `useMemo` keyed on batch, tenant and track, so nothing is memoized across track tabs.

Scholars are printed `LAST, First MI` via a local `scholarName`, uppercasing the surname and leaving the given name as provided — a cousin of the roster ordering rule, not a substitute for it.

Math per track, all per scholar:

| Track | Per-scholar total |
| --- | --- |
| `training_cost` | `trainingCostFor(qualification)` (flat) — the artefact reproduces the source docx exactly |
| `tsf_allowance` | `tsfDaysFor(qualification) × ₱160` plus, **CFSP only**, `₱1,000` New Normal and `₱100.80` Insurance |
| `entrepreneurship` | `₱800` flat |

`tsfDaysFor` is `Math.round(nominalHoursFor(q) / 8)`, so 360 hours → 45 days → ₱7,200, ADR-001 §BB1's worked example. Each per-scholar figure is then multiplied by the roster length for the grand total, so a malformed roster is the only thing that zeroes the money.

The modal survives the empty roster with its own sentence — "No scholar roster available for this batch." — and the RQM cell falls back to "Not recorded" rather than a synthesized code. `batch.scholars_list ?? []` yields a zero-row table and grand total 0 rather than an error. `scholars_list` is **not** part of the batches snapshot — only the report route attaches it via `attachRoster`, and that fetch is already ordered `last_name`, `first_name`, `id`, satisfying ADR-001 **Order**. The billing route never attaches it, so today every statement on this screen previews with an empty roster.

Not implemented, and a change must not assume them: ADR-001 **FF2**'s absence deduction on the final tranche (no per-scholar absence count is passed in), **Flag-3x**'s exclusion of dual-trained scholars from the ₱800, tranche percentages, and signatories/letterhead/addressee from `tenant_settings` (the columns exist — `prepared_by`, `approved_by`, `letterhead_ref`, `addressee` — but `buildStatement` never reads them, and the tenant record it does take carries only name and region). The "60 training-day split" and "calendar-duration split" captions on the tracks portray the ADR's tranche schedules; they are not a computed ladder, and each names only one band of it.

`domain/amountInWords.ts` renders `grandWords` (**AmtWords**): "… Pesos and NN/100 only", centavos padded to two digits. A negative or non-finite amount collapses to "Zero Pesos only" rather than emitting a malformed string.

## The packet projection is an invariant, not a table

`domain/packets.ts` implements ADR-003 **P1**: a packet is a **projection** of `(batch_id, billing_type, tranche_no)`, not an entity and not an invoice — which is why NoLedger survives intact. Every identity field is derived at read time and no column holds one: `ref`, `state`, `daysToDue`, `docs` and `blockers` are all computed, and the persisted `billing_records` key is the only place the triple will ever be written down. `buildPackets` emits one packet per batch and numbers the display-only `ref` as `PKT-NNN`; `batchName` additionally strips a trailing " · Batch N" so the row does not repeat the section the ref already implies.

Two consequences of the derivation being incomplete:

- **One packet per batch.** The type and tranche axes are named in the key but not in the projection, so a batch that will eventually bill three documents bills one row.
- **The ref is positional.** It is stable only by position, so `filterPackets` matches a number that means nothing outside the screen — and renumbering on the next load means a ref copied out of one session can point at a different batch. Searching `INV-042` (the design's label) finds nothing. The search box really matches ref, batch name, qualification, school code and program; the school code is `"—"` for every row because the route passes an empty map.

The row's `amount` is the **TSF component only** — `totalDays × ₱160 × scholars`, via the module's own `tsfAmount` and its own copy of the day-rate constant. Training Cost is deliberately not summed (the per-qualification cost schedule the batch would have to snapshot is not on the `Batch` contract), so on a TWSP batch the "TSF amount" column and all four tiles understate what will be billed. `totalDays` is itself a compatibility alias for `total_sessions`, defaulted to `0` when absent, so an unrecorded session count bills ₱0.

`summarizePackets` sums over the projection into four tiles and excludes overdue packets from the ready and pending buckets — a deliberate bucketing, so the overdue figure and its count are not a subset double-count. "Recorded as paid" is an **observation** total (P3/P6): the tile's sub-line says "from batches marked completed" because that is what the derivation reads, not a mark a person made.

### Document blockers are the coupling point

`PRE_BILLING_STAGES = ['aou', 'ntp', 'tip', 'train']` deliberately excludes `assess` and `bill` stage documents, because billing *produces* those and requiring them would make readiness circular and leave Generate permanently dead. `data/billing.ts` holds the same set as `SUPPORTING_DOC_STAGES` and additionally requires `r.critical`, so only critical pre-billing requirements reach the denominator.

Both surfaces route through `isDocOnFile` (`modules/documents/domain/compliance.ts`), the single document-compliance rule — see [document compliance and evidence](../workflows/document-compliance-and-evidence.md) for the state machine. That predicate is `record !== null && status ∈ {verified, submitted}`. Under ADR-004 **D4** gating inverts the measurement rule: an **untracked** requirement reads as not on file, never satisfied, and so does `pending`. `submitted` **is** satisfied — ADR-001 §7.2.4 accepts an uploaded manual attendance sheet as billing evidence, so verification is not a release blocker. A packet doc keeps `'untracked'` as its own status and renders "not tracked" rather than flattening into `missing`, which would assert a document is absent that nobody ever recorded.

`buildPacket` turns the unsatisfied set into human sentences, plus one for progress below `PACKET_READY_THRESHOLD` (80, the same number as the gate threshold, declared separately). If the requirement list is empty the blocker is "catalog unavailable" instead — an unevaluated checklist must never look satisfied. The detail panel prints `blockers.join(' ')` and is the only place a reader learns why a packet is stuck; blockers do not depend on status, so a completed batch is `settled` and still lists them.

Note the double scope closure: the queue filters by stage inside `buildPacket` while `deriveDocReadiness` filters the same list again. An empty list closes both gates independently — neither opens on an unloaded catalog.

### Due dates and overdue (P5 against ADR-008)

`daysToDue` is `batch.daysToBilling`; the label is "Nd past due" / "Due today" / "Due tomorrow" / "Due in Nd". Nothing stores a packet due date, and `isOverdue` is `state !== 'settled' && daysToDue < 0`, so the screen inherits the route's "Data as of" stamp instead of drifting.

This is where ADR-003 and ADR-008 meet, and the honest reading is narrower than either ADR alone: P5 derives a per-tranche `due_date` from the tranche schedules, but no live batch has a populated schedule, so today the countdown is derived from the **recorded** `batches.billing_deadline` that ADR-008 BD1 adds. BD5 sanctions exactly that much and only that much — the packet `due_date` stays underived, the batch deadline is the coordinator's single batch-level commitment, and reconciling the two is a future ADR. Three practical rules follow: (1) never add a stored packet `due_date` column without an ADR, because P5 forbids it; (2) when a per-tranche derivation lands, it becomes authoritative for the packet and must not silently disagree with BD3's urgency read of the same batch; (3) ADR-008 is still **Proposed**, awaiting product sign-off, and the migration `20261024110000` carries `NOT APPLIED` in its own header — so treat BD5 as the working position, not settled law.

`daysToBilling` comes from the mapper's `daysUntil(row.billing_deadline ?? null)`, which returns an `Infinity` sentinel for a null *or unparseable* date. A batch with **no recorded deadline** therefore carries `daysToDue: Infinity` and renders the literal label "Due in Infinityd" while counting as neither ready-pending nor overdue (BD2 asks for an explicit unavailable state). The sibling pastel tone at `modules/batches/ui/billTone.ts` gets it right — `muted` is the neutral info tone, never red — and `tests/unit/bill-tone.test.ts` pins exactly that; the packet formatter does not. How `urgencyTier`, BD4's `hasOpenBillingObligation` and the deadline itself behave elsewhere belong to [batches and lifecycle](batches-and-lifecycle.md).

### Lifecycle and what each guarantee actually enforces

The five states are named in P2, but they are three different kinds of thing and must not be read as peer statuses:

| Guarantee | Enforcement level |
| --- | --- |
| The readiness gate, which keeps `draft` packets from generating | **Code.** `billingGate.ready` gates both generate actions; `blockers` drives the derived state |
| The transition guard `draft → ready` | **Code, but not a stored transition.** Blockers are recomputed on every read, so the edge is a gain or loss of blockers, never a write |
| `ready → generated` | **Neither code nor table.** P2 says it writes the append-only `billing_records` snapshot; no writer exists |
| `generated → submitted → settled` | **A person's assertion today** (P3), stood in for by `batch.status === 'completed'`. No store carries the mark |
| `(batch_id, billing_type, tranche_no)` packet identity | **An invariant of the projection**, not a schema constraint — nothing in the DB rejects two packets over the same triple |

`buildPacket` derives only `draft`, `ready` and `settled`, in that order of precedence: `settled` when `batch.status === 'completed'` (the due label then becomes "Settled") — an ADR-002 prototype portrayal, since no state store exists; the queue filters completed batches out anyway, so in practice `settled` shows only on a caller that builds a packet directly. Otherwise `ready` when `blockers` is empty, `draft` when it is not. Nothing in the UI produces `generated` or `submitted`, and closing the preview toasts "nothing was saved... nothing was submitted to TESDA".

```mermaid
stateDiagram-v2
    [*] --> draft: blockers is non-empty
    [*] --> ready: blockers is empty
    [*] --> settled: batch.status is completed
    draft --> ready: last blocker clears, re-derived on reload
    ready --> draft: a blocker appears, re-derived on reload
    ready --> generated: P2 appends a billing_records snapshot, no writer yet
    generated --> submitted: coordinator asserts it, no store yet
    submitted --> settled: coordinator asserts payment, no store yet
    ready --> settled: today, batch.status flips to completed
    note right of ready
        Only draft, ready and settled are ever emitted.
        Re-derivation means no edge here is a write.
    end note
```

Packet lifecycle and the three guards: only the `draft`/`ready`/`settled` derivations on the left exist, every other arrow is an ADR-003 P2/P3 target with no writer, and jumping straight to `settled` is the only way a packet ever leaves `ready` today.

The screen labels the states to match: `draft` prints "Awaiting docs", `settled` prints "Recorded paid", and an overdue packet overrides both with "Overdue" plus the `missing` tone.

## The data projection

`data/billing.ts` is the only place the screen's inputs are assembled: `deriveDocReadiness` (critical pre-billing requirements only, via `isDocOnFile`), then `billingGate`, `tracksForProgram` and `resolveTenant`. `BillingCard` carries the whole `Batch` precisely because the statement modal needs it.

`resolveTenant(batch.tenantId, [])` is called with an **empty tenant list**, so the statement header prints the raw tenant UUID as the school name and leaves the region blank. Rule 6 forbids leaking internal IDs to the UI; this is a known breach on a document-shaped surface, not a design choice — passing the route's `resolved.profile.tenants` is the fix.

`buildBillingCards` drops completed batches (their billing is history) and sorts ready-first, then by descending progress. It maps `visible`, not `batches`, so a forced-empty preview empties the queue *and* the gate lookups together — one array, no chance of a card whose packet is missing.

**The catalog gap is mostly vestigial.** The route still passes `const documentRequirements = []` (and an empty `schoolCodes` map) while `Batch` now carries `documentRequirements` from the embedded `scholarship_programs.program_document_requirements` select, and the documents route builds its catalog with `requirementCatalogOf(batches)` over the same field. Until billing reads it, the gate and every packet blocker stay closed for every batch on a live database; the closed gate is what disables both generate actions, so a live queue merely *looks* calm.

## Route and access

The route is a thin Server Component — sequence: `requireScope`, profile snapshot, the trusted-role redirect, tenant-access fold-in, `getBatchesSnapshot`, then packets and cards. Packets are built from `selectBatchesForDisplay(snapshot)` (which is `[]` on any non-`ok` snapshot) and cards from the same array, so the queue and the gate lookups can never disagree about which batches exist. `/(dashboard)/billing` is only a `legacyRoute('billing')` forwarder to the caller's default school.

**<|place_holder_mm_span_0442|>The trainer denial** runs on `resolveTrustedRole(dbRole)` — `profiles.role` only — and `redirect('/trainer')` fires **before** the batch fetch, so no billing figure is ever serialized into a trainer's payload (rule 5, the omission half; see [tenant scoping and role authority](../workflows/tenant-scoping-and-role-authority.md)). `?role=` is presentation only: `toOfficeRole(await resolveRouteRole(params, dbRole))` runs *after* the redirect and only picks the render variant, so a real trainer adding `?role=admin` still lands on `/trainer`. `toOfficeRole` narrows anything that is not an office role — including a previewed `trainer`, for which the view has no variant — to read-only `viewer`.

The view is a thin client island over these two projections. It owns selection (packet `ref`), the search box and the open preview, but no rule. Its default selection is the first *filtered* row, so changing the query silently changes which packet the detail panel describes. Its one join is `cards` to packets on `batchId`, and it gates both the header's "Generate packet" and the detail panel's "Preview statement" on `gate.ready` — the header falling back to the first generable card. Choosing from either therefore means the same thing; neither action trusts the packet state chip. Missing `cards` disables Generate outright.

Both actions land on the same modal, and the modal's footer offers only "Close preview" — there is no save or generate step behind it. The header's "Export summary" button is wired to the same preview opener with no explicit selection fallback and does not download anything (the download path is [reporting and export](../workflows/reporting-and-export.md)); the panel's "Review documents" and "Flag for follow-up" have no handler either, so P4's in-app follow-up is copy today, not behaviour.

`canWrite` (`role !== 'viewer'`) hides Generate and Preview, and a viewer also gets an inline read-only banner. RLS is the boundary and is stricter than the gate: the `billing_records` policies grant SELECT to an explicit `admin, coordinator, viewer` allowlist — deliberately **not** `can_read_batch`, which would admit an assigned trainer whom rule 5 keeps away from financial fields — and INSERT only to `can_manage_tenant`, with no UPDATE or DELETE policy, so append-only is enforced by the database rather than convention. The migration comment anticipates the usual "tidy-up": adding either policy back turns a generation log into a mutable ledger.

Guard ordering follows rule 19: the `forcedState === 'denied'` preview returns first, then `syncFailed && batches.length === 0` returns the retry state **before** the "No batches to bill yet" and `no-tenant-access` branch, so a failed fetch can never read as an empty queue. `?state=` forces `denied`/`empty`/`sync-failed`/`stale`; an `ok` snapshot that is genuinely non-empty still falls through to the view's inline sync-failed banner.

Footer copy carries the rule rather than the design's framing: the preview footer reads "Internal working copy · TESDA SIS and BSRS remain authoritative", the modal subtitle is "internal working copy", and the queue's closing callout explains that generation appends a snapshot and never overwrites one. Any new copy here inherits ADR-003 **P3** — no TESDA approval or official-submission implication.

## Failure modes worth knowing

- **Merging the two signals** — see above; also makes the alert row claim document readiness it never checked.
- **Adding `assess`/`bill` to `PRE_BILLING_STAGES`** — Generate goes dead for every batch.
- **Treating untracked as satisfied** — a batch whose catalog never mentioned a document passes a gate nobody verified; do not "fix" this by mapping untracked to `submitted`.
- **Unmapped qualification** — falls back to 360 hours / ₱15,000 and bills silently; add the row rather than editing the fallback.
- **Editing one day-rate constant** — `rates.ts` and `packets.ts` each carry ₱160; the statement and the queue total diverge.
- **Adding an UPDATE or DELETE policy to `billing_records`** — the append-only guarantee is the *absence* of those policies.
- **Assuming a stored state, a stored due date or a ledger** — nothing is persisted: state, blockers and due date are recomputed each read, and Generate writes no `billing_records` row yet.
- **Reading the packet `amount` as the bill** — it is TSF only, over a `totalDays` that defaults to 0.
- **Deriving a packet due date from the tranche schedule without revising ADR-008** — BD5 leaves today's `billing_deadline` countdown sanctioned, but a second derivation must not quietly disagree with BD3's urgency read; and ADR-008 is `Proposed`, so "it is an ADR" is not yet a settled argument.

## Planned surface — do not assume it exists

- Any writer for `generated`: `.docx` population (ADR-001 §W1) and the append-only `billing_records` snapshot. The table, its unique `(tenant_id, batch_id, billing_type, tranche, version)` key and its policies are checked in; no code queries or writes it.
- The 20/50/80 (`7.2.3`) TSF and 5.1.x Training Cost tranche ladder with per-tranche checklists (**LL1**); the screen shows one compound gate.
- Billing reading `Batch.documentRequirements`, a real tenant list and school-code map, a roster on the batch, a `billing_records` fetch behind the same `BillingCard` shape, FF2 absence deduction, a settings-sourced progress threshold, and signatory/letterhead population from `tenant_settings`.

Tests: `tests/unit/billing-readiness.test.ts` pins the gate matrix, `tests/unit/bill-tone.test.ts` pins the billing-block tones, and `tests/unit/batches.test.ts` covers the `billing_deadline` mapper (including the `Infinity` null and unparseable cases) plus one `buildStatement` assertion (`rqm` is the real code, or `null`). Nothing tests `pesosInWords`, `tsfAmount`, `buildPacket`, `buildStatement`'s per-track math or `summarizePackets`, so neither the arithmetic that reaches a document nor the overdue tally is pinned — a golden-file fixture per track is the cheapest real protection, and any change to the gates, rates or a transition should add one.

The document status ladder is [documents and evidence](documents-and-evidence.md); the batch-level `billing_deadline`, `daysToBilling`, urgency and ADR-008 belong to [batches and lifecycle](batches-and-lifecycle.md). The report route's roster fetch and its `attachRoster` ordering are covered under [reporting and export](../workflows/reporting-and-export.md).