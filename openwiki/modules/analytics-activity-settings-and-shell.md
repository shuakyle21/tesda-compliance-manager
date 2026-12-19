---
type: "Reference"
title: "Analytics, Activity Log, Settings and App Shell"
description: "The Tremor analytics island, the narrow activity_log contract and its single caller, the session-only Settings overlay, and the shell chrome that carries tenant and identity context."
tags: ["analytics", "activity-log", "settings", "shell", "audit-trail", "chrome"]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-11T11:52:07.506Z
sources:
  - id: openwiki-source-8b8ccbee2926d1d4e2880059
    resource: repo://app/(dashboard)/activity-log/page.tsx
  - id: openwiki-source-1f0a12ecb6e407c4e68e28d8
    resource: repo://app/(dashboard)/layout.tsx
  - id: openwiki-source-a91e40a49a660ad476d08b65
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/activity-log/page.tsx
  - id: openwiki-source-f58ae64a916f7cb6fffb67c4
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/analytics/page.tsx
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-b6f11838a613d9a90141b89e
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/loading.tsx
  - id: openwiki-source-ce194fb513f902915fafa99b
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/actions.ts
  - id: openwiki-source-fac1d0830b5bfbb903fdd40f
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/dashboard/page.tsx
  - id: openwiki-source-7ded6d9e4b97a5fd4dd6e34e
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/layout.tsx
  - id: openwiki-source-747647acacf4633e7407bf5a
    resource: repo://app/(dashboard)/t/loading.tsx
  - id: openwiki-source-20d1ca31256bf756f33f5462
    resource: repo://app/(dashboard)/tenant-scope.ts
  - id: openwiki-source-f8cfb11c14504e1f5bffb66c
    resource: repo://app/(dashboard)/trainer/page.tsx
  - id: openwiki-source-850cd942fe1e04537aa0d1df
    resource: repo://app/layout.tsx
  - id: openwiki-source-9c4f624af786337110d6df8a
    resource: repo://docs/adr/ADR-004-untracked-document-semantics.md
  - id: openwiki-source-c06996997d123afe275c62d8
    resource: repo://docs/security/FINDINGS.md
  - id: openwiki-source-8758b08542d46f2287a41256
    resource: repo://docs/security/REMEDIATION_PLAN.md
  - id: openwiki-source-2c2bee480a0d8469c64bf3d6
    resource: repo://docs/security/VERIFICATION_REPORT.md
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-bac9ca9767a57004b7fbd175
    resource: repo://lib/supabase/database.types.ts
  - id: openwiki-source-4976e2df62af98c2fbd74920
    resource: repo://modules/activity/data/activity.ts
  - id: openwiki-source-6bfb98fa8be1368970e571d9
    resource: repo://modules/activity/README.md
  - id: openwiki-source-35eb0a67f789d85bafadb3ef
    resource: repo://modules/activity/ui/RecentActivityPanel.tsx
  - id: openwiki-source-9f5cba7a8936b6015f479258
    resource: repo://modules/analytics/README.md
  - id: openwiki-source-6787d888d949c1ba35fe2037
    resource: repo://modules/analytics/ui/AnalyticsView.tsx
  - id: openwiki-source-9244ced37838980939ffbdc8
    resource: repo://modules/batches/domain/alerts.ts
  - id: openwiki-source-6af3f09918cb46eabe775144
    resource: repo://modules/batches/domain/metrics.ts
  - id: openwiki-source-2cad937ecfecf0d996572e65
    resource: repo://modules/batches/ui/KpiSummary.tsx
  - id: openwiki-source-6d9a7943f1ca24910c3bbd3b
    resource: repo://modules/batches/ui/RqmCodeEditor.tsx
  - id: openwiki-source-7af2656f640bd3970ebcbd6c
    resource: repo://modules/notifications/README.md
  - id: openwiki-source-e54269333553bf2d86431b33
    resource: repo://modules/settings/README.md
  - id: openwiki-source-43fc612be62686095244f140
    resource: repo://modules/settings/ui/SettingsModal.tsx
  - id: openwiki-source-ba13cf29306de2b7b8f8a402
    resource: repo://modules/shell/README.md
  - id: openwiki-source-acb2b8116e598d468e5e7b0c
    resource: repo://modules/shell/ui/AuthHeader.tsx
  - id: openwiki-source-1d56d4ea0a3a5a0ef9c322a5
    resource: repo://modules/shell/ui/MetricsRow.tsx
  - id: openwiki-source-db7ba2f4f82647195d728010
    resource: repo://modules/shell/ui/MobileHeader.tsx
  - id: openwiki-source-b555f591bc861d20d79832b8
    resource: repo://modules/shell/ui/NavDrawerProvider.tsx
  - id: openwiki-source-7cb0b5f9c6ed9ed4128872a0
    resource: repo://modules/shell/ui/Sidebar.tsx
  - id: openwiki-source-a73ad3d1378cdffc9904678c
    resource: repo://modules/shell/ui/Topbar.tsx
  - id: openwiki-source-4a6c5a1d0a57f700524b0a69
    resource: repo://modules/tenancy/domain/access.ts
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-a4e0261d1d83ecd919690ff7
    resource: repo://shared/README.md
  - id: openwiki-source-03656dd9cbbc89345a506c19
    resource: repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql
  - id: openwiki-source-9db8826ef803807be7854211
    resource: repo://supabase/migrations/20260910120000_add_adr001_billing_domain.sql
  - id: openwiki-source-79c2984b4ebc22667b81e541
    resource: repo://supabase/migrations/20261024071359_adr007_attendance_dropout_rule.sql
  - id: openwiki-source-e1c58fb209c8aac5e0abb15d
    resource: repo://tests/unit/display-role.test.ts
  - id: openwiki-source-e251531b107f39bce86744e7
    resource: repo://tests/unit/rqm-action.test.ts
  - id: openwiki-source-0a5743f3b49f658216da5228
    resource: repo://tests/unit/sidebar.test.ts
  - id: openwiki-source-bd488927017b83e124fb024a
    resource: repo://tests/unit/status-render.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-11T11:52:07.506Z" }
