---
type: architecture-guide
title: Design System — Rule-Level UI Constraints and the Six Required States
description: The UI constraints a change must satisfy without reading a stylesheet — no emoji and Tabler line icons, IBM Plex, semantic tokens, status by text plus icon, "—" for sourceless metrics, the six required data-screen states, primitive reuse, and Server Components by default — each cited to RULES.md §4 rules 21–26 at their enforcement level.
tags: [design-system, ui-rules, accessibility, empty-states, shared-component, server-components]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
---

# Design System — Rule-Level UI Constraints and the Six Required States

This page is the UI contract a change has to satisfy, stated as rules rather than tokens. Token
values, font files, colours and layout assets are deliberately not reproduced here — they live in
`app/globals.css` / `app/design-system.css` and the design bundle, and every rule below is short
enough to check without them. The enforcement text is [`RULES.md` §4](../../RULES.md) rules 21–26;
`docs/DESIGN.md` §18 carries token and component *amendments* only.

The design system exists because this is a compliance tool, not a dashboard demo. A coordinator who
reads "overdue" off a colour and sees a green chip instead of an amber one acts on the wrong batch;
a metric that prints `0` for a source nobody ever wrote reads as a measurement and gets reported
upward. Nobody notices either failure at the pixel level, and the record is already wrong by then.

## The six rules, verbatim in substance

| Rule | Constraint | Level |
| --- | --- | --- |
| 21 | **No emoji anywhere in UI.** Icons are Tabler line icons. | `[review]` |
| 22 | **IBM Plex fonts; semantic colour tokens only** — never raw hex in components. | `[review]` |
| 23 | **Status is conveyed by text + icon, never colour alone.** WCAG 2.2 AA target. Plus three corollaries (below). | `[review]` |
| 24 | **Every data screen implements all six states**; screens with relative dates show an exact "Data as of" timestamp. | `[review]` |
| 25 | **Reuse existing primitives** rather than creating parallels. | `[review]` |
| 26 | **Default to Server Components**; client islands only for interactivity. | `[review]` |

All six are `[review]`: nothing in the toolchain fails when you break one (§4's header in `RULES.md`
defines `[review]` as "no automated check; a human or agent must catch it"). `.claude/agents/tvicams-reviewer.md`
§4 carries the same list on the reviewer side and singles out rule 23 as "the one to be strict
about — it is the failure mode the design system exists to prevent".

Icon discipline is satisfied structurally rather than by a lint rule: `shared/ui/Icon.tsx` holds a
fixed Tabler path map and an `IconName` union, so a glyph outside the map does not typecheck. Note
that it renders the paths inline rather than importing `@tabler/icons-react` — a deliberately
narrower reading of rule 21's parenthetical, chosen so glyphs stay pixel-identical to the handoff.

## Rule 23: what "never colour alone" costs, and the three corollaries

Rule 23 is the load-bearing one and the only rule with explicit sub-clauses. Each corollary closes
a way a *plausible-looking* UI still lies:

- **No 3px left-border accent** as a status, severity or category signal (selected table row
  excepted). A left hairline is cheap to add and always sits alone; once it carries the meaning, the
  chip beside it becomes decoration. `MetricCard` documents keeping the spec's "no left border"
  deviation and compensating by prefixing the status line with a glyph.
- **Dates always print the year.** `shared/dates.ts` hard-codes `year: 'numeric'` and states the
  reason: a compliance deadline printed "Dec 15" reads as upcoming even when it is a year overdue.
  Because `formatDate` is the only display path, the rule is met everywhere or nowhere.
- **A metric with no source renders "—" and says what is missing, never `0`.** `modules/batches/ui/KpiSummary.tsx`
  renders `'—'` for an untracked compliance percentage — with the ARIA label reading *"not tracked"*
  so a screen reader is not told zero either — and an empty "Next billing due" card says what is
  unrecorded. The convention runs through `UrgencyIndicator` ("NOT RECORDED" on the `Infinity`
  sentinel), the table's `'—'` for untracked documents, and the batch modal.

In practice the pattern is a glyph plus a word, never a coloured dot. `NeedsAttentionQueue` prints a
**word** (`SEVERITY`: "Urgent" / "Due") next to its icon; `LifecyclePipeline` renders a list whose
label spells out `done` / `in progress` / `pending` / `overdue` and marks the active step with
`aria-current="step"`. Greyscale, a printout, or a colour-blind reader all keep the meaning.

## The six required states as a contract

Rule 24 makes six states mandatory for every data screen. They are not decoration: the snapshot
union is what the data layer hands a screen — five variants including `no-tenant-access` — and the
UI owes each one a distinct rendering. Mapping states to the shared surface they are built from:

| State | Primitive | The copy has to say |
| --- | --- | --- |
| loading | `Skeleton.tsx` `SkeletonBlock` / `PageSkeleton`, via the segment's `loading.tsx` | `role="status"` label ("Loading dashboard") on a mirrored layout, `aria-busy` |
| empty | `EmptyState` | Nothing exists *yet*, plus the action that creates it |
| no-results | `EmptyState` | The filter is the reason; "Try clearing the search or program filter." |
| error / sync-failed | `EmptyState` when nothing loaded; `InfoCallout variant="warning"` when rows are on screen | What failed, and a control that retries |
| permission-denied | `EmptyState` with `shield-off` | Which role would see it, and who grants access |
| stale-data | `InfoCallout variant="warning"` and/or a `STALE` marker on the "Data as of" line | The figures shown may be out of date |
| *(no tenant)* | `NoTenantAccessState` | The caller has no school — *not* "no batches" |

