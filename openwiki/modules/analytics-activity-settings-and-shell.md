---
type: module-group
title: Analytics, Activity Log, Settings and App Shell
description: One scope for the four modules that own no lifecycle state — analytics as props-only Tremor charts over the shared batch snapshot, the append-only activity feed with its single best-effort writer, the toast-only settings overlay, and the shell chrome whose sidebar is the one surface where a role can be spoofed but not enforced.
tags: [modules, analytics, activity-log, audit, settings, app-shell, navigation, presentation-role]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
---

# Analytics, Activity Log, Settings and App Shell

These four modules are grouped because each is thin and none owns a table of consequence.
`analytics` computes nothing of its own, `settings` persists nothing, `shell` is chrome with no FR,
and `activity` is the one place app code *writes* an audit row — so its failure mode is the mirror
image of the other three: a write that never reaches it.

`modules/settings/` is `ui/SettingsModal.tsx` and nothing else, `modules/analytics/` is
`ui/AnalyticsView.tsx` and nothing else, and `modules/shell/` is `ui/` only. `analytics` and
`settings` are also README-only in part: each README still describes a planned `data/` layer that
does not exist (and each README's own claims about its UI are stale — see the module sections). The
one-line untruth is cheap, but a module README is what an agent reads first, so correct it before
trusting it. `modules/activity/` is the only one of the four with a real `data/` layer beside one
`ui/` panel.

`shared/` stays in scope as the layer these four must *not* drift into. `shared/` is leaf-level — an
`import/no-restricted-paths` zone fails lint if it imports `modules/`, `app/`, or
`lib/supabase/database.types.ts` (rules 9 and 10). That is the whole reason `shell` is a module; see
[Module Boundaries and the Data Layer Pattern](../architecture/module-boundaries-and-data-pattern.md)
for the direction itself.

## Read this first: the shell's role signal is presentation, not authority

The single riskiest thing on this page is the triangle between `?role=`, `app/(dashboard)/layout.tsx`
and `Sidebar`. Two role resolvers exist and they differ by exactly one input:

| Resolver | Reads | Kind |
| --- | --- | --- |
| `resolveTrustedRole(dbRole)` | `profiles.role` only — the column RLS reads | async, returns `null` for anything unrecognised |
| `resolveRouteRole(params, dbRole)` | `?role=` first, then the trusted role | async, the only function that reads the search param |
| `resolveDisplayRole(queryRole, trustedRole)` | override, then a least-privilege narrowing | pure, synchronous |
| `toOfficeRole(role)` | the narrowing alone — anything not `admin`/`coordinator`/`viewer` becomes `viewer` | pure |

The dashboard layout takes the **trusted** path: `getProfileSnapshot`, then
`resolveTrustedRole(dbRole) === 'admin'`, and it passes the raw `dbRole` down as `role`. It never
calls `resolveRouteRole`, deliberately — a caller typing `?role=admin` must not conjure the
admin-only "Add user" row. `tests/unit/display-role.test.ts` pins the other side of the same
contract: `toOfficeRole` and `resolveDisplayRole` narrow `trainer`, `null` and any unrecognised string
to the read-only `viewer`, and an unrecognised `?role=` falls through to the trusted role rather than
being treated as one.

The trap is that `?role=` is *live everywhere else*. Every office page resolves the variant itself
with `toOfficeRole(...)`, and `billing` uses `toOfficeRole(await resolveRouteRole(...))`, so a preview
really does change what renders on those screens. The sidebar is the one surface that ignores the
preview — it does not even receive the search params, being a Client Component reading `usePathname`.
So an agent who "adds `?role=` support to the sidebar for consistency" makes the app **look more
permissive than the server is**: a real viewer who types `?role=admin` would get an Import records /
Add user menu over a page still drawing read-only viewer chrome and over Server Actions that still
return `denied` (the RQM action checks `resolveTrustedRole` and denies anyone who is not admin or
coordinator). Conversely, leaving it out means "menu says admin, screen says viewer" when previewing
as a lesser role. Both are defensible; only the *mixed* state, where the nav and the page disagree,
is a bug, and which one a change picks is a deliberate decision. Who is trusted for what, and why the
spoofable axis must never gate a decision, is
[Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md); the
presentation boundary is also on [Design System](../architecture/design-system.md).

A second shell input is on a different axis entirely: `isPlatformAdmin` is the boolean
`security definer` RPC behind `modules/tenancy/data/platform.ts`, not a `profiles.role` read. Holding
`admin` at a school grants nothing there, and the layout runs it in the same `Promise.all` as the
profile but passes only the boolean, because a failed check should hide the row rather than link into
a denial.

## Analytics: a chart layer over someone else's snapshot

`app/(dashboard)/t/[tenantCode]/(sections)/analytics/page.tsx` resolves the school scope with
`requireScope`, fetches `getBatchesSnapshot(scope.tenantId)`, folds tenant access, and hands
`Batch[]` to the client island `AnalyticsView`. No chart data is queried separately and there is
no analytics table — the snapshot *is* the analytics source. Importing three modules' `data/` here
(tenancy, batches) is legal only because the page lives in `app/`.

The consequence worth knowing is that counts cannot drift. The alerts donut is built from
`alertCategoryCounts(batches)`, the same function the dashboard's alerts surface uses on the
same rows, and there is no stored alert-count table (alerts are computed on read). A second,
persisted alert count would be the way this breaks. The same holds for document compliance:
`AnalyticsView` scores each batch against *its own* program catalog through `criticalRequirements`,
and ADR-004's untracked rule means a batch tracking no critical requirement is filtered out of the
ranking rather than plotted at 0% — unknown is not zero. When nothing at all is scored the card names
which of the two causes applies (no requirements defined at all, or no batch tracking one) instead of
leaving an empty titled frame. The "—" convention behind that stance, and the rest of the rules the
charts sit under, is [Design System](../architecture/design-system.md).

Analytics is the deliberate exception to the app's hand-rolled chart primitives: Tremor renders
through Recharts, so `AnalyticsView` is a `'use client'` island while the route stays a Server
Component (rule 26 — client islands only for interactivity, and Recharts needs the browser).
Tremor's own styling is left alone rather than mapped onto design-system tokens, scoped by the tremor
config's `content` globs. `AnalyticsView` is props-only: each figure comes from the page's snapshot or
a module's `domain/`, so nothing here is a client-side aggregation over untrimmed rows — but note
that the six charts do plot `ntpLag`, which rule 5 otherwise strips *from the trainer DTO*. Analytics
is an office screen behind `requireScope`'s trainer redirect, so that is consistent, not a leak.

Its guard ladder follows rule 19's ordering rather than a tidy `status !== 'ok'`: `sync-failed`
renders the banner, `no-tenant-access` renders `NoTenantAccessState` — six "cannot be scored"
panels would otherwise describe a school the caller has no membership for — and `AnalyticsView` is
skipped for a `sync-failed` snapshot that produced no rows *and* for `no-tenant-access`. That
`sync-failed` condition matters because `withTenantAccess` rewrites *only* an `ok` snapshot
(`access === 'none' && status === 'ok'`), so "you belong to no school" can never bury a real fetch
failure. The third state, `unconfigured`, has no arm of its own: it is neither banner nor
no-access, so with zero rows it falls through to `AnalyticsView`, which renders its "No data to
chart" empty state — honest, but without saying that no database is configured.

The page also sits under the `/t/[tenantCode]` segment layout, which is the outer scope gate: it
resolves the URL's code against the caller's own memberships and renders "School not available",
`NoTenantAccessState`, or "Couldn't verify your school access" *in place of* the page. So the
`no-tenant-access` branch above covers the same condition one level in, while a foreign code is
normally answered by the layout and the page never runs. `requireScope` additionally bounces a
trainer to `/trainer` before any fetch.

The header's "Export" button is markup only — it wires no handler — so analytics export is a
planned capability, not a working one, and the activity log's export button is the same. Neither
`AnalyticsView` nor `SettingsModal` has a unit test of its own; the
`alertCategoryCounts`/`criticalRequirements` derivations the chart layer consumes are the tested
surface, and `tests/unit/sidebar.test.ts` renders the real `Sidebar` (with `SettingsModal` inside
it), so the overlay props and the Escape ladder below are pinned there rather than in a component
test.

## Activity Log: what is recorded, and what deliberately is not

The audit trail is narrow on purpose, and the narrowness is the fact a new write has to reckon
with.

**What is recorded.** `modules/activity/data/activity.ts` is the full fetch → map → derive
contract (rule 17) and the only `activity_log` writer in the repository. `ACTION_TO_TONE` is a
**total** `Record<ActivityAction, ActivityEvent['tone']>` — the same compilation discipline as
`DB_TO_UI_STAGE` (rule 18): adding an `activity_action` enum value in Postgres and regenerating
`database.types.ts` fails the build here until somebody picks a tone. The bridge is deliberately
coarse and says so: the DB enum
(`created`/`updated`/`uploaded`/`submitted`/`verified`/`deleted`/`system_note`) is generic CRUD,
while severity narrative ("lag exceeded") has no column, so `verified` is the only `green` and
`system_note` the only `amber`. Choosing a tone is a UX decision here, not a recording of what
happened.

`mapActivityLogRow` is the pure mapper and never assumes an actor: a system event has a null
`profiles` join and renders `who: 'System'`, `role: 'system'`. `toRelativeWhen` turns an
unparseable timestamp into `''` instead of `Invalid Date`, and displays a future-dated row as a
date rather than hiding it. Tone is a coloured dot beside text, not the sole signal (rule 23).

**What is not recorded.** `appendActivity(entry)` is the only insert and it is **best effort by
contract**: the caller's write has already committed, so a logging failure is written to the
server console and returned as `{ ok: false }`, never thrown, never rolled back. The reporting
channel is the single Server Action that calls it, `setBatchRqmCodeAction` in
`app/(dashboard)/t/[tenantCode]/actions.ts` — and the *event*, not the write, is conditional:
re-saving an identical code skips the entry, otherwise it records `action: 'updated'` on
`entity_type: 'batch'` with `from`/`to`/`source` in `metadata` and surfaces `logFailed` so
`RqmCodeEditor` can print "The activity log entry could not be written." beside the saved code.
A successful edit with a failed append is therefore *silent* on the dashboard and the activity
log, and visible only where the edit happened.

The rest of the write surface is the gap: no other route, action or module calls
`appendActivity`, and there is no Postgres trigger on `activity_log`. Batch edits, uploads,
verifications and deletions that go through their own data-layer writes leave no event, and the
feed renders exactly what the action path recorded. Treat "an action happened" and "an action
was audited" as different claims until a writer covers them, and add the `appendActivity` call
in the same change as any new write you want audited.
`tests/unit/rqm-action.test.ts` mocks `appendActivity` and pins the other half — that a failed
append still reports the save as saved with `logFailed`, and that an identical re-save never
calls it.

**Why editing or deleting a log row hurts.** No app code updates or deletes an `activity_log` row,
so the feed's value is that a row is immutable testimony: it records what someone said happened, by
whom, and when. Rewriting a summary retroactively changes the history that ADR-001 X2 and ADR-007
Elig-6 lean on — both make a mutable entity (attendance correction, late dropout fix) defensible
*because* each change is supposed to leave an append. A delete is worse than an edit in one
specific way: `batch_id` is `on delete set null` and `profile_id` too, so the FK cascades are
designed to keep the row and lose only its pointer — but a hand-run `delete` removes the testimony
entirely, and nothing restores it. `created_at` is the sort key of every read and the only "when"
there is; `summary` is `not null` and `metadata` defaults to `'{}'`, so an append with nothing to say
is a valid row, while an edit that blanks the summary is not.

**Who may write.** The one place the database enforces nothing stronger than membership: `Tenant users
can read activity log` is `can_access_tenant(tenant_id)` and the insert policy is the same predicate
with no role check — so a **viewer** can insert, while most writes elsewhere bottom out in
`can_manage_tenant()`. Rule 4's viewer read-only stance is about the entity rows, not the log. Adding
`for update`/`for delete` policies would be an additive migration, and is the first thing to do if
in-app correction ever becomes a requirement.

### Reading it back

`getActivitySnapshot(limit, offset, tenantId)` mirrors the batches layer's shaping. The
`tenant_id` filter only *selects* which of the caller's schools is shown on top of RLS (rule 2).
Paging fetches one row past the page (`range(offset, offset + limit)`) and derives `hasMore` from
the overflow, so the page needs no count query. `limit` is optional and an unbounded call returns
the whole feed with `hasMore === false`. `ActivitySnapshot` is the full union and its own comment
records the trap: RLS reports "you belong to no school" as a **successful empty feed**, which
would read as "no activity yet", so the route folds `no-tenant-access` in with
`withTenantAccess(…, tenantAccessOf(profile))`. Only the route can fold it; a data layer cannot
see a profile.

The paged route reads `?page=N` (`PAGE_SIZE = 50`), labels the subline `Page N` only once past
the first page, and offers "Load older events" only while `hasMore` holds. The link carries
`?page=N+1` and nothing else, so each older page is re-derived from the URL rather than
accumulated client-side — which is why the subline is a page label, not a running event count.
The dashboard's `RecentActivityPanel` is handed six events fetched bounded —
`getActivitySnapshot(6, 0, scope.tenantId)` — rather than slicing a full feed, and renders its own
empty sentence. Unlike the feed route, the dashboard does not fold access on the activity read, so
a no-tenant snapshot simply shows as no events beneath a dashboard that has already explained
why. The unscoped `/activity-log` route is only a `legacyRoute` forwarder. The Topbar's bell links
here and stays inside the current school's scope; there is no read/seen column, so it carries no
unread badge rather than a fabricated number, and it is hidden on `/trainer/*`, which has no
activity-log nav row.

## Settings: a toast, not a write

`SettingsModal` is not a route; it is an overlay the Sidebar's Operations group opens, mounted
inside `SidebarOverlays`. It shows the real signed-in name, role, school name and code passed down
from the layout, so the Workspace section is truthful. Nothing else persists:

- `tenant_settings` *is* migrated (ADR-001 §11: signatories, letterhead, `partial_billing_enabled`,
  `max_absences`, `progress_threshold_percent`) with a `can_access_tenant` read policy and a
  `can_manage_tenant` write policy — but it has no data layer and no UI here, so the modal still
  has nothing to write. Only ADR-001's migration references it; no `modules/*/data/` file does.
  The modal's own docblock still says the table is "not yet migrated", so the comment is the stale
  part, not the behavior.
- "Save changes" calls `onSaved`, which closes the modal and shows a `Settings saved` toast.
- The one Preferences row, compact density, is local `useState` — a reload resets it; the `Switch`
  is wired to the flag and `.density-compact` is applied nowhere, because applying it would mean
  lifting the flag above the Server Component layout.
- The design's "Email notifications" and "Weekly digest" toggles are deliberately dropped: alerts
  are computed on read with no cron and no email, so the rows would promise a delivery mechanism
  that does not exist. That is also why the `notifications` stub stays empty.
- The two control groups and the Save path are the whole surface: there is no program or RQM
  configuration here despite the module README naming it (FR-14) — RQM codes are set per batch
  through `setBatchRqmCodeAction` instead. The README also says the Preferences toggles are
  "session-local" and that the whole thing exists to feed a `tenant_settings` data layer later;
  read that as an intent, not a current state.

**What a new setting actually needs.** The table being migrated is the *tail* of the work, not the
head: `tenant_settings` is one row per tenant (`tenant_id` unique) with nullable override columns —
`max_absences` is explicitly a null-means-inherit override of `program_billing_rules`, "never a
duplicate default, so the two cannot silently disagree". So a new setting whose value another module
also derives needs three decisions before any UI: which layer owns the default, whether the tenant
column is nullable (inherit) or `not null default`, and which server path reads it — because the
modal is a Client Component and RLS, not the overlay, is what enforces `can_manage_tenant`. Then the
data layer and the migration, then the control. A toggle rendered first and backed later is how the
compact-density switch ended up wired to nothing.

Anyone changing this surface should assume no configuration is stored.
`sidebar.test.ts` pins the props reaching the modal, the honest placeholders when nothing
resolves, and that the toast is set only after a save.

## Shell: chrome with no FR

`modules/shell/` is navigation chrome, not a PRD feature domain. It is a module rather than
`shared/` because its components carry tenant and data context and `shared/` must never import
`modules/` (rule 9); anything that starts reading data or encoding a rule belongs to its owning
module instead (rule 15). That enforcement runs off `eslint.config.mjs`'s `domains` array: each
listed module's `data/` becomes a private zone for every other module (rule 8), generated from the
array entry. The array is the only switch — `activity` and `settings` are on it, and a module folder
omitted from it has no enforced boundary at all, while a listed folder with no `data/` (like `shell`)
has an inert entry.

The live surface is `Sidebar` (nav, school switcher, operation overlays), `Topbar`, `MobileHeader`,
`MetricsRow` and the `NavDrawerProvider` context. Drawer and collapse state live in that provider
rather than in `Sidebar` because the expand button must sit outside `<aside>` once
`.sidebar.collapsed` sets it `visibility: hidden`; `useNavDrawer` throws outside the provider
rather than defaulting, so a stray shell component fails loudly instead of rendering an inert
control. `AuthHeader` (Clerk `SignInButton`/`SignUpButton`/`UserButton`) is in `ui/` but rendered
by no layout here — the dashboard layout mounts the provider plus the four chrome components
only — so treat it as available, not live.

`Sidebar` decides its Operations group from three independent inputs — real `profiles.role` (via
`isAdmin`), the platform-admin boolean, and `isTrainerRoute` — and a trainer route strips
everything but Settings regardless of role. That is why "Add user" (admin-only) and "Add school"
(platform-operator, ADR-006) are their own lists rather than entries in `OPERATIONS`: hiding is
usability, but the role is still the trusted one, so the row can be shown to exactly the people
whose route would accept it. The `All schools` overview row is gated the same way, on
`isAdmin && !isTrainerRoute`. Workspace rows are never gated — Billing shows for everyone because
its route redirects trainers server-side (`redirect('/trainer')` on the trusted role), so the row
is not a dead end despite being stripped from the trainer menu. Neither flag authorizes anything:
the route and Server Action re-check and RLS sits under both, so `isAdmin: true` on the wrong
person is a usability bug, not a leak.

`role` and `fullName` are the same server-resolved values and both are required props —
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

Three components share one Escape ladder held by `Sidebar`'s own listener: the school dropdown
first, then the drawer, and nothing while an operations modal is open (the modal owns it). The
op overlays and their completion toast live in `SidebarOverlays`, inside the same subtree, because
the toast has to outlive the modal that set it — and because `onSaved` closes the modal and sets
the toast in one callback, so neither can be stranded by a failed close.

`Topbar` keeps only what the Sidebar cannot own — the sidebar-expand button and the bell —
because the Sidebar holds all branding, and the expand button has to live outside `<aside>` once
collapse sets it `visibility: hidden`. The expand button renders only while `collapsed`, so the
toggle is one-way from each surface. `MobileHeader` is the phone-only counterpart and adds only
the drawer hamburger below 800px. Neither has coverage in `sidebar.test.ts` — the provider is only
exercised indirectly there — so changes to the collapse or drawer entry points are verified by
hand or not at all.

**Why the KPI row is not in the layout.** A root layout does not re-render on client-side
navigation, so a metric row placed there kept the *previous* school's numbers after a school
switch. Only two surfaces render one: the school dashboard composes `KpiSummary` itself with an
`attention` count, while the trainer page derives `deriveTrainerMetrics` and passes the result
through `MetricsRow` — the bare `.shell-kpis` placement wrapper whose docblock records exactly
this split. Neither computes a metric in the browser; the rule 5 isolation contract is
[Tenant Isolation and RLS](../architecture/tenant-isolation-and-rls.md).

The trainer omission is in the DTO, not in CSS and not a prop switch: `deriveTrainerMetrics`
destructures `nextBilling`, `openBillingObligations`, `billingDeadlinesMissing` and
`overdueBilling` off the dashboard summary before returning, and `KpiSummary` renders its billing
card only when `billing` is supplied — so the trainer row is active-batches, documents and
session-progress alone. **The trainer dashboard is a deliberate placeholder**:
`app/(dashboard)/trainer/page.tsx` renders the KPI row and a title/subtitle/link block and nothing
else, and fetches `getBatchesSnapshot()` with no tenant argument because `can_read_batch` already
limits rows to batches assigned to the caller. Its copy promises attendance and training
progress, which is why it is self-contained — the `attendance` module is still a stub, so the page
is sized to grow into an attendance home rather than growing panels it would have to re-source.
Trainers are redirected here from `/t/<code>/dashboard` and from Billing.

`sidebar.test.ts` is the coverage for the nav and identity contract — escape ordering (school menu
before drawer, nothing while an op modal owns Esc), the switcher's locked and not-set states, the
user card's initials and role tag, the four Operations list permutations including the trainer
route, and URL-over-default school resolution (including the foreign-code fallback and the
every-workspace-row-is-scoped assertion). `display-role.test.ts` pins the presentation
counterpart: `toOfficeRole` and `resolveDisplayRole` narrow an unknown or trainer role to the
read-only `viewer` variant, and an unrecognised `?role=` falls back to the trusted role rather
than being treated as one. `status-render.test.ts` covers the other half of the display contract:
status is text plus icon, never colour alone (rule 23), and an absent source renders "not
recorded" instead of `Infinity` or a zero. Note what `sidebar.test.ts` mocks away: `usePathname`,
`useNavDrawer` and all of React's hooks, so it asserts the tree `Sidebar` returns, not the
provider's behaviour — the sibling `SchoolSwitcher`/`SidebarOverlays` exercises run against a
tenant fixture because the top-level `Sidebar` has no resolved tenant of its own.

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