---


# Analytics, Activity Log, Settings and App Shell

These four modules are grouped because each is thin and none owns a table of consequence.
`analytics` computes nothing of its own, `settings` persists nothing, `shell` is chrome with
no FR at all, and `activity` is the one place app code *writes* an audit row — so its
failure mode is the mirror image of the other three: a write that never reaches it.

Only `modules/activity/` has a `data/` layer (`data/` plus one `ui/` panel). `modules/analytics/`
holds `ui/AnalyticsView.tsx` and a README, `modules/settings/` holds `ui/SettingsModal.tsx` and a
README, and `modules/shell/` is `ui/` plus a README. All three READMEs still describe a planned
`data/` layer that does not exist. The `notifications` module is a README-only stub, mentioned once
here because the Settings modal dropped its notification toggles and the Topbar bell lands on the
activity log instead.

`shared/` stays in scope as the layer these four must *not* drift into. `shared/` is leaf-level:
it knows no module, page, or data source, and `import/no-restricted-paths` fails the build if it
imports `modules/`, `app/`, or `lib/supabase/database.types.ts` (rule 9, rule 10). That is the
whole reason `shell` is a module; see
[Module Boundaries and the Data Layer Pattern](../architecture/module-boundaries-and-data-pattern.md)
for the direction itself — and for the caveat that the per-`data` zones are written with a
`modules/**` target, so `shared/` is in practice free of a `data/` folder by convention and review,
not by the lint rule.

## Where the rules actually live

The four modules split cleanly along `domain/`, `data/` and `ui/`, and that split is what decides
where a change belongs.

- `modules/activity/data/activity.ts` is the only `data/` file here. Fetch → map → derive is its
  whole shape (rule 17), and the action-to-tone bridge is a rule, not styling, so it lives in the
  mapper rather than in a component.
