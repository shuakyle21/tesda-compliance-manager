---
type: "Reference"
title: "Analytics, Activity Log, Settings and App Shell"
openwiki_generated: true
verified:
  - by: openwiki/0.9.0
    at: 2026-12-11T03:35:17.637Z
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
`docs/adr/ADR-004-untracked-document-semantics.md`'s "untracked is unknown, not zero" rule, are
what keep `AnalyticsView` in the chart layer instead of deciding compliance itself.

## Analytics: a chart layer over someone else's snapshot

`app/(dashboard)/t/[tenantCode]/(sections)/analytics/page.tsx` resolves the school scope with
`requireScope` — which also bounces a trainer to `/trainer` before any fetch — then fetches
`getBatchesSnapshot(scope.tenantId)`, folds tenant access, and hands `Batch[]` to the client island
`AnalyticsView`. No chart data is queried separately and there is no analytics table — the snapshot
*is* the analytics source.

The consequence worth knowing is that counts cannot drift. The alerts donut is built from
`alertCategoryCounts(batches)`, the alert engine's category roll-up over the same class of rows
the dashboard's Needs-attention queue consumes, and there is no stored alert-count table (alerts
are computed on read, a locked domain fact). A second, persisted alert count would be the way this
breaks. The same holds for document compliance: `AnalyticsView` scores each batch against *its
own* program catalog through `criticalRequirements`, and ADR-004's untracked rule means a batch
tracking no critical requirement is filtered out of the ranking rather than plotted at 0% —
unknown is not zero. When nothing at all is scored the card says which of the two causes applies
(no requirements defined at all, or no batch tracking one) instead of leaving an empty titled
frame. "No critical document requirements defined" is the state a school sees on a freshly seeded
program catalog, so it is a reachable, routine screen — not an edge case.

Analytics is the deliberate exception to the app's hand-rolled chart primitives: Tremor renders
through Recharts, so `AnalyticsView` is a `'use client'` island while the route stays a Server
Component (rule 26 — client islands only for interactivity, and Recharts needs the browser).
Tremor's own styling is left alone rather than mapped onto design-system tokens. `AnalyticsView`
is props-only: each figure comes from the page's snapshot or a module's `domain/`, so nothing
here is a client-side aggregation over untrimmed rows and the module adds no rule 5 exposure of
its own — the fields it plots (progress, NTP lag, scholars) are fields the trainer is allowed to
see.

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
with.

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
though the `.activity-dot` / `.tone` classes the dot depends on live in `globals.css`, which is
not in this checkout, so the dot's colour can only be verified by eye.

**What is not recorded.** `appendActivity(entry)` is the only insert and it is **best effort by
contract**: the caller's write has already committed, so a logging failure is written to the
server console and returned as `{ ok: false }`, never thrown, never rolled back. It also returns
`{ ok: false }` outright while the environment is `unconfigured`, which makes any successful write
in a database-less deployment report `logFailed`. The reporting channel is the single Server Action
that calls it, `setBatchRqmCodeAction` in `app/(dashboard)/t/[tenantCode]/actions.ts` — and the
*event*, not the write, is conditional: re-saving an identical code skips the entry, otherwise it
records `action: 'updated'` on `entity_type: 'batch'` with `from`/`to`/`source` in `metadata` and
surfaces `logFailed` so `RqmCodeEditor` can print "The activity log entry could not be written."
beside the saved code. A successful edit with a failed append is therefore *silent* on the
dashboard and the activity log, and visible only where the edit happened.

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
in the same change as any new write you want audited.
`tests/unit/rqm-action.test.ts` mocks `appendActivity` and pins the other half — that a failed
append still reports the save as saved with `logFailed`, and that an identical re-save never
calls it.

**Who may write.** The audit intent is append-only, and it is the one place the database enforces
nothing stronger than membership: `Tenant users can read activity log` is `can_access_tenant(tenant_id)`
and the insert policy is the same predicate with no role check — so a **viewer** can insert,
while most writes elsewhere bottom out in `can_manage_tenant()` (rule 4's viewer read-only stance
is about the entity rows, not the log). Only `select` and `insert` policies exist: no app code
updates or deletes an `activity_log` row, and nothing stops one either, because no `update`/`delete`
policy is defined. ADR-001 X2 leans on this: attendance is mutable in place and every edit is
supposed to write an `activity_log` event, and ADR-007 Elig-6 handles a late dropout correction
the same way.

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
with `Number.parseInt(pageParam ?? '0', 10) || 0` inside `Math.max(0, …)`, so a garbage or negative
`?page=` degrades to the first page rather than to a broken `range`. Its render ladder puts
`no-tenant-access` ahead of "nothing to show": `events.length === 0 && noTenantAccess` renders
`NoTenantAccessState`, then plain empty renders "No activity yet", then rows. The sync-failed
banner sits *outside* that ladder with its own retry link, so a failed fetch never reads as an
empty feed.

