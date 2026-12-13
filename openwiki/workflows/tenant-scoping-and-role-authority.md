---
type: workflow
title: Tenant Scoping and Role Authority
description: The end-to-end path from a Clerk session to an authorized write under /t/[tenantCode] — identity, one cached profile read, scope resolution, role resolution from profiles.role, the Server Action's re-derivation of both with DENIED versus SAVE_FAILED, the trainer-omission and viewer-denial regressions this page exists to prevent, and why RLS still decides after all five app checks.
tags: [workflow, tenancy, authorization, role-resolution, trusted-role, display-role, trainer-boundary, rls, failure-modes]
sources:
  - id: openwiki-source-d5b285e555b6625fe0efdaa2
    resource: repo://app/(dashboard)/dashboard/page.tsx
  - id: openwiki-source-a8f82cfd8b3b550b92770944
    resource: repo://app/(dashboard)/legacy-redirect.tsx
  - id: openwiki-source-c6dae8084d42ad61957f6c24
    resource: repo://app/(dashboard)/overview/page.tsx
  - id: openwiki-source-a91e40a49a660ad476d08b65
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/activity-log/page.tsx
  - id: openwiki-source-f58ae64a916f7cb6fffb67c4
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/analytics/page.tsx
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
  - id: openwiki-source-34483bdeb5950b355468581b
    resource: repo://app/(dashboard)/tenant-access.ts
  - id: openwiki-source-20d1ca31256bf756f33f5462
    resource: repo://app/(dashboard)/tenant-scope.ts
  - id: openwiki-source-f8cfb11c14504e1f5bffb66c
    resource: repo://app/(dashboard)/trainer/page.tsx
  - id: openwiki-source-6e6cc525e98e274ad6c10b29
    resource: repo://app/(dashboard)/users/new/actions.ts
  - id: openwiki-source-a2371d6362e5db4bc834ad03
    resource: repo://CLAUDE.md
  - id: openwiki-source-624c50c8276ea1f31b187ca3
    resource: repo://docs/adr/ADR-005-demo-account-tenant-scoping.md
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-3da0446fc6c5da744a43e0a3
    resource: repo://modules/auth/data/role.ts
  - id: openwiki-source-fa1460427741e716baf8631a
    resource: repo://modules/batches/data/batches.ts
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
  - id: openwiki-source-4b1944144311805b722ef6ef
    resource: repo://tests/unit/dashboard-domain.test.ts
  - id: openwiki-source-e1c58fb209c8aac5e0abb15d
    resource: repo://tests/unit/display-role.test.ts
  - id: openwiki-source-e251531b107f39bce86744e7
    resource: repo://tests/unit/rqm-action.test.ts
  - id: openwiki-source-bd488927017b83e124fb024a
    resource: repo://tests/unit/status-render.test.ts
  - id: openwiki-source-15e8a5a27099d775d1c019e1
    resource: repo://tests/unit/tenant-scope.test.ts
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T09:51:35.844Z
generated: { by: "openwiki/0.9.0", at: "2026-12-13T09:51:35.844Z" }
---

# Tenant Scoping and Role Authority

Two questions are answered on every request under `/t/<code>/…`, and they are answered **in this
order**: *which school is this screen about, and may the caller see it?* and then *which role is
acting?* The order is the design. The scope resolves first and can stop the request — including by
refusing a trainer outright; the role resolves second and can only change what renders.