- `modules/analytics/ui/AnalyticsView.tsx` and `modules/settings/ui/SettingsModal.tsx` are pure
  `ui/`. Every number `AnalyticsView` draws is handed in or derived from another module's
  `domain/` (`alertCategoryCounts`, `criticalRequirements`, `displayBatchId`) — it aggregates over
  an already-propsed `Batch[]` and invents no rule. `SettingsModal` reads nothing and writes
  nothing.
- `modules/shell/ui/` is chrome that nevertheless encodes nav policy (`resolveOperations`) and
  school resolution (`resolveActiveSchool`) inside a client component. That is allowed because
  shell has no `data/` or `domain/`, but it puts the policy in `ui/` where the tests can reach it —
  which is why `sidebar.test.ts` is the coverage for it.

The direction new code must not take is downward into `shared/`: a chrome affordance belongs to
`shell` and reuses its primitives (rule 25); a component that needs a profile, a tenant or a fetch
has already left `shared/` (rule 15). The docblock and README of each module, plus
[ADR-004](../../docs/adr/ADR-004-untracked-document-semantics.md)'s "untracked is unknown, not
zero" rule, are what keep `AnalyticsView` in the chart layer instead of deciding compliance itself.

## Analytics: a chart layer over someone else's snapshot

`app/(dashboard)/t/[tenantCode]/(sections)/analytics/page.tsx` resolves the school scope with
`requireScope` — which also bounces a trainer to `/trainer` before any fetch — then fetches
`getBatchesSnapshot(scope.tenantId)`, folds tenant access, and hands `Batch[]` to the client island
`AnalyticsView`. No chart data is queried separately and there is no analytics table — the snapshot
*is* the analytics source. The unscoped `/analytics` route is only a `legacyRoute` forwarder.

The consequence worth knowing is that counts cannot drift. The alerts donut is built from
`alertCategoryCounts(batches)`, the alert engine's own category roll-up (`modules/batches/domain/alerts.ts`
counts `batchAlerts` rows per category), and there is no stored alert-count table (alerts are
computed on read, a locked domain fact — ADR-001 JJ1). A second, persisted alert count would be the
way this breaks; the comment in `AnalyticsView` that still names `AlertsPanel` is legacy, since
the dashboard's alerts surface today is the Needs-attention queue (`attentionItems`), and the
shared truth is the domain function rather than any widget. The same holds for document
compliance: `AnalyticsView` scores each batch against *its* *own* program catalog through
`criticalRequirements`, and ADR-004's untracked rule means a batch tracking no critical requirement
is filtered out of the ranking rather than plotted at 0% — unknown is not zero. When nothing at all
is scored the card says which of the two causes applies: "No required document checklist defined."
when no batch in view has a critical requirement, and "No batch tracks a required document yet, so
compliance cannot be scored." when the catalog exists but nothing is tracked. The first is a
routine screen for a school whose program catalog is still unseeded — a reachable state, not an
edge case.

Analytics is the deliberate exception to the app's hand-rolled chart primitives: Tremor renders
through Recharts, so `AnalyticsView` is a `'use client'` island while the route stays a Server
Component (rule 26 — client islands only for interactivity, and Recharts needs the browser).
Tremor's own styling is left alone rather than mapped onto the semantic color tokens of
`app/globals.css` (rule 22); it is scoped to this module by `tremor.config.mjs`'s `content` globs.
`AnalyticsView` is props-only: each figure comes from the page's snapshot or a module's `domain/`,
so nothing here is a client-side aggregation over untrimmed rows and the module invents no rule.
Rule 5 shaping is not this component's concern either — the analytics route is an office screen
(`requireScope` bounces a trainer to `/trainer` before the fetch), so the rows handed in are office
rows; the chart layer simply plots what it is given.

