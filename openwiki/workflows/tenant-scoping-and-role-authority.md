---
type: workflow
title: Tenant Scoping and Role Authority
description: How a /t/[tenantCode] request picks which school a screen is about and what the caller may do without ever authorizing in JS — the cached profile read, the four-way scope resolution, resolveTrustedRole versus the presentation-only ?role= override, and the server-side denials (viewer writes, trainer payloads) that the rendered screen only reflects.
tags: [workflow, tenancy, authorization, role-resolution, trusted-role, display-role, trainer-boundary, rls, failure-modes]
sources:
  - id: openwiki-source-d5b285e555b6625fe0efdaa2
    resource: repo://app/(dashboard)/dashboard/page.tsx
  - id: openwiki-source-a8f82cfd8b3b550b92770944
    resource: repo://app/(dashboard)/legacy-redirect.tsx
  - id: openwiki-source-c6dae8084d42ad61957f6c24
    resource: repo://app/(dashboard)/overview/page.tsx
  - id: openwiki-source-b20398739f9d1bb1e83b20b2
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/batch-cards/page.tsx
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-b2197972d3af51fefd258a4a
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/documents/page.tsx
  - id: openwiki-source-79e2020a0930b43798845956
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx
  - id: openwiki-source-377995b97e2edfb728fa1c9e
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/table-view/page.tsx
  - id: openwiki-source-ce194fb513f902915fafa99b
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/actions.ts
  - id: openwiki-source-fac1d0830b5bfbb903fdd40f
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/dashboard/page.tsx
  - id: openwiki-source-7ded6d9e4b97a5fd4dd6e34e
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/layout.tsx
  - id: openwiki-source-20d1ca31256bf756f33f5462
    resource: repo://app/(dashboard)/tenant-scope.ts
  - id: openwiki-source-f8cfb11c14504e1f5bffb66c
    resource: repo://app/(dashboard)/trainer/page.tsx
  - id: openwiki-source-4c1d2e5b8f7a39d0b61e8822
    resource: repo://app/(dashboard)/tenant-access.ts
  - id: openwiki-source-9e3b7f0c1d6a4b2e8f5c7a13
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/%28sections%29/analytics/page.tsx
  - id: openwiki-source-3a8c5d9e2f1b7c4a6d0e8f45
    resource: repo://tests/unit/tenant-access.test.ts
  - id: openwiki-source-7b4e1d6c9a3f2b8e5d0c4a67
    resource: repo://tests/unit/rqm-action.test.ts
 <|place_holder_mm_span_0442|>
  - id: openwiki-source-6e6cc525e98e274ad6c10b29
    resource: repo://app/(dashboard)/users/new/actions.ts
  - id: openwiki-source-c5a9e2f4b8d1c6a3e7f0d249
    resource: repo://shared/types.ts
  - id: openwiki-source-1d7f3b9a5c2e8a4b6d0f9c31
    resource: repo://app/(dashboard)/layout.tsx
  - id: openwiki-source-a2371d6362e5db4bc834ad03
    resource: repo://CLAUDE.md
  - id: openwiki-source-624c50c8276ea1f31b187ca3
    resource: repo://docs/adr/ADR-005-demo-account-tenant-scoping.md
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-3da0446fc6c5da744a43e0a3
    resource: repo://modules/auth/data/role.ts
  - id: openwiki-source-6af3f09918cb46eabe775144
    resource: repo://modules/batches/domain/metrics.ts
  - id: openwiki-source-6d398bd6713150c971d852b0
    resource: repo://modules/tenancy/data/tenancy.ts
  - id: openwiki-source-4a6c5a1d0a57f700524b0a69
    resource: repo://modules/tenancy/domain/access.ts
  - id: openwiki-source-5be4fd1a47d9a6f2741928aa
    resource: repo://modules/tenancy/domain/profile.ts
  - id: openwiki-source-b5e9a80328ba1dcd462db5c3
    resource: repo://modules/tenancy/domain/scope.ts
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-03656dd9cbbc89345a506c19
    resource: repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql
  - id: openwiki-source-e1c58fb209c8aac5e0abb15d
    resource: repo://tests/unit/display-role.test.ts
  - id: openwiki-source-15e8a5a27099d775d1c019e1
    resource: repo://tests/unit/tenant-scope.test.ts
verified:
  - by: openwiki/0.9.0
    at: 2026-12-05T03:58:21.008Z
generated: { by: "openwiki/0.9.0", at: "2026-12-05T03:58:21.008Z" }
---

# Tenant Scoping and Role Authority