The dashboard's `RecentActivityPanel` is handed six events fetched bounded —
`getActivitySnapshot(6, 0, scope.tenantId)` — rather than slicing a full feed, and renders its own
empty sentence. Unlike the feed route, the dashboard does not fold access on the activity read: it
only runs after its own batch-snapshot guard, so a no-tenant verdict is normally already answered
there and the panel simply shows no events. The unscoped `/activity-log` route is only a
`legacyRoute` forwarder.

The Topbar's bell links here and stays inside the current school's scope; there is no read/seen
column, so it carries no unread badge rather than a fabricated number, and it is hidden on
`/trainer/*`, which has no activity-log nav row.

## Settings: a toast, not a write

`SettingsModal` is not a route; it is an overlay the Sidebar's Operations group opens, mounted
inside `SidebarOverlays`. It shows the real signed-in name, role, school name and code passed down
from the layout, so the Workspace section is truthful. Nothing else persists:

- `tenant_settings` *has* been migrated (ADR-001 §11: signatories, letterhead,
  `partial_billing_enabled`, progress threshold, and — since ADR-007 — a nullable
  `max_absence_percent` override) with a `can_access_tenant` read policy and a `can_manage_tenant`
  write policy — but it has no data layer and no UI here, so the modal still has nothing to write.
  Columns that moved live on the *batches* table beside it (`rqm_code`, `ntp_*`, `total_amount`,
  `approved_slots`), which is why RQM curation is not a settings surface. Only the ADR-001 and
  ADR-007 migrations reference the table; no `modules/*/data/` file does. The modal's own docblock
  still says the table is "not yet migrated", so the comment is the stale part, not the behavior.
- "Save changes" calls `onSaved`, which closes the modal and shows a `Settings saved` toast.
- The one Preferences row, compact density, is local `useState` — a reload resets it; the `Switch`
  is wired to the flag and the `.density-compact` class its docblock reserves is applied nowhere,
  because applying it would mean lifting the flag above the Server Component layout.
- The design's "Email notifications" and "Weekly digest" toggles are deliberately dropped: alerts
  are computed on read with no cron and no email, so the rows would promise a delivery mechanism
  that does not exist. That is also why the `notifications` stub stays empty.
- The two control groups and the Save path are the whole surface: there is no program or RQM
  configuration here despite the module README naming it (FR-14) — RQM codes are set per batch
  through `setBatchRqmCodeAction` instead.

Anyone changing this surface should assume no configuration is stored: a new setting is a data
layer over `tenant_settings` plus a lifted flag, not a new row in this component.
`sidebar.test.ts` pins the props reaching the modal, the honest placeholders when nothing
resolves, and that the toast is set only after a save. Its Escape listener is the other half of the
Escape ladder: while an operation modal is open the Sidebar's listener stands down and the modal
owns Esc, closing itself rather than also dropping the drawer underneath.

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
own. `AuthHeader` (Clerk `SignInButton`/`SignUpButton`/`UserButton`) is in `ui/` but rendered by no
layout in this app — the dashboard layout mounts the provider plus three of the four chrome
components — so treat it as available, not live.

`Sidebar` decides its Operations group from three independent inputs — real `profiles.role` (via
`isAdmin`), the platform-admin boolean, and `isTrainerRoute` — and a trainer route strips
everything but Settings regardless of role. That is why "Add user" (admin-only) and "Add school"
(platform-operator, ADR-006) are their own lists rather than entries in `OPERATIONS`: hiding is
usability, but the role is still the trusted one, so the row can be shown to exactly the people
whose route would accept it. The `All schools` overview row is gated the same way, on
`isAdmin && !isTrainerRoute`. Workspace rows are never gated — Billing shows for everyone because
its route redirects a trusted trainer server-side (`redirect('/trainer')` off `resolveTrustedRole`,
ahead of any preview override), so the row is not a dead end despite being stripped from the
trainer menu. Who is trusted for what, and which axis wins, is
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
The op overlays and their completion toast live in `SidebarOverlays`, inside the same subtree,
because the toast has to outlive the modal that set it — and because `onSaved` closes the modal and
sets the toast in one callback, so neither can be stranded by a failed close.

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
panels it would have to re-source. Trainers are redirected here from `/t/<code>/dashboard` and
from Billing.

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