Its guard ladder follows rule 19's ordering rather than a tidy `status !== 'ok'`: `sync-failed`
renders the banner, `no-tenant-access` renders `NoTenantAccessState` — six "cannot be scored"
panels would otherwise describe a school the caller has no membership for — and `AnalyticsView` is
skipped for a `sync-failed` snapshot that produced no rows *and* for `no-tenant-access`. That
`sync-failed` condition matters because `withTenantAccess` rewrites *only* an `ok` snapshot
(`access === 'none' && status === 'ok'`), so "you belong to no school" can never bury a real fetch
failure. Rule 19's trap — an "empty" branch checked before `sync-failed` and swallowing the banner —
is why `AnalyticsView` bails on empty only in the `sync-failed` case rather than on empty at all.
The route departs from the callout-inside-the-empty-branch shape the batch screens use: banner and
access state are independent conditions and the chart grid is gated on
`status !== 'no-tenant-access' && !(syncFailed && batches.length === 0)`, so the rendered
precedence is still failure-before-empty without relying on the fold trick.

The third state, `unconfigured`, has no arm of its own: it is neither banner nor no-access, so
with zero rows it falls through to `AnalyticsView`, which renders its "No data to chart" empty
state — honest, but without saying that no database is configured. The guard ladder's general
shape is [Module Boundaries and the Data Layer Pattern](../architecture/module-boundaries-and-data-pattern.md);
the fold itself, `withTenantAccess` over `tenantAccessOf(profile)`, is the tenancy module's and its
`ActivitySnapshot` counterpart is below.

The page also sits under the `/t/[tenantCode]` segment layout, which is the outer scope gate: it
resolves the URL's code against the caller's own memberships and renders "School not available",
`NoTenantAccessState`, or "Couldn't verify your school access" *in place of* the page. So the
`no-tenant-access` branch above covers the same condition one level in, while a foreign code is
normally answered by the layout and the page never runs. The layout's own scope await is suspense:
moving between section screens fills it with `(sections)/loading.tsx`, and a school switch fills it
with `t/loading.tsx` above the segment layout, since a loading file does not cover its own folder's
layout.

The header's "Export" button is markup only — it wires no handler — so analytics export is a
planned capability, not a working one, and the activity log's export button is the same. Neither
`AnalyticsView` nor `SettingsModal` has a unit test of its own; the
`alertCategoryCounts`/`criticalRequirements` derivations the chart layer consumes are the tested
surface, and `tests/unit/sidebar.test.ts` renders the real `Sidebar` (with `SettingsModal` inside
it), so the overlay props below are pinned there rather than in a component test.

## Activity Log: what is recorded, and what deliberately is not

The audit trail is narrow on purpose, and the narrowness is the fact a new write has to reckon
with. The security audit records this as an open pair of findings: F-11 (anyone in a school can
insert a log row, in any name) and F-12 (the app barely writes the log at all, and nothing records
refused actions). Both are still **Open** in the verification report — the write path has since
been added, but the policy is untouched and one call site is not a trail.

**What is recorded.** `modules/activity/data/activity.ts` is the full fetch → map → derive
contract (rule 17) and the only `activity_log` writer in the repository. `ACTION_TO_TONE` is a
**total** `Record<ActivityAction, ActivityEvent['tone']>` — the same compilation discipline as
`DB_TO_UI_STAGE` (rule 18): adding an `activity_action` enum value in Postgres and regenerating
`database.types.ts` fails the build here until somebody picks a tone. The bridge is deliberately
coarse and says so in the code: the DB enum
(`created`/`updated`/`uploaded`/`submitted`/`verified`/`deleted`/`system_note`) is generic CRUD,
while severity narrative ("lag exceeded") has no column, so `verified` is the only `green` and
`system_note` the only `amber`. Choosing a tone is a UX decision here, not a recording of what
happened.

`mapActivityLogRow` is the pure mapper and never assumes an actor: a system event has a null
`profiles` join and renders `who: 'System'`, `role: 'system'`. `toRelativeWhen` turns an
unparseable timestamp into `''` instead of `Invalid Date`, and displays a future-dated row as a
date rather than hiding it. Tone is a coloured dot beside text, not the sole signal (rule 23) —
though the `.activity-dot` / `.tone` classes the dot depends on live in `app/globals.css`, which is
not in this checkout, so the dot's colour can only be verified by eye.

