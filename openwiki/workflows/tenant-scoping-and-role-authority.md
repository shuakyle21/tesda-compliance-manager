---
type: workflow
title: Tenant Scoping and Role Authority
description: The server-side path that decides which school a screen shows and what the caller may do under /t/[tenantCode] — scope resolution from the URL code, role resolution from profiles.role, the viewer and trainer gates, and why every Server Action re-resolves scope and role before writing.
tags: [workflow, tenancy, authorization, role-resolution, trusted-role, tenant-scope, viewer-denial, trainer-boundary, rls, failure-modes]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-08T07:57:49.887Z
---

# Tenant Scoping and Role Authority

Two questions run on every request under `/t/<code>/…`, in this order: *which school is this screen
about, and may the caller see it?* then *which role is acting?* The order is the design. The scope
resolves first and can stop the request; the role resolves second and can only narrow what renders.

Neither answer is the security boundary. Postgres RLS sits under every step and reads the same
`profiles.role` column and the same membership rows
([RLS model](../architecture/tenant-isolation-and-rls.md)). A mistake in this workflow therefore
**misleads rather than leaks** ([rule 1](repo://RULES.md#L20-L21), [rule 2](repo://RULES.md#L22-L27)):
a caller can be shown a write control the policy will deny, or another role's copy, but not another
school's rows. That is why the widening points at the end matter — they are accurate-looking wrong
answers.

The route tree hosting these calls — the `(dashboard)` authentication gate, the segment layout, the
legacy `?batch=` redirect stubs — belongs to
[Routing, Layout Gates and the Request Path](../architecture/nextjs-routing-and-request-path.md). This
page follows the data and the decisions through it.

## The scope selects; RLS authorizes

Rule 2 draws the line the whole page rests on. A `tenant_id = scope.tenantId` filter taken from a
validated `TenantScope` is *allowed* because it only picks one of the schools RLS already admits; a
JS-side tenant check used *as* access control is a bug even when it returns the right answer, because
it signals the query was written expecting no RLS. The same split is stated in
[`scope.ts`](repo://modules/tenancy/domain/scope.ts#L9-L14): *a scope is selection, not
authorization*, and a scope is only ever built from `profile.tenants` — itself an RLS-scoped read.

Two consequences are worth keeping in view all the way down. First, dropping RLS would still return
every school's rows for whoever asks; the scoping would look like it worked. Second, the failure mode
of a scope bug is a plausible wrong screen, not a 403.

## One role authority, one spoofable preview

| Source | Decides | Set by |
|---|---|---|
| `profiles.role` via `resolveTrustedRole` | every redirect, every action gate, every write | the database, through the admin assignment path |
| `?role=` search param via `resolveRouteRole` | which variant of an already-authorized screen renders | whoever typed the URL |

`app_private.current_role()` — the function every role-checking policy calls — selects `p.role` from
`public.profiles` for the row `app_private.current_profile_id()` resolves out of the JWT
([migration](repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L365-L378)).
Clerk is identity only and appears on neither side; when the dashboard read Clerk `publicMetadata.role`
while the sidebar read the database, one admin rendered as ADMIN and VIEWER on the same screen (audit
I5).

[`role.ts`](repo://modules/auth/data/role.ts) separates the two by contract. `resolveTrustedRole(dbRole)`
normalises `profiles.role` and returns `null` — no role at all, never a fallback — rather than inventing
one. `resolveRouteRole(params, dbRole)` tries the override first and falls through to the trusted
resolver. Its doc comment names the hazard: a real trainer requesting `?role=admin` would skip an
office-only redirect ([ADR-005](repo://docs/adr/ADR-005-demo-account-tenant-scoping.md#L120-L124)).

## The ordered path

```mermaid
flowchart TD
    A["Request /t/CODE/section"] --> B["(dashboard) layout: requireAuthenticatedUser"]
    B -- "no session" --> B1["redirect /sign-in"]
    B -- "session" --> C["resolveRouteScope, cached on one profile read"]
    C --> D{"snapshot state"}
    D -- "unknown" --> D1["layout: Couldn't verify your school access"]
    D -- "none / no memberships" --> D2["layout: NoTenantAccessState"]
    D -- "not-a-member" --> D3["layout: School not available + fallback link"]
    D -- "ok" --> E["requireScope"]
    E --> F{"profile.role is trainer"}
    F -- "yes" --> F1["redirect /trainer before any fetch"]
    F -- "no" --> G["page holds scope and profile"]
    G --> H{"writes offered"}
    H -- "trusted admin or coordinator" --> H1["write control rendered"]
    H -- "viewer or unresolved" --> H2["toOfficeRole narrows to read-only viewer"]
    G --> I["data query filtered by scope.tenantId"]
    H1 --> J["Server Action re-resolves scope and role"]
    J --> K["Postgres RLS"]
    I --> K
    K -- "no permitted row" --> K1["conflict-or-denied on writes; empty reads"]
    K -- "permitted" --> K2["rows mapped to render"]
```

*Every layer narrows; none authorizes. RLS answers last, and the write path re-asks both questions.*

## Step 1: one profile read, shared by layout and page

[`app/(dashboard)/tenant-scope.ts`](repo://app/(dashboard)/tenant-scope.ts) lives in `app/` for a
boundary reason, not an oversight: it joins `modules/auth`'s private `data/` (Clerk identity) to
`modules/tenancy`'s private `data/` (the profile read), and only `app/` may reach across that line —
`import/no-restricted-paths` targets every module against every other module's `data/` while leaving
`app/**` unrestricted ([rule 8](repo://RULES.md#L37-L43), [zones](repo://eslint.config.mjs#L40-L45)).
The rule it applies lives one module away, in `modules/tenancy/domain/scope.ts`.

`cache()` on `getSignedInProfile` — and on `getProfileSnapshot` beneath it, keyed by Clerk id — is what
makes the two-call shape affordable: the layout and the page ask the same question with the same code
and React dedupes that to one read. `cache()` is per-request, so it is a dedupe, never a stale cache.

`getSignedInProfile`'s non-`ok` outcomes are deliberately asymmetric: a failed identity read or any
non-`ok` snapshot other than `not-found` collapses to `'unknown'` ("we could not check"), while
`not-found` (authenticated, no `profiles` row yet — the provisioning webhook racing a first request)
collapses to `'none'`. `resolveRouteScope` tests `'unknown'` **before** `'none'`, so a check failure
never renders as "you were never assigned a school". `deriveTenantAccess` repeats the rule one module
down and [`tests/unit/tenant-access.test.ts`](repo://tests/unit/tenant-access.test.ts) pins both halves
by name. The provisioning side of that race is
[User Provisioning and Membership](user-provisioning-and-membership.md).

## Step 2: the scope outcome is not an access verdict

`resolveRouteScope` returns four arms, only one of which carries a `TenantScope`: `ok` / `not-a-member`
(with a `fallback` scope used solely for the link) / `no-tenant-access` / `unknown`. `scopeForCode`
lowercases both sides and returns `null` on no match, and a foreign code never widens to "all schools",
so the URL always ends up naming one school — the locked domain fact in `RULES.md`.
[`tests/unit/tenant-scope.test.ts`](repo://tests/unit/tenant-scope.test.ts) pins it in both directions.

**The layout owns the four arms** and renders the three non-`ok` ones
([`layout.tsx`](repo://app/(dashboard)/t/%5BtenantCode%5D/layout.tsx#L23-L49)). Each of the eight scoped
pages begins `const resolved = await requireScope(params); if (!resolved) return null;`. `requireScope`
returns `null` rather than calling `notFound()` because layouts and pages render in parallel and a
thrown 404 could beat the layout's explanation of *which* state applies; security does not rest on the
choice, since with no scope there is no tenant id to query with. `redirectToDefaultScope` in the same
file is what legacy unscoped paths use instead of a section layout.

## Step 3: the trainer refusal, and why it precedes every fetch

`ok` narrows to `{ scope, profile }`, which makes `requireScope` the first place holding both a
validated school and the trusted role — so it refuses a trainer there, immediately after narrowing,
with `redirect('/trainer')`. Two placements matter:

- **In the page path, not the layout.** A layout does not re-run on client-side navigation; a page does,
  so a trainer entering the office tree is sent out on the request that carries them in.
- **After the `ok` narrowing.** Only a scope-carrying request reaches the redirect; a trainer on a
  foreign code gets the layout's "School not available" instead of a bounce that hides the typo.

Because the refusal sits in `requireScope`, no office page starts its fetch for a trainer, and rule 5's
server-side omission holds structurally rather than route by route. The sibling guards inside `billing`
and `report` are not what performs the redirect — `requireScope` has already fired — but they are not
filler either: each of those pages fetches its own profile snapshot and derives the **membership**
verdict from it, so the trainer check rides on a snapshot it holds anyway
([billing](repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx#L44-L56),
[report](repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx#L47-L56)). The school
dashboard's `profile.role === 'trainer'` line beside `toOfficeRole(profile.role)` is the only pure
redundancy.

## Step 4: rendering the remaining authority answer

Every scoped screen is a full office screen, so once the trainer is gone the remaining role is an
office role and the open question is only *how much* to render. `toOfficeRole` answers least-privilege:
anything not `admin`/`coordinator`/`viewer` — `trainer`, `null`, an unrecognised string — becomes
read-only `viewer`, pinned as a rule in
[`display-role.test.ts`](repo://tests/unit/display-role.test.ts#L22-L40). Screens take the role
straight off the profile `requireScope` returned, with no second read: `documents` runs
`toOfficeRole(await resolveTrustedRole(profile.role))`, the dashboard narrows `profile.role` the same
way, and `batch-cards`/`table-view` build the RQM editor only for a trusted `admin`/`coordinator`,
handing every other role a read-only card.

`resolveDisplayRole(queryRole, trustedRole)` is the same override in front of the same narrowing. It is
pure, synchronous and has **no live caller in `app/`**; adding `?role=` support anywhere means adopting
`resolveRouteRole` deliberately, and billing is the sole importer.

The interesting case is **`?role=trainer`**. The redirect has already happened, so a previewed trainer
role is not one the screen can honour; the narrowing turns it into `viewer` and the viewer variant
renders. A preview can therefore move a screen toward `viewer` and never past what the trusted role
allowed, and it never survives into a decision.

Rule 24's six states are what map the remaining answer onto the DOM
([rule 24](repo://RULES.md#L91-L97)):

| State | Source | Scoped screens |
|---|---|---|
| loading | `t/loading.tsx`, above the segment layout | every scoped route |
| empty | `ok` snapshot, zero rows | dashboard, batch-cards, table-view, billing |
| no-results | filter yields nothing while rows exist | the client islands |
| error / sync-failed | `sync-failed` snapshot, checked **with** zero rows | dashboard `guardState`, batch-cards, table-view, billing |
| permission-denied | `?state=denied`, plus the hard trainer redirect | dashboard, billing (no screen of its own for `report`) |
| stale-data | `?state=stale` beside the "Data as of" stamp | billing only |

Two properties are load-bearing. **`permission-denied` is mostly a preview here**: because the trainer
is redirected, the only live denials a rendered office screen can meet are a write RLS refuses and a
school whose figures the caller's role excludes. And **`error` is checked before `empty`**, per rule
19 — a failed fetch yields zero rows, and guards ordered the other way would file it under "No batches
yet" and swallow the retry banner. The dashboard's `guardState` spells the precedence out
([`dashboard/page.tsx`](repo://app/(dashboard)/t/%5BtenantCode%5D/dashboard/page.tsx#L136-L161)) and
billing repeats it ahead of both empty arms
([`billing/page.tsx`](repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx#L98-L107)).

## Step 5: the write path re-asks both questions

A rendered control is never the authority. `POST`-side
[`t/[tenantCode]/actions.ts`](repo://app/(dashboard)/t/%5BtenantCode%5D/actions.ts) re-resolves the
school from a `tenantCode` **form field** against the caller's own memberships through the same
`resolveRouteScope` the page used — no tenant id is ever read from the form — then calls
`resolveTrustedRole(profile.role)` and refuses anything but `admin`/`coordinator`. Re-resolving rather
than trusting a hidden field means a form posted to the wrong URL, or posted with a tampered code, is
scoped by the server's own membership read; a forged school simply fails to resolve.

The sequence is fixed — **re-resolve, deny, validate, write** — and it separates "could not check" from
"refused": an `unknown` scope returns `SAVE_FAILED`, any other non-`ok` returns `DENIED`, and only a
validated input reaches the data layer. Both are pinned in `tests/unit/rqm-action.test.ts`, where both
resolvers are mocked — so the test proves the action's own policy, not that the page supplied a real
scope.

The write then lands on the single `batches` UPDATE policy, which restates the reasoning in SQL:
`can_manage_tenant(tenant_id)` on both `using` and `with check`, where the helper is
`current_role() in ('admin', 'coordinator') and can_access_tenant(tenant_id)`
([migration](repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L397-L406),
[policy](repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L551-L556)). For a
viewer the update matches zero rows, which the data layer reports as `conflict-or-denied` —
indistinguishable, on purpose, from a concurrent edit. One deny is thus stated three times — action,
policy, error copy — and only the policy enforces.

The role vocabulary is deliberately single. `Profile.role` is the shared `UserRole`, and the DB enum is
mapped into it once, totally, in `DB_TO_UI_ROLE`, so a new variant fails compilation until someone picks
its UI treatment ([`tenancy.ts`](repo://modules/tenancy/data/tenancy.ts#L34-L40),
[`profile.ts`](repo://modules/tenancy/domain/profile.ts), [rule 18](repo://RULES.md#L62-L64)). A second
local enum is how the two authorities drift apart again.

## Step 6: the fetch, the membership fold, and the DTO boundary

The fetch is a module `data/` call with `scope.tenantId` passed in. RLS reports "member of nothing" as a
successful empty read — indistinguishable from "this school has no batches" — so routes fold the verdict
with `withTenantAccess(snapshot, tenantAccess)`, which rewrites **only** an `ok` snapshot. A
`sync-failed` passes through untouched and `unknown` changes nothing
([`access.ts`](repo://modules/tenancy/domain/access.ts#L38-L58)). This is where the workflow meets the
DTO question: a wrong fold turns "you belong to no school" into "no batches yet" and offers an import
the caller cannot perform.

Discarding the trainer's *page* is not the same as trimming the *payload*. `deriveTrainerMetrics`
destructures the four billing keys out of the shared summary so they are absent from the object rather
than merely unrendered ([`metrics.ts`](repo://modules/batches/domain/metrics.ts#L66-L84)); `/trainer`
calls unscoped `getBatchesSnapshot()` and lets `can_read_batch` limit it to assigned batches — no tenant
filter and no role check of its own. That is rule 5's omission half done in a domain function, not in
CSS.

## The gates outside the redirect mechanism

Three places answer the role question differently on purpose, and each difference is a reason:

- **`users/new`**'s action prefers `resolveTrustedRole` because its Clerk-invitation branch runs with
  the service role and has no RLS beneath it — there, the action *is* the boundary.
- **`/schools/new`** uses neither resolver: platform admin is a separate axis, read from
  `current_user_is_platform_admin()` and not from `profiles.role` ([rule 30](repo://RULES.md#L104-L112)).
- **`/dashboard`** dispatches on `profile.role` alone (trainer to `/trainer`, admin to `/overview`,
  everyone else on to their default school), and **`/overview`** gates on
  `(await resolveTrustedRole(profile.role)) !== 'admin'` while giving `unknown` its own retry state
  rather than letting it fall through to the redirect.

## The two regressions this workflow exists to prevent

**The trainer omission (rule 5).** Trainer-facing DTOs must not carry billing deadline, billing
preparation, NTP lag, BSRS or financial fields, and the omission must be server-side. The workflow
fails it three ways, ordered by how quiet the failure is: the redirect moved into the *layout*
(client-side navigation then walks a trainer into a fetched office screen), the redirect gated on
`resolveRouteRole` (a real trainer adding `?role=admin` arrives and stays), and the guard placed
*before* the `ok` narrowing (a trainer on any foreign code renders the not-a-member state instead of
leaving). All three still *look* right; only the payload proves it — which is why the omission also
lives in `deriveTrainerMetrics`.

**The viewer denial (rule 4).** Viewer must be read-only **and server-denied**, not hidden. The
recurring bug is exactly rule 1's pair: hiding a control and calling it authorization. A read-only card
with no action gate, or an action whose only gate is the control that rendered it, leaves a viewer one
crafted `POST` away from a write; the `batches` UPDATE policy is what actually refuses. The reverse
failure is worse than it looks: a viewer shown an editor that always fails reads as a broken app, not as
a permission.

Neither regression is caught by reading one file. Both need the pair — the page's trust decision and the
domain function or action it leans on. That is the shape the tests take:
`tests/unit/tenant-scope.test.ts` mocks Clerk `publicMetadata.role` to prove the trusted resolver never
consults it, `tests/unit/rqm-action.test.ts` denies a viewer with the write mocked out, and
`tests/unit/status-render.test.ts` renders real components because a hidden billing column only shows up
in markup.

## Where authority can be silently widened

- **A redirect gated on `resolveRouteRole`.** The URL then picks the role and the trainer refusal
  collapses.
- **A screen reading `resolveDisplayRole` and assuming something is defended.** It is pure and
  callerless, so adopting it protects no redirect.
- **A role check reading anything but `profiles.role`.** Clerk metadata is the historic offender; a
  second role vocabulary is the same bug in new clothes.
- **A tenant code taken from the form instead of re-resolved.** Nothing on the write path enforces it;
  RLS refuses the wrong tenant, so the symptom is a silent zero-row update and a `conflict-or-denied`
  message about a concurrent edit that never happened.
- **`unknown` collapsed into `none`.** Both `resolveRouteScope`'s ordering and `deriveTenantAccess`'s
  switch carry it; a "simplification" tells a provisioned coordinator they were never assigned.
- **`empty` checked before `error`.** A broken fetch reads as a tidy empty screen and the retry banner
  disappears (rule 19).
- **A dead `cache()`.** Two profile reads per request is a cost until the page consumes a snapshot the
  layout already read and the two diverge.
- **A control rendered, or a role narrowed, at a layer other than the page after `requireScope`.** The
  layout has no profile to narrow, and a layout-level decision is stale on the second navigation.

## Trap 1 — a JS tenant filter read as authorization

`scopeForCode` looks like an access check and `tenant_id = <code from the URL>` looks like it secures a
query. It does not: delete RLS and every school's rows still come back for whoever asks. A JS tenant
check used *as* access control is a bug even when it returns the right answer, because it signals the
query was written expecting no RLS (rule 2).

## Trap 2 — previewing your way out of a server denial

`?role=admin` changes no decision: the trainer redirect still fires and viewer writes still fail at the
policy. The subtle version is a build that gates a redirect on the preview — correct for every office
role, broken for exactly the one role a URL can claim. Per-table policy detail, including why `batches`
admits only `admin`/`coordinator` on UPDATE, is on
[Supabase Data Model and RLS](../architecture/data-model-and-rls.md).