Two questions are answered on every request under `/t/<code>/…`, and they are answered **in this
order**: *which school is this screen about, and may the caller see it?* and then *which role is
acting?* The order is the design. The scope resolves first and can stop the request — including by
refusing a trainer outright; the role resolves second and can only change what renders.

Neither answer is the security boundary. Postgres RLS sits under every step, switching on the same
`profiles.role` column and the same membership rows
([RLS model](../architecture/tenant-isolation-and-rls.md)). A mistake in this workflow therefore
**misleads rather than leaks** — a caller can be shown a write control the policy will deny, or another
role's copy, but not another school's rows. That is why the widening points at the end are worth
knowing: they are accurate-looking wrong answers.

Rules 1–5 are the subject here, and all five are **review**-enforced in
[`RULES.md`](repo://RULES.md#L18-L31) — nothing in a linter catches a regression in them. Rule 1 makes
UI hiding usability only; rule 2 defines the one JS tenant check that is permitted;
rules 4 and 5 are the two server-side denials this page is mostly about.

The route tree hosting these calls — the `(dashboard)` authentication gate, the segment layout, the
legacy `?batch=` redirect stubs — belongs to
[Routing, Layout Gates and the Request Path](../architecture/nextjs-routing-and-request-path.md). This
page follows the data and the decisions through it. The policies themselves are on
[Supabase Data Model and RLS](../architecture/data-model-and-rls.md).

The path, once per request, in one line each: `requireAuthenticatedUser` → cached `getSignedInProfile` →
four-way scope → layout explains any non-`ok` arm → `requireScope` refuses a trainer → screen narrows
with `toOfficeRole` → `tenant_id = scope.tenantId` selection → RLS decides → the action re-derives role
and school on write → the policy refuses the wrong role a second time.

## Two traps

**Trap 1 — a JS tenant filter read as authorization (rule 2).** `scopeForCode` looks like an access
check and `tenant_id = <code from the URL>` looks like it secures a query. It does not: with RLS dropped
the same filter still returns the requested school's rows for a stranger. A JS tenant check used *as*
access control is a bug even when it returns the right answer, because it signals the query was written
expecting no RLS.

**Trap 2 — previewing your way out of a server denial.** `?role=admin` changes no decision: the trainer
redirect still fires, viewer writes are still refused by the action, and the policy still matches zero
rows. The subtle version is a build that gates a redirect on the preview — correct for every office role,
broken for exactly the one role a URL can claim.

## Related reading

- [Routing, Layout Gates and the Request Path](../architecture/nextjs-routing-and-request-path.md) —
  where each guard sits and which gate is authentication rather than authorization.
- [Supabase Data Model and RLS](../architecture/data-model-and-rls.md) — the policies, helper functions
  and why `batches` admits only `admin`/`coordinator` on UPDATE.
- [Auth and Provisioning](../modules/auth-and-provisioning.md) — `profiles.role`'s write path, the
  invitation grant, and why the webhook branch bypasses RLS.
- [Tenancy](../modules/tenancy.md) — the profile contract, `TenantAccess`, and the mapper that keeps the
  role vocabulary single.
- [User Provisioning and Membership](../workflows/user-provisioning-and-membership.md) — role assignment
  and the `owner` gap.

## Two authorities, one of them spoofable

| Source | Decides | Set by |
|---|---|---|
| `profiles.role` via `resolveTrustedRole` | every redirect, every action gate, every write | the database, through the admin assignment path |
| `?role=` search param via `resolveRouteRole` | which variant of an already-authorized screen renders | whoever typed the URL |

Clerk is identity only and appears on neither side: the dashboard once read Clerk `publicMetadata.role`
while the sidebar read the database, showing one admin as ADMIN and VIEWER on the same screen (audit
I5). RLS reads `app_private.current_role()`, which selects `profiles.role` from the row
`app_private.current_profile_id()` resolves out of the JWT
([migration](repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L365-L378)) — so
any decision made on another source can disagree with the database that enforces it.

`role.ts` separates the two functions by contract. `resolveTrustedRole(dbRole)` reads `profiles.role`
and nothing else: a missing profile row yields `null`, no role at all, rather than a fallback.
`resolveRouteRole(params, dbRole)` tries the override first and falls through to it, and **is the only
function that reads `?role=`** — which is exactly why a redirect must never be gated on it. Two further
gates sit outside the redirect mechanism for the same reason: `users/new`'s action prefers the trusted
resolver and the school-registry screen uses neither resolver, because platform admin is a different
axis ([overview](../architecture/overview.md), [rule 30](repo://RULES.md#L128-L149)). The account-level
gates are where the trusted role becomes a *hard* refusal rather than a narrowing: `users/new/actions.ts`
returns `denied` for any caller whose trusted role is not `admin`, because the Clerk-invitation branch it
reaches has no RLS beneath it.

The trusted role also decides which nav rows exist at all. `(dashboard)/layout.tsx` derives `isAdmin`
from it — never from `resolveRouteRole`, or any caller could conjure the admin-only "Add user" row by
typing `?role=admin` — and passes `dbRole` down to the sidebar. Both remain usability: the route
re-checks and RLS sits under both.

## Three narrowings, one of them dead

`toOfficeRole` is the least-privilege narrowing: anything that is not `admin`/`coordinator`/`viewer` —
`trainer`, `null`, an unrecognised string — becomes read-only `viewer`.
[`tests/unit/display-role.test.ts`](repo://tests/unit/display-role.test.ts) pins it as a rule rather than
a cosmetic default.

`resolveDisplayRole(queryRole, trustedRole)` is the same override in front of the same narrowing. It is
**pure, synchronous, and has no live caller in `app/`** — it survives only as the tested composition of
the two halves. Every screen that needs a variant calls `toOfficeRole(await resolveTrustedRole(...))`
itself, or — uniquely, in `billing` — `toOfficeRole(await resolveRouteRole(params, dbRole))`. So "the
page already imports a resolver" is not evidence that a redirect is defended; adding `?role=` support
anywhere means adopting `resolveRouteRole` deliberately, and only one screen has done so.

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
    D -- "ok" --> E["page: requireScope"]
    E --> F{"profiles.role is trainer"}
    F -- "yes" --> F1["redirect /trainer before any fetch"]
    F -- "no" --> G["page holds scope and profile"]
    G --> H{"writes offered"}
    H -- "trusted admin or coordinator" --> H1["write control rendered"]
    H -- "viewer, trainer override or unresolved" --> H2["toOfficeRole narrows to read-only viewer"]
    G --> I["data query filtered by scope.tenantId"]
    H1 --> J["Postgres RLS"]
    H2 --> J
    I --> J
    J -- "no permitted row" --> J1["conflict-or-denied on writes; empty reads"]
    J -- "permitted" --> K["rows mapped to render"]
```

*Every non-`ok` arm stops before a fetch, and RLS answers last. The role question can only ever remove
a control or swap a variant; it never widens what the caller may reach.*

## Step 1–2: one profile read, shared by layout and page

[`app/(dashboard)/tenant-scope.ts`](repo://app/(dashboard)/tenant-scope.ts) sits in `app/` for a
boundary reason, not an oversight: it joins `modules/auth`'s private `data/` (Clerk identity) to
`modules/tenancy`'s private `data/` (the profile read), and only `app/` may reach across that line —
the `import/no-restricted-paths` zones forbid `modules/*` from importing another module's `data/`
while `app/**` stays unrestricted ([rule 8](repo://RULES.md#L37-L43),
[zones](repo://eslint.config.mjs#L38-L44)). The rule it applies lives one module away, in
`modules/tenancy/domain/scope.ts`. The sibling `tenant-access.ts` states the same reasoning for the
membership-only question.

`cache()` on `getSignedInProfile` (and on `getProfileSnapshot` under it, keyed by Clerk id) is what
makes the two-call shape affordable: the layout and the page ask the same question with the same code,
and React dedupes that to one read. `cache()` is per-request, so it is a dedupe, never a stale cache.

`getSignedInProfile`'s non-`ok` outcomes are deliberately asymmetric: a failed identity read or any
non-`ok` snapshot other than `not-found` collapses to `'unknown'` ("we could not check"), while
`not-found` (authenticated, no `profiles` row yet — the provisioning webhook racing a first request)
collapses to `'none'`. `resolveRouteScope` tests `'unknown'` **before** `'none'`, so a check failure
never renders as "you were never assigned a school". `deriveTenantAccess` repeats the rule one module
down and [`tests/unit/tenant-access.test.ts`](repo://tests/unit/tenant-access.test.ts) pins both halves
by name.

Three statuses get conflated here and they are not interchangeable:

| Status | Means | Decided at | Rendered as |
|---|---|---|---|
| `no-tenant-access` | the caller belongs to no school, so every RLS read will be empty | `deriveTenantAccess` on a `not-found` snapshot, then the `withTenantAccess` fold | `NoTenantAccessState` |
| `sync-failed` | the profile or the data could not be read | the data layer's `error` branch, or a thrown client/network error | the failure state, which wins |
| `unconfigured` | no Supabase env in this environment | `getProfileSnapshot`'s first line, and `isSupabaseConfigured()` elsewhere | likewise the failure state |

`withTenantAccess` folds the first into any contract's snapshot, and **only over an `ok` snapshot** —
which is why a real `sync-failed` or `unconfigured` is never masked by the tidier "you belong to no
school" story. The fold never invents a status either: `withTenantAccess` is total over any
`{ status: string }`, and `tests/unit/tenant-access.test.ts` asserts the pass-through by object identity.
Routes call it around the fetch, not around the profile read, so the two sources stay distinguishable at
the point where a message is chosen.

## Step 3: the scope outcome is selection, not authorization

`resolveRouteScope` returns four arms, only one of which carries a `TenantScope`:
`ok` / `not-a-member` (with a `fallback` scope used solely for the link) / `no-tenant-access` /
`unknown`. `scopeForCode` lowercases both sides and returns `null` on no match, and a foreign code never
widens to "all schools", so the URL always ends up naming one school — the locked domain fact in
`RULES.md`. [`tests/unit/tenant-scope.test.ts`](repo://tests/unit/tenant-scope.test.ts) pins the rule in
both directions.

A `TenantScope` is only ever built from `profile.tenants`, itself an RLS-scoped read, so a downstream
`tenant_id = scope.tenantId` filter *selects* among schools RLS already allows and never grants; rule
2's permitted half states exactly that split. The distinction that trips people: because RLS runs under
the filter, a scoped read for a non-member returns an empty set anyway — so a JS tenant check that
answers correctly is *still* not the boundary. Dropping the filter only widens what a screen shows
(every school's rows under one school's heading, audit I1); dropping RLS leaks.

**The layout owns the four arms** and renders the three non-`ok` ones
([`layout.tsx`](repo://app/(dashboard)/t/%5BtenantCode%5D/layout.tsx)). Each scoped page begins
`const resolved = await requireScope(params); if (!resolved) return null;` — all eight carry it.
`requireScope` returns `null` rather than calling `notFound()` because layouts and pages render in
parallel and a thrown 404 could beat the layout's explanation of *which* state applies; security does
not rest on the choice, since with no scope there is no tenant id to query with.
`redirectToDefaultScope` in the same file is what legacy unscoped paths use instead of a section
layout, and it returns `no-tenant-access`/`unknown` rather than redirecting when there is nowhere to go.

## Step 3b: the trainer refusal, and why it precedes every fetch

`ok` narrows to `{ scope, profile }`, which makes `requireScope` the first place holding both a
validated school and the trusted role — so it refuses a trainer immediately after narrowing, with
`redirect('/trainer')`. Two placements matter:

- **In the page path, not the layout.** A layout does not re-run on client-side navigation; a page does,
  so a trainer entering the office tree is sent out on the request that carries them in.
- **After the `ok` narrowing.** Only a scope-carrying request reaches the redirect; a trainer on a
  foreign code gets the layout's "School not available" instead of a bounce that hides the typo.

Because the refusal sits in `requireScope`, no office page starts its fetch for a trainer and rule 5's
server-side omission holds structurally rather than route by route. The second guard inside `billing`
and `report` is not redundant *with* the redirect but serves another purpose: each fetches its own
profile snapshot and derives the **membership** verdict from it, so the trainer check rides on a
snapshot it holds anyway
([billing](repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx#L44-L56),
[report](repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx#L47-L56)). The school
dashboard's own `profile.role === 'trainer'` line beside `toOfficeRole(profile.role)` is pure
redundancy.

## Step 4: viewer denial at the boundary, not in the CSS

Rule 4 does not say viewer must not *see* a control. It says viewer is read-only and must be
**server-denied** on writes. Both halves still happen, and the order is the point: the render narrows
so a viewer is not offered a form that will fail, and the Server Action refuses the write anyway, and
the policy refuses it a third time.

The narrowest surface in the app is the RQM code editor, which `batch-cards` and `table-view` attach
only when the trusted role is `admin`/`coordinator` ([`batch-cards`](repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/batch-cards/page.tsx#L34-L40),
[`table-view`](repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/table-view/page.tsx#L34-L40)).
Every other role receives `rqmEdit: undefined` and `BatchModal` omits the field entirely — the editor
does not exist in the DOM, so there is nothing to disable. `documents` and the school dashboard
likewise derive an `OfficeRole` with `toOfficeRole` and thread it into the view.

Screens take the trusted role straight off the profile `requireScope` returned — no second read — and
`documents` then hands it to `DocumentsView` alongside the current user's name, so the island can label
the read-only surface. Hiding is how a viewer learns the rule; rule 4's *denial* is Step 5.

The interesting case is **`?role=trainer`**. The redirect has already happened, so a previewed trainer
role is not one the screen can honour; the narrowing turns it into `viewer` and the screen renders its
viewer variant. A preview can therefore move a screen toward `viewer` and never past what the trusted
role already allowed, and it never survives into a decision.

## Step 4b: six states stand in for the missing trainer variant

Rule 24's six states are what map the remaining authority answer onto the DOM, and the asymmetry
between them is where a regression shows first ([rule 24](repo://RULES.md#L91-L97)):

| State | Source | Scoped screens |
|---|---|---|
| loading | `t/loading.tsx`, above the segment layout | every scoped route |
| empty | `ok` snapshot, zero rows | dashboard, batch-cards, table-view, billing |
| no-results | filter yields nothing while rows exist | the client islands |
| error / sync-failed | `sync-failed` snapshot, checked **with** zero rows | dashboard `guardState`, batch-cards, table-view, billing, activity-log, analytics |
| permission-denied | `?state=denied`, plus the hard trainer redirect | dashboard, billing (no screen of its own for `report`) |
| stale-data | `?state=stale` beside the "Data as of" stamp | billing only |

The screens do not agree on the shape, and the two that differ are worth knowing. `analytics` inlines
the precedence instead of using `guardState`: it renders the sync-failed callout unconditionally, and
suppresses the charts only when the failure *and* zero rows coincide, because charting an empty series
for a caller with no school would draw four "cannot be scored" panels as if they described their
school.

Two properties are load-bearing. **`permission-denied` is mostly a preview here**: because the trainer
is redirected, the only denials a rendered office screen can meet are a write RLS refuses and a school
whose figures the caller's role excludes. And **`error` is checked before `empty`**, per rule 19 — a
failed fetch yields zero rows, and guards ordered the other way would file it under "No batches yet" and
swallow the retry banner. The dashboard's `guardState` spells the precedence out
([`dashboard/page.tsx`](repo://app/(dashboard)/t/%5BtenantCode%5D/dashboard/page.tsx#L136-L161)) and
billing repeats it ahead of both empty arms
([`billing/page.tsx`](repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx#L98-L107)).
Giving one screen a real trainer variant instead of branching inside it would pull the role question
back into the render and break the `?role=trainer` → `viewer` fallback.

## Step 5: the check a rendered control does not replace

A rendered control is never the authority. `POST`-side
[`t/[tenantCode]/actions.ts`](repo://app/(dashboard)/t/%5BtenantCode%5D/actions.ts) re-resolves the
school from a `tenantCode` **form field** against the caller's own memberships — no tenant id is ever
read from the form — then calls `resolveTrustedRole(profile.role)` and refuses anything but
`admin`/`coordinator`. It also separates "could not check" from "refused": an `unknown` scope returns
`SAVE_FAILED`, any other non-`ok` returns `DENIED`. The denial copy names one of the two causes the data
layer refuses to separate, so the form is never told which: "it may have just been changed by someone
else, or you may not have permission."

The write then lands on the single `batches` UPDATE policy, which restates the reasoning in SQL:
`can_manage_tenant(tenant_id)` on both `using` and `with check`, where the helper is
`current_role() in ('admin', 'coordinator') and can_access_tenant(tenant_id)`
([migration](repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L397-L406)).
For a viewer the update matches zero rows, which the data layer reports as `conflict-or-denied` —
indistinguishable, on purpose, from a concurrent edit.
[`tests/unit/rqm-action.test.ts`](repo://tests/unit/rqm-action.test.ts) pins the action's policy from
both sides: a non-member scope is `denied`, an `unknown` scope is a retryable `error` (`SAVE_FAILED`),
and a viewer is `denied` with `setBatchRqmCode` never called. Both resolvers are mocked there, so the
test proves the action's policy, not that a page supplied a real scope.

The role vocabulary is deliberately single. `Profile.role` is the shared `UserRole`, and the DB enum is
mapped into it once, totally, in `DB_TO_UI_ROLE`, so a new variant fails compilation until someone picks
its UI treatment ([`profile.ts`](repo://modules/tenancy/domain/profile.ts), [rule 18](repo://RULES.md#L66-L68)).
A second local enum is how the two authorities drift apart again — and `owner` is the live proof: it
exists in `UserRole` but has no `profile_role` value, so `ASSIGNABLE_ROLES` excludes it or the write
would be rejected by Postgres ([`user-access.test.ts`](repo://tests/unit/user-access.test.ts#L28-L40)).

## Step 6: the fetch, the membership fold, and the trainer DTO

The fetch is a module `data/` call with `scope.tenantId` passed in. RLS reports "member of nothing" as a
successful empty read — indistinguishable from "this school has no batches" — so routes fold the verdict
with `withTenantAccess(snapshot, tenantAccess)`, which rewrites **only** an `ok` snapshot. A
`sync-failed` passes through untouched and `unknown` changes nothing
([`access.ts`](repo://modules/tenancy/domain/access.ts)).

Discarding the trainer's *page* is not the same as trimming the *payload*, and rule 5 is about the
payload. Two things enforce it, both server-side:

- **The type.** `TrainerDashboardMetrics` is `Omit<DashboardMetrics, keyof BillingMetrics>`, so the
  four billing figures are absent from the contract, not merely unrendered
  ([`shared/types.ts`](repo://shared/types.ts#L340-L347)).
- **The runtime shape.** `deriveTrainerMetrics` destructures `nextBilling`, `openBillingObligations`,
  `billingDeadlinesMissing` and `overdueBilling` out of the shared summary so they cannot reach a
  trainer screen even if a component later serialises the whole object; `tests/unit/dashboard-domain.test.ts`
  asserts `not.toHaveProperty` for each and that the serialised JSON carries no billing date.

`/trainer` then calls unscoped `getBatchesSnapshot()` and lets `can_read_batch` limit it to assigned
batches — no tenant filter and no role check of its own
([`trainer/page.tsx`](repo://app/(dashboard)/trainer/page.tsx)). NTP lag, BSRS and the financial
fields ride along in `Batch`, which is why the trainer must never reach an office screen at all: the
redirect, not the DTO, is what keeps them off a trainer's screen.

## Where authority can be silently widened

- **A redirect gated on `resolveRouteRole`.** The URL then picks the role and the trainer refusal
  collapses; `resolveTrustedRole`'s doc comment names the failure.
- **A screen reading `resolveDisplayRole` and assuming something is defended.** It is pure and
  callerless today, so adopting it protects no redirect.
- **A role check reading anything but `profiles.role`.** Clerk metadata is the historic offender; a
  second role vocabulary is the same bug in new clothes.
- **A tenant code taken from the form instead of re-resolved.** Nothing on the write path enforces it;
  RLS refuses the wrong tenant, so the symptom is a silent zero-row update.
- **A write gate that hides the control without denying it.** `rqmEdit` is a prop, so a caller can pass
  it to every role; only the action's `resolveTrustedRole` check makes that safe, and only the policy
  makes it correct.
- **`unknown` collapsed into `none`.** Both `resolveRouteScope`'s ordering and `deriveTenantAccess`'s
  switch carry it; a "simplification" tells a provisioned coordinator they were never assigned.
- **A `no-tenant-access` fold over a failure.** `withTenantAccess` rewrites only `ok`; a broader fold
  would bury a real `sync-failed` behind a plausible story (rule 19).
- **`empty` checked before `error`.** A broken fetch reads as a tidy empty screen and the retry banner
  disappears (rule 19).
- **A dead `cache()`.** Two profile reads per request is a cost until the page consumes a snapshot the
  layout already read and the two diverge.
- **Platform-admin reach past the registry tables.** `is_platform_admin()` covers `tenants`,
  `qualifications`, `tenant_qualifications`, unassigned `profiles` and seating a tenant's first member;
  extending it to `batches`, `learners`, `documents`, `lamr_*` or `activity_log` — or letting it seat
  itself into a tenant — is a boundary change that needs its own ADR (rule 30).

## Two traps

**Trap 1 — a JS tenant filter read as authorization (rule 2).** `scopeForCode` looks like an access
check and `tenant_id = <code from the URL>` looks like it secures a query. It does not: with RLS dropped
the same filter still returns the requested school's rows for a stranger. A JS tenant check used *as*
access control is a bug even when it returns the right answer, because it signals the query was written
expecting no RLS.

**Trap 2 — previewing your way out of a server denial.** `?role=admin` changes no decision: the trainer
redirect still fires, viewer writes are still refused by the action, and the policy still matches zero
rows. The subtle version is a build that gates a redirect on the preview — correct for every office role,
broken for exactly the one role a URL can claim. Per-table policy detail, including why `batches` admits
only `admin`/`coordinator` on UPDATE, is on
[Supabase Data Model and RLS](../architecture/data-model-and-rls.md).

The path, once per request, in one line each: `requireAuthenticatedUser` → cached `getSignedInProfile` →
four-way scope → layout explains any non-`ok` arm → `requireScope` refuses a trainer → screen narrows
with `toOfficeRole` → `tenant_id = scope.tenantId` selection → RLS decides → the action re-derives role
and school on write → the policy refuses the wrong role a second time.

## Two traps

**Trap 1 — a JS tenant filter read as authorization (rule 2).** `scopeForCode` looks like an access
check and `tenant_id = <code from the URL>` looks like it secures a query. It does not: with RLS dropped
the same filter still returns the requested school's rows for a stranger. A JS tenant check used *as*
access control is a bug even when it returns the right answer, because it signals the query was written
expecting no RLS.

**Trap 2 — previewing your way out of a server denial.** `?role=admin` changes no decision: the trainer
redirect still fires, viewer writes are still refused by the action, and the policy still matches zero
rows. The subtle version is a build that gates a redirect on the preview — correct for every office role,
broken for exactly the one role a URL can claim.

## Related reading

- [Routing, Layout Gates and the Request Path](../architecture/nextjs-routing-and-request-path.md) —
  where each guard sits and which gate is authentication rather than authorization.
- [Supabase Data Model and RLS](../architecture/data-model-and-rls.md) — the policies, helper functions
  and why `batches` admits only `admin`/`coordinator` on UPDATE.
- [Auth and Provisioning](../modules/auth-and-provisioning.md) — `profiles.role`'s write path, the
  invitation grant, and why the webhook branch bypasses RLS.
- [Tenancy](../modules/tenancy.md) — the profile contract, `TenantAccess`, and the mapper that keeps the
  role vocabulary single.
- [User Provisioning and Membership](../workflows/user-provisioning-and-membership.md) — role assignment
  and the `owner` gap.

The role vocabulary is deliberately single.`Profile.role` is the shared `UserRole`, and the DB enum is
mapped into it once, totally, in `DB_TO_UI_ROLE`, so a new variant fails compilation until someone picks
its UI treatment ([`profile.ts`](repo://modules/tenancy/domain/profile.ts), [rule 18](repo://RULES.md#L62-L64)).
A second local enum is how the two authorities drift apart again.

## Step 6: the fetch, the membership fold, and the DTO boundary

The fetch is a module `data/` call with `scope.tenantId` passed in, and it is wrapped in the
`withTenantAccess` fold described above before any screen sees it. The rest of this section is the
payload half.

Discarding the trainer's *page* is not the same as trimming the *payload*, and rule 5 is about the
payload. `deriveTrainerMetrics` destructures the four billing keys out of the shared summary so they are
absent from the object rather than merely unrendered; `/trainer` calls unscoped `getBatchesSnapshot()`
and lets `can_read_batch` limit it to assigned batches — no tenant filter and no role check of its own.
That is rule 5's omission half done in a domain function, not in CSS.

## Step 6b: the closed list, and what the DTO still carries

NTP lag, BSRS and the financial fields ride along on `Batch`, which is why the trainer must never reach
an office screen at all: the redirect, not the DTO, is what keeps them off a trainer's screen. Rule 5's
reachability is therefore closed by two different mechanisms — a *type* that removes the four billing
figures (`TrainerDashboardMetrics` is `Omit<DashboardMetrics, keyof BillingMetrics>`), and a *route* that
removes the whole office payload. Removing either one reopens the leak:

- give a trainer a real office screen and the `Batch` fields come with it, whatever the metrics type says;
- keep `deriveTrainerMetrics` returning `DashboardMetrics` and any component that receives the whole
  object can serialise a billing date into a trainer's client code.

## Where authority can be silently widened

- **A redirect gated on `resolveRouteRole`.** The URL then picks the role and the trainer refusal
  collapses; `resolveTrustedRole`'s doc comment names the failure.
- **A screen reading `resolveDisplayRole` and assuming something is defended.** It is pure and
  callerless today, so adopting it protects no redirect.
- **A role check reading anything but `profiles.role`.** Clerk metadata is the historic offender; a
  second role vocabulary is the same bug in new clothes.
- **A tenant code taken from the form instead of re-resolved.** Nothing on the write path enforces it;
  RLS refuses the wrong tenant, so the symptom is a silent zero-row update.
- **`unknown` collapsed into `none`.** Both `resolveRouteScope`'s ordering and `deriveTenantAccess`'s
  switch carry it; a "simplification" tells a provisioned coordinator they were never assigned.
- **`empty` checked before `error`.** A broken fetch reads as a tidy empty screen and the retry banner
  disappears (rule 19).
- **A dead `cache()`.** Two profile reads per request is a cost until the page consumes a snapshot the
  layout already read and the two diverge.

## Two traps

**Trap 1 — a JS tenant filter read as authorization (rule 2).** `scopeForCode` looks like an access
check and `tenant_id = <code from the URL>` looks like it secures a query. It does not: with RLS dropped
the same filter still returns the requested school's rows for a stranger. A JS tenant check used *as*
access control is a bug even when it returns the right answer, because it signals the query was written
expecting no RLS.

**Trap 2 — previewing your way out of a server denial.** `?role=admin` changes no decision: the trainer
redirect still fires, viewer writes are still refused by the action, and the policy still matches zero
rows. The subtle version is a build that gates a redirect on the preview — correct for every office role,
broken for exactly the one role a URL can claim. Per-table policy detail, including why `batches` admits
only `admin`/`coordinator` on UPDATE, is on
[Supabase Data Model and RLS](../architecture/data-model-and-rls.md).

The path, once per request, in one line each: `requireAuthenticatedUser` → cached `getSignedInProfile` →
four-way scope → layout explains any non-`ok` arm → `requireScope` refuses a trainer → screen narrows
with `toOfficeRole` → `tenant_id = scope.tenantId` selection → RLS decides → the action re-derives role
and school on write → the policy refuses the wrong role a second time.

## Two traps

**Trap 1 — a JS tenant filter read as authorization (rule 2).** `scopeForCode` looks like an access
check and `tenant_id = <code from the URL>` looks like it secures a query. It does not: with RLS dropped
the same filter still returns the requested school's rows for a stranger. A JS tenant check used *as*
access control is a bug even when it returns the right answer, because it signals the query was written
expecting no RLS.

**Trap 2 — previewing your way out of a server denial.** `?role=admin` changes no decision: the trainer
redirect still fires, viewer writes are still refused by the action, and the policy still matches zero
rows. The subtle version is a build that gates a redirect on the preview — correct for every office role,
broken for exactly the one role a URL can claim.

## Related reading

- [Routing, Layout Gates and the Request Path](../architecture/nextjs-routing-and-request-path.md) —
  where each guard sits and which gate is authentication rather than authorization.
- [Supabase Data Model and RLS](../architecture/data-model-and-rls.md) — the policies, helper functions
  and why `batches` admits only `admin`/`coordinator` on UPDATE.
- [Auth and Provisioning](../modules/auth-and-provisioning.md) — `profiles.role`'s write path, the
  invitation grant, and why the webhook branch bypasses RLS.
- [Tenancy](../modules/tenancy.md) — the profile contract, `TenantAccess`, and the mapper that keeps the
  role vocabulary single.
- [User Provisioning and Membership](../workflows/user-provisioning-and-membership.md) — role assignment
  and the `owner` gap.

**Trap 1 — a JS tenant filter read as authorization (rule 2).** `scopeForCode` looks like an access
check and `tenant_id = <code from the URL>` looks like it secures a query. It does not: with RLS dropped
the same filter still hands a stranger the requested school's rows. A JS tenant check used *as* access
control is a bug even when it returns the right answer, because it signals the query was written
expecting no RLS.

**Trap 2 — previewing your way out of a server denial.** `?role=admin` changes no decision: the trainer
redirect still fires, viewer writes are still refused by the action, and the policy still matches zero
rows. The subtle version is a build that gates a redirect on the preview — correct for every office role,
broken for exactly the one role a URL can claim. Per-table policy detail, including why `batches` admits
only `admin`/`coordinator` on UPDATE, is on
[Supabase Data Model and RLS](../architecture/data-model-and-rls.md).

The path, once per request, in one line each: `requireAuthenticatedUser` → cached `getSignedInProfile` →
four-way scope → layout explains any non-`ok` arm → `requireScope` refuses a trainer → screen narrows
with `toOfficeRole` → `tenant_id = scope.tenantId` selection → RLS decides → the action re-derives role
and school on write → the policy refuses the wrong role a second time.

## Two traps

**Trap 1 — a JS tenant filter read as authorization (rule 2).** `scopeForCode` looks like an access
check and `tenant_id = <code from the URL>` looks like it secures a query. It does not: with RLS dropped
the same filter still returns the requested school's rows for a stranger. A JS tenant check used *as*
access control is a bug even when it returns the right answer, because it signals the query was written
expecting no RLS.

**Trap 2 — previewing your way out of a server denial.** `?role=admin` changes no decision: the trainer
redirect still fires, viewer writes are still refused by the action, and the policy still matches zero
rows. The subtle version is a build that gates a redirect on the preview — correct for every office role,
broken for exactly the one role a URL can claim.

## Related reading

- [Routing, Layout Gates and the Request Path](../architecture/nextjs-routing-and-request-path.md) —
  where each guard sits and which gate is authentication rather than authorization.
- [Supabase Data Model and RLS](../architecture/data-model-and-rls.md) — the policies, helper functions
  and why `batches` admits only `admin`/`coordinator` on UPDATE.
- [Auth and Provisioning](../modules/auth-and-provisioning.md) — `profiles.role`'s write path, the
  invitation grant, and why the webhook branch bypasses RLS.
- [Tenancy](../modules/tenancy.md) — the profile contract, `TenantAccess`, and the mapper that keeps the
  role vocabulary single.
- [User Provisioning and Membership](../workflows/user-provisioning-and-membership.md) — role assignment
  and the `owner` gap.