**What is not recorded.** `appendActivity(entry)` is the only insert and it is **best effort by
contract**: the caller's write has already committed, so a logging failure is written to the
server console and returned as `{ ok: false }`, never thrown, never rolled back. It also returns
`{ ok: false }` outright while the environment is `unconfigured`, which makes any successful write
in a database-less deployment report `logFailed`. The reporting channel is the single Server Action
that calls it, `setBatchRqmCodeAction` in `app/(dashboard)/t/[tenantCode]/actions.ts` — and the
*event*, not the write, is conditional: re-saving an identical code skips the entry, otherwise it
records `action: 'updated'` on `entity_type: 'batch'` with `from`/`to`/`source` in `metadata` and
surfaces `logFailed` so `RqmCodeEditor`'s saved note can append "The activity log entry could not
be written." beside the saved code. A successful edit with a failed append is therefore *silent*
on the dashboard and the activity log, and visible only where the edit happened.

That single call site also explains why the append sits in `app/` rather than in
`modules/activity`: the action composes three modules' `data/` layers (tenancy scope, batches,
activity), and another module's `data/` is private to every module (rule 8), so only `app/` may
call all three. The action's own header states that form — validate through a module's `domain/`,
write through its `data/`, return a discriminated state, never throw.

The rest of the write surface is the gap: no other route, action or module calls
`appendActivity`, and there is no Postgres trigger on `activity_log`. Batch edits, uploads,
verifications and deletions that go through their own data-layer writes leave no event, and the
feed renders exactly what the action path recorded. Treat "an action happened" and "an action
was audited" as different claims until a writer covers them, and add the `appendActivity` call
in the same change as any new write you want audited. `tests/unit/rqm-action.test.ts` mocks
`appendActivity` and pins the other half — that a failed append still reports the save as saved
with `logFailed`.

**Who may write.** The audit intent is append-only, and it is the one place the database enforces
nothing stronger than membership: `Tenant users can read activity log` is `can_access_tenant(tenant_id)`
and the insert policy is the same predicate with no role check — so a **viewer** can insert, while
most writes elsewhere bottom out in `can_manage_tenant()` (rule 4's viewer read-only stance is
about the entity rows, not the log). Only `select` and `insert` policies exist: no app code
updates or deletes an `activity_log` row, and nothing stops one either, because no `update`/`delete`
policy is defined. That combination — any member may insert, nothing validates the actor — is
F-11's stated impact ("the audit trail cannot be trusted"); the remediation plan
([`docs/security/REMEDIATION_PLAN.md`](../../docs/security/REMEDIATION_PLAN.md) items 1.6 and 3.5)
would bar a viewer's insert and stamp the actor from time and session in a trigger, so today's
`profileId` is whatever the caller passes. ADR-001 X2 leans on this design: attendance is mutable
in place and every edit is *supposed* to write an `activity_log` event, and ADR-007 Elig-6 handles
a late dropout correction the same way — with no attendance writer in the app yet.

### Reading it back

`getActivitySnapshot(limit, offset, tenantId)` mirrors the batches layer's shaping. The
`tenant_id` filter only *selects* which of the caller's schools is shown on top of RLS (rule 2).
Paging fetches one row past the page (`range(offset, offset + limit)`) and derives `hasMore` from
the overflow, so the page needs no count query. `limit` is optional, and an unbounded call returns
the whole feed with `hasMore === false` because both the `range` and the overflow check are gated
on `limit !== undefined`. The hatch is real and easy to lean on by accident: with no `limit` the
overflow check is skipped while `rows.slice(0, undefined)` still yields every row, so an
unbounded caller gets a complete feed that will never let it page.

`ActivitySnapshot` is the full union and its own comment records the trap: RLS reports "you belong
to no school" as a **successful empty feed**, which would read as "no activity yet", so the route
folds `no-tenant-access` in with `withTenantAccess(…, tenantAccessOf(profile))`. Only the route can
fold it; a data layer cannot see a profile.