Two of these are routinely conflated, and both conflations are bugs the reviewer is expected to
catch: `empty` is "we looked and found nothing", `no-results` is "we found things and your filter
excluded them". `CardsView` renders `EmptyState heading="No batches match"` for the second, and its
sibling empty copy names the import action for the first.

### Precedence, and the no-tenant override

Guard clauses run in a fixed order, matching the data layer's own ordering: **permission-denied →
sync-failed-with-zero-rows → no-tenant-access → empty**. A failure must never be masked by a tidier
explanation. `app/(dashboard)/t/[tenantCode]/dashboard/page.tsx`'s `guardState` function and
`billing/page.tsx` encode exactly this — a real sync failure yields zero batches, which would
otherwise satisfy the "no batches yet" empty state and hide the retry banner behind a message
claiming there is nothing to show.

The caller with **no tenant renders `NoTenantAccessState`, never its ordinary empty state.** Every
RLS-scoped read returns zero rows for them, so "no assigned batches, import one" names an action they
cannot perform. `shared/ui/NoTenantAccessState.tsx` keeps the copy in one place so all screens say
the same sentence. The contract is enforced upstream, not at each call site:
`withTenantAccess` (`modules/tenancy/domain/access.ts`) rewrites **only** an `ok` snapshot, so a real
`sync-failed`/`unconfigured` still wins, and the `unknown` verdict never rewrites a successful read.
The `/t/<school>` segment layout renders it too when the caller belongs to no school at all. See
[Module Boundaries and the Data Pattern](module-boundaries-and-data-pattern.md) for the union itself.

### "Data as of" and the stale state

A relative date with no anchor is unfalsifiable — "due in 3 days" from *when*? Rule 24 therefore
requires an exact timestamp on any screen with relative dates. `formatDateTime` is formatted **on the
server** (so a client island never re-formats in another timezone) and printed as `Data as of …`.
`BillingQueueView` appends `· STALE` to the same line when the stale state is forced, and renders
null as `not available` rather than substituting `new Date()`.

## Primitive reuse, and when `shared/ui` stops being shared

Rule 25 names the primitives — `BatchCard`, `BatchModal`, `StatusBadge`, `LifecyclePipeline`,
`EmptyState`, `InfoCallout` — and forbids parallels. Its economic effect matters more than its
wording: one KPI row (`KpiSummary`) is rendered by both the dashboard and the shell, so a number can
no longer read one way on `/dashboard` and another on `/batch-cards`. A bespoke chip in a new screen
is not a style preference; it is a second place that has to be fixed when a variant is added.

Two use-site obligations come with reuse:

- `InfoCallout` with `dismissable` needs a `dismiss` handler, so it must sit in a Client Component.
- `Toast` is a client component with a `role="status"` and a dismiss handler.

The escalation rule sits at the other end: **a `shared/ui` component that starts reading data or
encoding business rules moves into the owning module** (`RULES.md` §2 rule 15, `[review]`;
`shared/` may never import `modules/`). `shared/ui` therefore holds props-only presentational
components. When a primitive needs the fetch, the mapper, or a derived verdict, it belongs to
`modules/<owning>/ui` — and the primitives that already do are there: `KpiSummary` and
`NeedsAttentionQueue` under `modules/batches/ui`, `BillingQueueView` under `modules/billing/ui`.

## Client islands, and the `?role=` boundary

Rule 26 defaults to Server Components because the page shell is data-shaped and the client bundle
should pay only for interaction. `use client` appears where a hook is genuinely needed: the filter and
modal state in `CardsView`, the queue selection in `BillingQueueView`, the d3 timeline, and the shell's
drawer/topbar. A component with no hook that got `'use client'` is the common rule-26 finding.

`?role=` is a **presentation-only override** and must stay on the presentation side. `resolveTrustedRole`
reads `profiles.role` — the column RLS reads — and is what a redirect or authorization decision
calls; `resolveRouteRole` layers the override on top and is safe only for choosing a variant.
The failure mode is concrete: billing redirects a trainer away, and gating that on `?role=` would let a
real trainer type `?role=admin` and skip the redirect into figures withheld from their DTO. So
`billing/page.tsx` resolves the trusted role first for the redirect, then derives the display role from
`resolveRouteRole`, with a least-privilege fallback to read-only `viewer`. The
`(dashboard)/layout.tsx` uses the trusted resolver for the same reason: the admin-only "Add user" row
must not be conjured by a preview parameter.

## Where these rules meet the route

`app/` composes; it does not decide presentation rules (`RULES.md` §2 rule 11). The pieces a route
owns: the guard ordering above, the "Data as of" stamp from the snapshot's fetch time, and choosing
which variant to hand the module UI. Everything about how a state *looks* belongs to `shared/ui` or
the owning module. Copy carries one further constraint from outside this section — it must never imply
official TESDA approval or submission (rule 27) — and module-level behaviour (which billing gate
enables a button, how urgency is tiered) belongs to the module pages, not here.

## Related

- [Module Boundaries and the Data Pattern](module-boundaries-and-data-pattern.md) — the snapshot union these states render, and the fold that produces `no-tenant-access`.
- [Next.js Routing and Request Path](nextjs-routing-and-request-path.md) — where guard states and `loading.tsx` sit in the request.
- [Overview](overview.md) — the `app → modules → shared` layering rule 25 and rule 15 depend on.
- [Analytics, Activity, Settings and the Shell](../modules/analytics-activity-settings-and-shell.md) — a module whose screens carry these states.
- [`RULES.md` §4](../../RULES.md) rules 21–26 — the authoritative text with checklists.