Neither answer is the security boundary. Postgres RLS sits under every step, switching on the same
`profiles.role` column and the same `profile_tenant_memberships` rows that the scope arms and the role
resolver read a JavaScript copy of
([RLS model](../architecture/tenant-isolation-and-rls.md)). A mistake in this workflow therefore
**misleads rather than leaks** ([rule 1](repo://RULES.md#L20-L21)): a caller can be shown a write
control the policy will deny, or another role's copy, but not another school's rows. Two of the
guarantees here are human-review invariants with no automated check — viewer denial
([rule 4](repo://RULES.md#L30-L31)) and server-side omission of trainer-facing billing fields
([rule 5](repo://RULES.md#L33-L35)) — so the widening points at the end are accurate-looking wrong
answers, not build breaks.

Five application checks stand between the URL and a written row, and the write path repeats them
rather than trusting the ones that already ran (the sequence is spelled out in
[Step 5](#step-5-the-check-a-rendered-control-does-not-replace), and the closing section
[why RLS still decides](#why-rls-still-decides-after-all-five) takes them back apart). None of the five
is the boundary. That distinction is the whole page: it decides what a bug here costs (a wrong screen, a
wrong message) and what it cannot cost (another school's data).

The route tree hosting these calls — the `(dashboard)` authentication gate, the segment layout, the
legacy `?batch=` redirect stubs — belongs to
[Routing, Layout Gates and the Request Path](../architecture/nextjs-routing-and-request-path.md). This
page follows the data and the decisions through it.

## Two authorities, one of them spoofable

| Source | Decides | Set by |
|---|---|---|
| `profiles.role` via `resolveTrustedRole` (over the profile `resolveRouteScope` already resolved) | every redirect, every action gate, every write | the database, through the admin assignment path |
| `?role=` search param via `resolveRouteRole` | which variant of an already-authorized screen renders | whoever typed the URL |

Clerk is identity only and appears on neither side: the dashboard once read Clerk `publicMetadata.role`
while the sidebar read the database, showing one admin as ADMIN and VIEWER on the same screen (audit
I5). RLS reads `app_private.current_role()`, which selects `profiles.role` from the row
`app_private.current_profile_id()` resolves out of the JWT
([migration](repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L365-L378)) — so
any decision made on another source can disagree with the database that enforces it.

`role.ts` separates the two functions by contract. `resolveTrustedRole(dbRole)` reads `profiles.role`
and nothing else: a missing profile row yields `null`, no role at all, rather than a fallback. It is
async for signature stability while its body is the synchronous `asResolvedRole`, and it is the function
redirects and authorization decisions must call. `resolveRouteRole(params, dbRole)` tries the override
first and falls through to it, and **is the only function that reads `?role=`** — which is exactly why a
redirect must never be gated on it. Two further gates sit outside the redirect mechanism for the same
reason: `users/new`'s action prefers `resolveTrustedRole` because its Clerk-invitation branch has no RLS
beneath it, and `/schools/new` and its action refuse a `?role=` preview the same way (ADR-006,
[rule 30](repo://RULES.md#L104-L112)).

## Three narrowings, one of them dead

`toOfficeRole` is the least-privilege narrowing: anything that is not `admin`/`coordinator`/`viewer` —
`trainer`, `null`, an unrecognised string — becomes read-only `viewer`.
`tests/unit/display-role.test.ts` pins it as a rule rather than a cosmetic default.

`resolveDisplayRole(queryRole, trustedRole)` is the same override in front of the same narrowing. It is
**pure, synchronous, and has no live caller in `app/`** — `grep` finds no importer at all, and it
survives only as the tested composition of the two halves. Every screen that needs a variant narrows
the trusted role itself with `toOfficeRole(await resolveTrustedRole(...))`; `billing` is the lone
exception and narrows `toOfficeRole(await resolveRouteRole(...))`, the only place a `?role=` reaches the
DOM. So "the page already imports a resolver" is not evidence that a redirect is defended; adding
`?role=` support anywhere means adopting `resolveRouteRole` deliberately.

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

*Every layer narrows; none authorizes. Every non-`ok` arm stops before a fetch, and RLS answers last.*

## Step 1 and 2: one profile read, shared by layout and page

[`app/(dashboard)/tenant-scope.ts`](repo://app/(dashboard)/tenant-scope.ts) sits in `app/` for a
boundary reason, not an oversight: it joins `modules/auth`'s private `data/` (Clerk identity) to
`modules/tenancy`'s private `data/` (the profile read), and only `app/` may reach across that line —
the `import/no-restricted-paths` zones forbid `modules/*` from importing another module's `data/`
while `app/**` stays unrestricted ([rule 8](repo://RULES.md#L37-L43),
[zones](repo://eslint.config.mjs#L32-L46)). The rule it applies lives one module away, in
`modules/tenancy/domain/scope.ts`.

`cache()` on `getSignedInProfile` (and on `getProfileSnapshot` under it, keyed by Clerk id) is what
makes the two-call shape affordable: the layout and the page ask the same question with the same code,
and React dedupes that to one read. `cache()` is per-request, so it is a dedupe, never a stale cache.

`getSignedInProfile`'s non-`ok` outcomes are deliberately asymmetric: a failed identity read or any
non-`ok` snapshot other than `not-found` collapses to `'unknown'` ("we could not check"), while
`not-found` (authenticated, no `profiles` row yet — the provisioning webhook racing a first request)
collapses to `'none'`. `resolveRouteScope` tests `'unknown'` **before** `'none'`, so a check failure
never renders as "you were never assigned a school". `deriveTenantAccess` repeats the rule one module
down and `tests/unit/tenant-access.test.ts` pins both halves by name. The provisioning side of that
race is [User Provisioning and Membership](user-provisioning-and-membership.md).

## Step 3: the scope outcome is selection, not authorization

`resolveRouteScope` returns four arms, only one of which carries a `TenantScope`:
`ok` / `not-a-member` (with a `fallback` scope used solely for the link) / `no-tenant-access` /
`unknown`. `scopeForCode` lowercases both sides and returns `null` on no match, and a foreign code never
widens to "all schools", so the URL always ends up naming one school — the locked domain fact in
`RULES.md`. [`tests/unit/tenant-scope.test.ts`](repo://tests/unit/tenant-scope.test.ts) pins the rule in
both directions.

A `TenantScope` is only ever built from `profile.tenants`, itself an RLS-scoped read, so a downstream
`tenant_id = scope.tenantId` filter *selects* among schools RLS already allows and never grants; rule
2's permitted half states exactly that split.

**The layout owns the four arms** and renders the three non-`ok` ones
([`layout.tsx`](repo://app/(dashboard)/t/%5BtenantCode%5D/layout.tsx)). Each scoped page begins
`const resolved = await requireScope(params); if (!resolved) return null;` — all eight carry it (the
eight `SCOPED_SECTIONS`: dashboard, batch-cards, table-view, documents, billing, analytics, report,
activity-log).
`requireScope` returns `null` rather than calling `notFound()` because layouts and pages render in
parallel and a thrown 404 could beat the layout's explanation of *which* state applies; security does
not rest on the choice, since with no scope there is no tenant id to query with.
`redirectToDefaultScope` in the same file is what legacy unscoped paths use instead of a section layout:
it forwards the path to the caller's default school with the search params appended, and returns without
redirecting only when there is no school, so [`legacy-redirect.tsx`](repo://app/(dashboard)/legacy-redirect.tsx)
can render `NoTenantAccessState` or the `unknown` retry state. `/dashboard` itself dispatches on
`profile.role` first — trainers to `/trainer`, admins to `/overview` — before falling through to that
legacy redirect for everyone else.

## Step 3b: the trainer refusal, and why it precedes every fetch

`ok` narrows to `{ scope, profile }`, which makes `requireScope` the first place holding both a
validated school and the trusted role — so it refuses a trainer immediately after narrowing, with
`redirect('/trainer')`. Two placements matter:

- **In the page path, not the layout.** A layout does not re-run on client-side navigation; a page does,
  so a trainer entering the office tree is sent out on the request that carries them in. The segment
  layout does not consult a role at all — `tenant-scope.ts`'s header and `requireScope`'s own comment
  say why.
- **After the `ok` narrowing.** Only a scope-carrying request reaches the redirect; a trainer on a
  foreign code gets the layout's "School not available" instead of a bounce that hides the typo.

Because the refusal sits in `requireScope`, no office page starts its fetch for a trainer and rule 5's
server-side omission holds structurally rather than route by route. The sibling guards inside `billing`
and `report` are dead code on the request path — `requireScope` has already redirected — but they are
not inert either: each of those pages fetches its own profile snapshot afterwards and derives the
**membership** verdict from it, so the role is read again for the snapshot they hold anyway
([billing](repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx#L49-L62),
[report](repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx#L42-L55)). The school
dashboard's own `profile.role === 'trainer'` line beside `toOfficeRole(profile.role)` is the only piece
that is pure redundancy.

`billing` and `report` are also the two pages that reach past `requireScope`'s returned profile to the
raw snapshot, so their guards are the pair that *looks* load-bearing. A later change that removed the
redirect from `requireScope` would leave the two pages working — and silently strand the other six,
which never re-check the role.

## Step 4: six states stand in for the missing trainer variant

Every scoped screen is a full office screen, so once the trainer has gone the remaining role is an
office role and the only open question is *how much of the screen to render*. `toOfficeRole` answers
least-privilege, and screens take the trusted role straight off the profile `requireScope` returned —
no second read. Only two of the eight pages render a role-derived variant at all: the school dashboard
runs `toOfficeRole(profile.role)` and `billing` runs `toOfficeRole(await resolveRouteRole(...))`, which
is also the only place a `?role=` can reach the DOM. `documents`, `analytics`, `activity-log` and
`report` narrow nothing and are the same screen for every office role; `batch-cards` and `table-view`
build the RQM editor only for a trusted `admin`/`coordinator` and hand every other role a read-only
card, and `documents` computes a `canVerify={role === 'admin' || role === 'coordinator'}` prop from the
trusted role it resolves itself (`activity-log` narrows nothing at all).

The interesting case is **`?role=trainer`**. The redirect has already happened, so a previewed trainer
role is not one the screen can honour; the narrowing turns it into `viewer` and the screen renders its
viewer variant. A preview can therefore move a screen toward `viewer` and never past what the trusted
role already allowed, and it never survives into a decision.

Rule 24's six states are what map the remaining authority answer onto the DOM, and the asymmetry
between them is where a regression shows first ([rule 24](repo://RULES.md#L91-L97)):

| State | Source | Scoped screens |
|---|---|---|
| loading | `t/loading.tsx` (above the segment layout) and the sections' own `loading.tsx` | any scoped route during navigation |
| empty | `ok` snapshot, zero rows | dashboard, batch-cards, table-view, billing |
| no-results | filter yields nothing while rows exist | the client islands |
| error / sync-failed | `sync-failed` snapshot, checked **with** zero rows | dashboard `guardState`, batch-cards, table-view, billing |
| permission-denied | `?state=denied`, plus the hard trainer redirect | dashboard, billing (no screen of its own for `report`) |
| stale-data | `?state=stale` beside the "Data as of" stamp | billing only |

Two properties are load-bearing. **`permission-denied` is mostly a preview here**: because the trainer
is redirected, the only denials a rendered office screen can meet are a write RLS refuses and a school
whose figures the caller's role excludes — and the two forbidding states are hand-written to different
audiences, the dashboard's to someone with no role on this school and billing's to a role without the
figures. And **`error` is checked before `empty`**, per rule 19 — a failed fetch yields zero rows, and
guards ordered the other way would file it under "No batches yet" and swallow the retry banner. The
dashboard's `guardState` spells the precedence out
([`dashboard/page.tsx`](repo://app/(dashboard)/t/%5BtenantCode%5D/dashboard/page.tsx#L136-L161)) and
billing repeats it ahead of both empty arms
([`billing/page.tsx`](repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx#L98-L107)).
Giving one screen a real trainer variant instead of branching inside it would pull the role question
back into the render and break the `?role=trainer` → `viewer` fallback.

## Step 5: the check a rendered control does not replace

A rendered control is never the authority. `POST`-side
[`t/[tenantCode]/actions.ts`](repo://app/(dashboard)/t/%5BtenantCode%5D/actions.ts) re-resolves the
school from a `tenantCode` **form field** against the caller's own memberships through the same
`resolveRouteScope` the page used — no tenant id is ever read from the form — then calls
`resolveTrustedRole(profile.role)` and refuses anything but `admin`/`coordinator`. Elements come out of
the `FormData` through a local `text()` helper, so an unexpected multi-part or non-string field degrades
to `''` rather than throwing. Re-resolving rather
than trusting the write control or a hidden field means a form posted to the wrong URL, or posted at all
with a tampered code, is scoped by the server's own membership read; a forged school simply fails to
resolve. It also separates "could not check" from "refused": an `unknown` scope returns `SAVE_FAILED`,
any other non-`ok` returns `DENIED`. Both are pinned in `tests/unit/rqm-action.test.ts`, where both
resolvers are mocked — so the test proves the action's own policy, not that the page supplied a real
scope.

In full, the write path re-derives all five checks in this order, in `setBatchRqmCodeAction`:

1. `tenantCode` read from the `FormData`, never a tenant id.
2. `resolveRouteScope(tenantCode)` — membership, re-resolved server-side. `unknown` → `SAVE_FAILED`
   (a failure to check is not a refusal); any other non-`ok` → `DENIED`.
3. `resolveTrustedRole(profile.role)` — anything but `admin`/`coordinator` → `DENIED`.
4. Input validation through `modules/batches/domain/rqm.ts`. Each failure is its own `invalid` state with
   the reason the typed code is wrong, or `SAVE_FAILED` when the batch snapshot itself cannot be read.
5. `setBatchRqmCode` writing with `.eq('tenant_id', scope.tenantId)` and an `expectedPrevious`
   compare-and-set, then finally `revalidatePath('/t/[tenantCode]', 'layout')` — the layout carries the
   KPI row and every list beneath it shows the code.

Every return is a discriminated form state; the action never throws, because a thrown error reaches the
browser as an opaque digest and would strand the caller with no idea whether anything was written.

The write then lands on the single `batches` UPDATE policy, which restates the reasoning in SQL:
`can_manage_tenant(tenant_id)` on both `using` and `with check`, where the helper is
`current_role() in ('admin', 'coordinator') and can_access_tenant(tenant_id)`
([migration](repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L397-L406)). For a
viewer the update matches zero rows, which the data layer reports as `conflict-or-denied` —
indistinguishable, on purpose, from a concurrent edit
([`batches.ts`](repo://modules/batches/data/batches.ts#L369-L375)). So `.select('id')` on the update
returning no row is one of the two ways to arrive here — the other is a real concurrent change — and
nothing distinguishes them for the caller. One deny is therefore stated three times — action, policy,
and error copy — and only the policy is enforcing.

The role vocabulary is deliberately single. `Profile.role` is the shared `UserRole`, and the DB enum is
mapped into it once, totally, in `DB_TO_UI_ROLE`, so a new variant fails compilation until someone picks
its UI treatment ([`profile.ts`](repo://modules/tenancy/domain/profile.ts), [rule 18](repo://RULES.md#L62-L64)).
A second local enum is how the two authorities drift apart again.

## Step 6: the fetch, the membership fold, and the DTO boundary

The fetch is a module `data/` call with `scope.tenantId` passed in. RLS reports "member of nothing" as a
successful empty read — indistinguishable from "this school has no batches" — so routes fold the verdict
with `withTenantAccess(snapshot, tenantAccess)`, which rewrites **only** an `ok` snapshot. A
`sync-failed` passes through untouched and `unknown` changes nothing
([`access.ts`](repo://modules/tenancy/domain/access.ts)). This is where the workflow meets the DTO
question rather than the tenancy one: a wrong fold turns "you belong to no school" into "no batches yet"
and offers an import the caller cannot perform.

The verdict arrives by two routes, and only one of them is cheap. A page holding `requireScope`'s
profile folds `tenantAccessOf(profile)` — a pure membership count, no extra read — and **all six of the
other scoped pages do exactly that** (dashboard, batch-cards, table-view, documents, analytics,
activity-log). `billing` and `report` instead call `deriveTenantAccess` on the raw `ProfileSnapshot` they
fetched for the trainer guard, which is what keeps their snapshot shaped like every other consumer's.
`app/(dashboard)/tenant-access.ts` is the third door — a `cache()`d `resolveTenantAccess()` — and it
currently has **no importer at all**; `billing`/`report` reach past it precisely because they already
hold a snapshot.

Discarding the trainer's *page* is not the same as trimming the *payload*. `deriveTrainerMetrics`
destructures the four billing keys out of the shared summary so they are absent from the object rather
than merely unrendered, and `tests/unit/dashboard-domain.test.ts` proves the absence at runtime, not just
in the type ([`metrics.ts`](repo://modules/batches/domain/metrics.ts#L66-L84),
[test](repo://tests/unit/dashboard-domain.test.ts#L123-L133)). `/trainer` calls unscoped
`getBatchesSnapshot()` and lets `can_read_batch` limit it to assigned batches — no tenant filter and no
role check of its own ([`trainer/page.tsx`](repo://app/(dashboard)/trainer/page.tsx#L1-L7)). That is
rule 5's omission half done in a domain function, not in CSS.

## The two regressions this workflow exists to prevent

**The trainer omission (rule 5).** Trainer-facing DTOs must not carry billing deadline, billing
preparation, NTP lag, BSRS or financial fields, and the omission must be server-side. The workflow
fails this three ways, ordered by how quiet the failure is: the redirect moved into the *layout*
(client-side navigation then walks a trainer into a fetched office screen), the redirect gated on
`resolveRouteRole` (a real trainer adding `?role=admin` arrives and stays), and the guard placed *before*
the `ok` narrowing (a trainer on any foreign code renders the not-a-member state instead of leaving).
A fourth is one nobody notices until a payload is inspected: leaving the four billing keys on the
summary and hiding them in `KpiSummary` with CSS. All four still *look* right; only the payload proves
it — which is why the omission is done in `deriveTrainerMetrics` as well as by the redirect.

**The viewer denial (rule 4).** Viewer must be read-only **and server-denied**, not hidden. The recurring
bug is exactly rule 1's pair: hiding a control and calling it authorization. A read-only card with no
action gate, or an action whose only gate is the control that rendered it, leaves a viewer one crafted
`POST` away from a write; the `batches` UPDATE policy is what actually refuses, and the UI simply cannot
reach it. The reverse failure is worse than it looks: a viewer shown an editor that always fails reads as
a broken app, not as a permission.

`documents` is the near-miss worth naming: it renders no editor, but it resolves the trusted role
anyway to pass `canVerify`, so a change that narrowed it from `resolveRouteRole` would let a viewer
preview her way into a verify control. `batch-cards` and `table-view` carry the same comment on their
`rqmEdit` — *usability only, the action re-checks the role and RLS refuses the write*.

Neither regression can be caught by reading one file. Both need the pair — the page's trust decision and
the domain function or action the decision leans on. That is the shape the tests take:
`tests/unit/tenant-scope.test.ts` mocks Clerk `publicMetadata.role` to prove the trusted resolver never
consults it (and asserts `null` stays `null` when there is no profile row),
`tests/unit/rqm-action.test.ts` denies a viewer with the write mocked out,
`tests/unit/dashboard-domain.test.ts` asserts the four billing keys are *absent from the object*
`deriveTrainerMetrics` returns and absent from its `JSON.stringify`, and `tests/unit/status-render.test.ts`
renders real components because "Infinity days" and a hidden billing column only show up in markup.

## Where authority can be silently widened

- **A redirect gated on `resolveRouteRole`.** The URL then picks the role and the trainer refusal
  collapses; `resolveTrustedRole`'s doc comment names the failure.
- **Removing the redirect from `requireScope` because `billing` and `report` still guard.** Those two
  re-read the role for their own snapshot; the other six pages inherit the refusal only through
  `requireScope`.
- **A screen reading `resolveDisplayRole` and assuming something is defended.** It is pure and
  callerless today, so adopting it protects no redirect.
- **A seventh scoped route that renders a write control without narrowing the trusted role.** The
  control is cosmetic either way, but the viewer then gets an editor that always ends in a
  `conflict-or-denied` about a concurrent edit.
- **Dropping the `expectedPrevious` compare-and-set.** The write would still be RLS-safe and would
  silently overwrite a concurrent change instead of reporting it.
- **A role check reading anything but `profiles.role`.** Clerk metadata is the historic offender; a
  second role vocabulary is the same bug in new clothes.
- **A tenant code taken from the form instead of re-resolved.** Nothing on the write path enforces it;
  RLS refuses the wrong tenant, so the symptom is a silent zero-row update and a `conflict-or-denied`
  message about a concurrent edit that never happened.
- **`unknown` collapsed into `none`.** Both `resolveRouteScope`'s ordering and `deriveTenantAccess`'s
  switch carry it; a "simplification" tells a provisioned coordinator they were never assigned.
  `/overview` carries the same split on the unscoped side: `unknown` renders its own "Couldn't verify
  your access" retry state and never falls through to `none`'s redirect
  ([`overview/page.tsx`](repo://app/(dashboard)/overview/page.tsx#L40-L46)).
- **Junk previews.** Only `admin`, `coordinator`, `viewer` and `trainer` are recognised in `?role=`
  (`asResolvedRole`); `?role=admin` on an office screen already rendering is a no-op, `?role=superuser`
  falls through to the trusted role, and `?role=" admin"` (with a space) is unrecognised. None of the
  three is a wide-open hole — none of them can escalate — but each is a stale URL that reads as if it
  did something.
- **`empty` checked before `error`.** A broken fetch reads as a tidy empty screen and the retry banner
  disappears (rule 19).
- **A dead `cache()`.** Two profile reads per request is a cost until the page consumes a snapshot the
  layout already read and the two diverge.
- **A control rendered, or a role narrowed, at a layer other than the page after `requireScope`.** The
  layout has no profile to narrow, and a layout-level decision is stale on the second navigation.

## Two traps

**Trap 1 — a JS tenant filter read as authorization (rule 2).** `scopeForCode` looks like an access
check and `tenant_id = <code from the URL>` looks like it secures a query. It does not: drop RLS and
every school's rows still come back for whoever asks. A JS tenant check used *as* access control is a
bug even when it returns the right answer, because it signals the query was written expecting no RLS.

**Trap 2 — previewing your way out of a server denial.** `?role=admin` changes no decision: the trainer
redirect still fires and viewer writes still fail at the policy. The subtle version is a build that gates
a redirect on the preview — correct for every office role, broken for exactly the one role a URL can
claim. Per-table policy detail, including why `batches` admits only `admin`/`coordinator` on UPDATE, is
on [Supabase Data Model and RLS](../architecture/data-model-and-rls.md). UI-side state and control rules
are in `RULES.md` §4.

## Why RLS still decides after all five

Walk the five checks back from the write and each one is defeatable by something the caller controls or
by a bug the reviewer would wave through:

| App check | What defeats it |
|---|---|
| `tenantCode` from the form, re-resolved | nothing — but the re-resolution only names a school, it does not test permission |
| `resolveRouteScope` membership verdict | it is the app's own read of the same membership rows RLS reads; a filtered/mis-mapped profile can disagree |
| `resolveTrustedRole` admin/coordinator | same — a role read from `profiles` is only as trustworthy as the query that fetched it |
| Rendered write control | entirely cosmetic; a `POST` never passes through it |
| `expectedPrevious` compare-and-set | catches a concurrent edit, not a permission |

Under those sits `can_manage_tenant(tenant_id)` on the `batches` UPDATE policy, with `using` and
`with check` identical
([migration](repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L552-L556)): the
predicate is re-evaluated against the row inside Postgres, from `app_private.current_profile_id()` — a
JWT-derived, `security definer` lookup that no form field and no query-string param can influence. So
the app can be wrong in five places at once and the write still cannot land on a school the caller does
not manage or with a role the policy does not admit; it lands as a zero-row update and the data layer
reports `conflict-or-denied`.

That is the ordering to keep in view. The five checks exist to make the *screen and the message* right —
a control that will work, a message that distinguishes "you may not" from "try again". RLS exists to make
the *data* right. Moving a decision off `profiles.role`, or letting a rendered control stand in for the
re-derivation, downgrades the first without touching the second — which is why every widening above
misleads before it leaks.