The paged route reads `?page=N` (`PAGE_SIZE = 50`), labels the subline `Page N` only once past the
first page, and offers "Load older events" only while `hasMore` holds. The link carries `?page=N+1`
and nothing else, so each older page is re-derived from the URL rather than accumulated
client-side — which is why the subline is a page label, not a running event count. `page` is parsed
with `Number.parseInt(pageParam ?? '0', 10) || 0` inside the range clamp `Math.max(0, …)`, so a
garbage or negative `?page=` degrades to the first page rather than to a broken `range`. Its render
ladder puts `no-tenant-access` ahead of "nothing to show": `events.length === 0 && noTenantAccess`
renders `NoTenantAccessState`, then plain empty renders "No activity yet", then rows. The
sync-failed banner sits *outside* that ladder with its own retry link, so a failed fetch never
reads as an empty feed.

The dashboard's `RecentActivityPanel` is handed six events fetched bounded —
`getActivitySnapshot(6, 0, scope.tenantId)` — rather than slicing a full feed, and renders its own
empty sentence. Unlike the feed route, the dashboard does not fold access on the activity read: it
only runs after its own `guardState`, and that ladder already returns `NoTenantAccessState` for a
no-tenant verdict, so the panel can only ever be reached with something to render. The unscoped
`/activity-log` route is only a `legacyRoute` forwarder.

The Topbar's bell links here and stays inside the current school's scope; there is no read/seen
column, so it carries no unread badge rather than a fabricated number, and it is hidden on
`/trainer/*`, which has no activity-log nav row.

## Settings: a modal that admits it has nothing to configure

`SettingsModal` is not a route; it is an overlay the Sidebar's Operations group opens, mounted
inside `SidebarOverlays`. It is `workspaceName`/`workspaceMeta`/`userName`/`userLabel`/`onClose` and
nothing else — the Workspace section renders one row for the active school (always labelled
`active`) and one "Signed in as" row, and below them a `EmptyState` headed "No settings are
available yet." There is no `useState`, no `onSaved` prop and no save button: the footer holds only
a `Close` button, so a caller cannot mistake the overlay for a form.

- `tenant_settings` *has* been migrated (ADR-001 §11: signatories, letterhead,
  `partial_billing_enabled`, a `max_absences` override, `progress_threshold_percent`, and — since
  ADR-007 — a nullable `max_absence_percent` override) with a `can_access_tenant` read policy and a
  `can_manage_tenant` `for all` write policy — but it has no data layer and no UI here, so nothing
  reads it. Columns that moved live on the `batches` table beside it (`rqm_code`, `ntp_*`,
  `total_amount`, `approved_slots`), which is why RQM curation is not a settings surface. Only the
  ADR-001 and ADR-007 migrations reference the table. Both the modal's docblock and the module
  README still describe it as "not yet migrated" and still promise session-local Preferences
  toggles, so those comments and the README are the stale part, not the behaviour.
- The `compact density` / `Save changes` controls and the session-local `useState` flag the older
  copy describes are gone — the modal's own header records the reason, that they persisted nothing
  and were removed so the surface stops pretending.
- The design's "Email notifications" and "Weekly digest" toggles are deliberately dropped: alerts
  are computed on read with no cron and no email, so the rows would promise a delivery mechanism
  that does not exist. That is also why the `notifications` stub stays empty.
- There is no program or RQM configuration here despite the module README naming it (FR-14) — RQM
  codes are set per batch through `setBatchRqmCodeAction` instead.

Anyone changing this surface should assume no configuration is stored: a new setting is a data
layer over `tenant_settings` plus a form, not a new row in this component. `sidebar.test.ts` pins
the props reaching the modal — including that `onSaved` is *not* among them — and the honest
placeholders when nothing resolves. Its Escape listener is the other half of the Escape ladder:
while an operation modal is open the Sidebar's listener stands down and the modal owns Esc, closing
itself rather than also dropping the drawer underneath.

## Shell: chrome with no FR

`modules/shell/` is navigation chrome, not a PRD feature domain. It is a module rather than
`shared/` because its components carry tenant and data context — and `shared/` must never import
`modules/` (rule 9); anything that starts reading data or encoding a rule belongs to its owning
module instead (rule 15). All that enforcement runs off `eslint.config.mjs`'s `domains` array:
for every listed module, its `data/` becomes a private zone — though the zone is written with
`modules/!(${d})/**` as its *target*, so it only bites code under `modules/`, never `app/`. The
array is the only switch — `activity` is on it and its `activity_log` writes are readable only from
`app/`; a module folder omitted from it has no enforced boundary at all, while a listed folder
with no `data/` (like `shell`) has an inert entry.

The live surface is `Sidebar` (nav, school switcher, operation overlays), `Topbar`, `MobileHeader`,
`MetricsRow` and the `NavDrawerProvider` context. Drawer and collapse state live in that provider
rather than in `Sidebar` because the expand button must sit outside `<aside>` once
`.sidebar.collapsed` sets it `visibility: hidden`; `useNavDrawer` throws outside the provider
rather than defaulting, so a stray shell component fails loudly instead of rendering an inert
control — and `sidebar.test.ts` mocks the hook, which is exactly why the throw has no test of its
own. `AuthHeader` (Clerk `SignInButton`/`SignUpButton`/`UserButton`) is in `ui/` but imported by no
layout in this app — the dashboard layout mounts the provider plus three of the four chrome
components — so treat it as available, not live.

`Sidebar` decides its Operations group from three independent inputs — real `profiles.role` (via
`isAdmin`), the platform-admin boolean, and `isTrainerRoute` — and a trainer route strips
everything but Settings regardless of role. That is why "Add user" (admin-only) and "Add school"
(platform-operator, ADR-006) are their own lists rather than entries in `OPERATIONS`: hiding is
usability, but the role is still the trusted one, so the row can be shown to exactly the people
whose route would accept it. The `All schools` overview row is gated the same way, on
`isAdmin && !isTrainerRoute`. Workspace rows are never gated — Billing shows for everyone because
its route redirects a trainer server-side (`redirect('/trainer')` off `resolveTrustedRole`, ahead
of the fetch), so the row is not a dead end despite being stripped from the trainer menu. Who is
trusted for what, and which axis wins, is
[Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md).

The load-bearing detail is that both flags come from *trusted* sources in
`app/(dashboard)/layout.tsx`: `resolveTrustedRole(dbRole)` over the profile row, never
`resolveRouteRole`, whose `?role=` preview override would let any caller conjure an admin row.
`isPlatformAdmin` is the boolean `security definer` RPC behind `modules/tenancy/data/platform.ts`,
a different axis from `profile_role` — holding `admin` at a school grants nothing there, and the
layout passes the boolean rather than a snapshot because a failed check should hide the row
rather than link into a denial. Neither flag authorizes anything: the route and Server Action
re-check and RLS sits under both, so `isAdmin: true` on the wrong person is a usability bug, not
a leak. `role` and `fullName` are the same server-resolved values and both are required props —
`null` means "it did not resolve", rendered as `Name not set` and no role tag, so a caller cannot
omit its way into a plausible-looking identity. `tenants` is required for the same reason: an
empty array is an explicit "no real membership exists", and the switcher then renders locked
rather than listing a fabricated catalog.

The school switcher is links, not local state. Each active-school resolution reads the URL
segment, so the switcher, the nav hrefs and the page data always name the same school; a script
switcher that only changed a label was the audit-of-record bug (I1). Off a scoped page the
resolution falls back to the default membership and then the first; with fewer than two
memberships the control renders locked with no `aria-haspopup`, and `tenant === null` renders
`School not set` / `Tenant setup pending` rather than a plausible name. A URL naming a school the
caller does not belong to resolves the same way instead of inventing a phantom school, so the
switcher names the default school while the segment layout renders its not-available state beside
it. Hrefs keep the current section, so switching school keeps the reader on the same screen.

The Escape ladder is held by `Sidebar`'s own listener and spans two layers, the school dropdown
first and then the drawer, with nothing while an operations modal is open (the modal owns it).
`SidebarOverlays` is where both operation modals render, handed the resolved tenant and identity so
each modal is a props-only leaf; it holds no toast any more — with `SettingsModal` reduced to a
close button, nothing sets one.

`Topbar` keeps only what the Sidebar cannot own — the sidebar-expand button and the bell —
because the Sidebar holds all branding, and the expand button has to live outside `<aside>` once
collapse sets it `visibility: hidden`. The expand button renders only while `collapsed`, so the
toggle is one-way from each surface. `MobileHeader` is the phone-only counterpart and adds only
the drawer hamburger below 800px. Neither has coverage in `sidebar.test.ts` — the provider is only
exercised indirectly there — so changes to the collapse or drawer entry points are verified by
hand or not at all.

**Why the KPI row is not in the layout.** A root layout does not re-render on client-side
navigation, so a metric row placed there kept the *previous* school's numbers after a school
switch. Only two surfaces render one: the school dashboard composes `KpiSummary` itself, passing
its `attention` count and reusing the same `metrics` object as its `billing` prop, while the
trainer page derives `deriveTrainerMetrics` and passes the result through `MetricsRow` — the bare
`.shell-kpis` placement wrapper whose docblock records exactly this split. Neither computes a
metric in the browser; the rule 5 isolation contract is
[Tenant Isolation and RLS](../architecture/tenant-isolation-and-rls.md). `KpiSummary` renders its
Needs-attention card only when `attention` is supplied, which is what makes it usable from both
places: the dashboard has a queue to point at, the shell row does not.

The trainer omission is in the DTO, not in CSS and not a prop switch: `deriveTrainerMetrics`
destructures `nextBilling`, `openBillingObligations`, `billingDeadlinesMissing` and
`overdueBilling` off the dashboard summary before returning, so the keys are gone from the object
itself, and `KpiSummary` renders its billing card only when `billing` is supplied — so the trainer
row is active-batches, documents and session-progress alone. **The trainer dashboard is a
deliberate placeholder**: `app/(dashboard)/trainer/page.tsx` renders the KPI row and a
title/subtitle/link block and nothing else, and fetches `getBatchesSnapshot()` with no tenant
argument because `can_read_batch` already limits rows to batches assigned to the caller. Its copy
promises attendance and training progress, which is why it is self-contained — the `attendance`
module is still a stub, so the page is sized to grow into an attendance home rather than growing
panels it would have to re-source. Trainers are redirected here from `/t/<code>/dashboard`
explicitly and from every other office screen through `requireScope`.

`sidebar.test.ts` is the coverage for the nav and identity contract — escape ordering (school menu
before drawer, nothing while an op modal owns Esc), the switcher's locked and not-set states, the
user card's initials and role tag, the four Operations list permutations including the trainer
route, and URL-over-default school resolution (including the foreign-code fallback and the
every-workspace-row-is-scoped assertion). `display-role.test.ts` pins the presentation
counterpart: `toOfficeRole` and `resolveDisplayRole` narrow an unknown or trainer role to the
read-only `viewer` variant, and an unrecognised `?role=` falls back to the trusted role rather
than being treated as one. `status-render.test.ts` covers the other half of the display contract:
status is text plus icon, never colour alone (rule 23), and an absent source renders "not
recorded" instead of `Infinity` or a zero.

## Where new chrome goes

Anything that starts reading data or encoding a rule belongs to its owning module — and
analytics/settings show the corollary: a screen composition whose data is another module's truth
stays a thin consumer, because the alternative is a second fetch of the same rows and a count that
can drift. A component that needs a profile, a tenant, or a fetch has already left `shared/`
(rule 15); a new chrome affordance reuses the shell primitives rather than forking them (rule 25).
Import direction and the `data/` privacy zones that enforce it are
[Module Boundaries and the Data Layer Pattern](../architecture/module-boundaries-and-data-pattern.md);
the route tree and the `(sections)` segment layout are
[Routing, Layout Gates and the Request Path](../architecture/nextjs-routing-and-request-path.md).
