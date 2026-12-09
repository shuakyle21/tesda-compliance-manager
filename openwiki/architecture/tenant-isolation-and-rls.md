---
type: Architecture
title: Tenant Isolation at Runtime — Scope Selection, the Empty-Read Fold and the Bounded Exceptions
description: The runtime half of the security boundary — how a request becomes an RLS-scoped query, why `tenant_id = scope.tenantId` is selection and never authorization, why a real empty read and an access refusal must render differently, the service-role webhook and the platform-admin RPC as the two sanctioned reach-arounds, and the leak classes a reviewer checks.
tags: [security, rls, tenancy, authorization, failure-modes, invariants]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-09T07:19:42.407Z
sources:
  - id: openwiki-source-c6dae8084d42ad61957f6c24
    resource: repo://app/(dashboard)/overview/page.tsx
  - id: openwiki-source-0555213af97e8aa00bf4b119
    resource: repo://app/(dashboard)/schools/new/actions.ts
  - id: openwiki-source-a91e40a49a660ad476d08b65
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/activity-log/page.tsx
  - id: openwiki-source-b20398739f9d1bb1e83b20b2
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/batch-cards/page.tsx
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-79e2020a0930b43798845956
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx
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
  - id: openwiki-source-c0ad955c03733d7d70ef6ec6
    resource: repo://app/api/webhooks/clerk/route.ts
  - id: openwiki-source-624c50c8276ea1f31b187ca3
    resource: repo://docs/adr/ADR-005-demo-account-tenant-scoping.md
  - id: openwiki-source-852d3a9765c4d719dcd1ae2c
    resource: repo://docs/adr/ADR-006-platform-admin-and-school-registry.md
  - id: openwiki-source-e6f02f5d20be6272be761347
    resource: repo://lib/supabase/server.ts
  - id: openwiki-source-4afc6c67d0142492979e14f5
    resource: repo://lib/supabase/service.ts
  - id: openwiki-source-2aff630ed0688d80b1b707c8
    resource: repo://modules/auth/data/provisioning.ts
  - id: openwiki-source-3da0446fc6c5da744a43e0a3
    resource: repo://modules/auth/data/role.ts
  - id: openwiki-source-fa1460427741e716baf8631a
    resource: repo://modules/batches/data/batches.ts
  - id: openwiki-source-ad910b8b276ad30bfcde3f16
    resource: repo://modules/batches/data/learners.ts
  - id: openwiki-source-6af3f09918cb46eabe775144
    resource: repo://modules/batches/domain/metrics.ts
  - id: openwiki-source-2cad937ecfecf0d996572e65
    resource: repo://modules/batches/ui/KpiSummary.tsx
  - id: openwiki-source-1d56d4ea0a3a5a0ef9c322a5
    resource: repo://modules/shell/ui/MetricsRow.tsx
  - id: openwiki-source-3f1f3f4919f6d868d27df2e3
    resource: repo://modules/tenancy/data/platform.ts
  - id: openwiki-source-2e2d8e1af455c1b26b721663
    resource: repo://modules/tenancy/data/schools.ts
  - id: openwiki-source-6d398bd6713150c971d852b0
    resource: repo://modules/tenancy/data/tenancy.ts
  - id: openwiki-source-5b30b77204ee0533570c731e
    resource: repo://modules/tenancy/data/users.ts
  - id: openwiki-source-4a6c5a1d0a57f700524b0a69
    resource: repo://modules/tenancy/domain/access.ts
  - id: openwiki-source-b5e9a80328ba1dcd462db5c3
    resource: repo://modules/tenancy/domain/scope.ts
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-03656dd9cbbc89345a506c19
    resource: repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql
  - id: openwiki-source-6d151b9adff3e78556c9a327
    resource: repo://supabase/migrations/20260904120000_add_user_admin_write_policies.sql
  - id: openwiki-source-fc8bca54fd802af39662de6c
    resource: repo://supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql
  - id: openwiki-source-13117a840913dd27670d0422
    resource: repo://supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql
  - id: openwiki-source-10f9f8c998debff047489862
    resource: repo://supabase/migrations/20261111120000_add_t2mis_terminal_report_fields.sql
  - id: openwiki-source-ab3c62d5452f5df905bfc01d
    resource: repo://supabase/seeds/dev_profile_memberships.sql
  - id: openwiki-source-4b1944144311805b722ef6ef
    resource: repo://tests/unit/dashboard-domain.test.ts
  - id: openwiki-source-a44fada99b4a2a21da27cb2e
    resource: repo://tests/unit/rqm.test.ts
  - id: openwiki-source-763cabdcd60de0e5da8f9a60
    resource: repo://tests/unit/supabase-server.test.ts
  - id: openwiki-source-0fd3605db2590862922583b6
    resource: repo://tests/unit/tenant-access.test.ts
  - id: openwiki-source-15e8a5a27099d775d1c019e1
    resource: repo://tests/unit/tenant-scope.test.ts
  - id: openwiki-source-8f0c1d2e4b6a7c9d0e1f2a3b
    resource: repo://app/(dashboard)/dashboard/page.tsx
  - id: openwiki-source-9a8b7c6d5e4f3a2b1c0d9e8f
    resource: repo://app/(dashboard)/legacy-redirect.tsx
  - id: openwiki-source-7b6a5c4d3e2f1a0b9c8d7e6f
    resource: repo://app/(dashboard)/users/new/page.tsx
generated: { by: "openwiki/0.9.0", at: "2026-12-07T03:53:19.438Z" }
---

# Tenant Isolation at Runtime — Scope Selection, the Empty-Read Fold and the Bounded Exceptions

Isolation has two halves. The boundary is Postgres RLS: which rows a caller may see is decided by policy, never by application code. The half this page owns is **selection** — how a signed-in caller is pointed at one school inside the set RLS already allows, why the query still carries `tenant_id` afterwards, when *not* to carry it, and where the two mechanisms get confused for each other.

Policy bodies, the `app_private` helpers and the per-table policy map live on [Data Model and RLS Policies](data-model-and-rls.md); the request path is [Next.js Routing and the Request Path](nextjs-routing-and-request-path.md). Three invariants frame everything below, all `[review]`-enforced in `RULES.md` §1: RLS is the boundary and UI hiding is usability (rule 1), a JS tenant check used as access control is a bug even when it returns the right answer (rule 2), and the service-role key must never reach client code (rule 3). None of the three fails `pnpm lint`, `pnpm exec tsc --noEmit`, or any test.

The rest of `RULES.md` §1 sits alongside them: viewer is server-denied on writes (rule 4), trainer DTOs are trimmed server-side (rule 5), and no raw Supabase error or internal id reaches the UI (rule 6). Rule 30 is the only rule that sanctions a widening of the boundary — and only through its own ADR; a platform admin lives behind it, bounded below.

## The membership primitive underneath

`app_private.can_access_tenant` is `exists` over `profile_tenant_memberships` for the *current, active* profile ([migration](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L380-L394)). It grants on **any** membership row and reads neither `is_default` nor `profiles.role`; role enters through `current_role()` in the write policies instead. Consequences that hold for the whole page: `can_access_tenant` is a *set* predicate, so holding two schools means holding both at once rather than choosing between them — and a caller with zero memberships reads zero rows from every tenant-scoped table, not because the tables are empty.

## The two clients, and what a departure costs

`lib/supabase/server.ts` is the default and the only client an ordinary read or write may use. It carries the anon key plus the caller's Clerk session through the `accessToken` callback — invoked with no template argument, because `current_clerk_user_id()` needs only `auth.jwt() ->> 'sub'` and role, profile and memberships are looked up in the database ([`server.ts`](../../lib/supabase/server.ts#L21-L66)). The callback is re-invoked on expiry rather than being a static header, and it **throws** `NO_CLERK_TOKEN_MESSAGE` when `getToken()` returns `null`: RLS answers an anonymous query with zero rows *and no error*, which is indistinguishable from "this user has nothing". The throw lands in each contract's existing `catch` as `sync-failed` ([`getProfileSnapshot`](../../modules/tenancy/data/tenancy.ts#L136-L154)); [`tests/unit/supabase-server.test.ts`](../../tests/unit/supabase-server.test.ts#L99-L124) pins the throw and pins that `getToken` is called with no template argument.

`lib/supabase/service.ts` is the **escape hatch**: `createSupabaseServiceClient()` builds a client from `SUPABASE_SERVICE_ROLE_KEY` and **bypasses RLS entirely**. No policy evaluates, so the client's own `where` clauses are the only narrowing. Its header writes the contract — trusted server-to-server work with no Clerk session, server-only imports, never prefix the key `NEXT_PUBLIC_` ([`service.ts`](../../lib/supabase/service.ts#L4-L33)) — and it is honoured: `createSupabaseServiceClient` has exactly one production caller, [`modules/auth/data/provisioning.ts`](../../modules/auth/data/provisioning.ts#L18-L110), reachable only through `/api/webhooks/clerk`, whose handler verifies Clerk's body signature with `verifyWebhook` before calling it ([`route.ts`](../../app/api/webhooks/clerk/route.ts#L13-L36)). `eslint.config.mjs` encodes no rule, so a second importer is a review obligation, not a lint failure; the admin user-management layer states the departure in its own header, which is what a legitimate exception looks like ([`users.ts`](../../modules/tenancy/data/users.ts)). What the webhook writes is on [User Provisioning and Membership](../workflows/user-provisioning-and-membership.md).

The service role also forfeits the "could not check" signal, and here that signal has teeth. `ensure_profile_tenant_membership` locks the profile, gates on an atomic *zero-membership* count, and may therefore set `is_default: true` ([function](../../supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql#L1-L29)); the admin UI's own client is RLS-scoped, so an empty membership list there means "none this admin can see" and that path must write `false` ([`grantMembership`](../../modules/tenancy/data/users.ts#L277-L305)). The two writers disagree deliberately and the disagreement is load-bearing: "which school does this person land in" is `memberships.find(m => m.is_default) ?? memberships[0]`, so a second `is_default` row makes the answer depend on PostgREST row order ([`mapProfileRow`](../../modules/tenancy/data/tenancy.ts#L80-L99)). An insert copied from one layer to the other writes a second default and lands people in the wrong school with no error.

## The one legal JS filter

Rule 2 bans a JS tenant check **used as** access control. The failure mode is not a leak today but drift: a query written as if RLS did not exist keeps working when a policy is widened, and the reviewer of that policy has lost the reader who could see the consequence. The one sanctioned shape is a filter taken from a validated `TenantScope`:

```ts
scopeForCode(profile, code)   // → TenantScope | null, built ONLY from profile.tenants
supabase.from('batches').eq('tenant_id', scope.tenantId)   // selection, on top of RLS
```

[`modules/tenancy/domain/scope.ts`](../../modules/tenancy/domain/scope.ts#L37-L52) holds the validation and is deliberately pure — it reads `profile.tenants`, itself an RLS-scoped read of `profile_tenant_memberships` under `can_access_tenant(tenant_id)` ([policy](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L492-L499)), and matches a code case-insensitively against one of them. A foreign or unknown code yields `null`, **never a fallback to "all schools"**; `defaultScope` is the only fallback and it is used for *redirects*, not in-place broadening. [`tests/unit/tenant-scope.test.ts`](../../tests/unit/tenant-scope.test.ts) pins membership-only construction, the default ordering and path round-tripping.

`tenant_id` never appears in `app/` code. Pages hand `scope.tenantId` to a module's `data/` function and the filter is written only in the query, under a comment naming it as selection ([`getBatchesSnapshot`](../../modules/batches/data/batches.ts#L330-L345), [`getTenantRosterSnapshot`](../../modules/batches/data/learners.ts#L238-L285)). The roster is the one place the filter is mandatory rather than optional: it is the only scoped read with no unscoped caller.

A scope *can* be redundant and still be right. `getBatchesSnapshot(tenantId?)` and `getActivitySnapshot(limit, offset, tenantId?)` append the filter only when an id is passed; a read that legitimately spans the caller's schools passes none and is correct because a policy already narrowed the rows ([`batches.ts`](../../modules/batches/data/batches.ts#L331-L345), [`activity.ts`](../../modules/activity/data/activity.ts#L113-L124)). `/overview` is the office screen that must not be scoped by path: it reads every school the caller belongs to, groups the figures by school so nothing is summed under one school's name, and labels the groups from `profile.tenants` while the row set stays RLS's ([`overview/page.tsx`](../../app/(dashboard)/overview/page.tsx#L14-L45)).

## What the URL buys, and what it does not

The URL is the *only* thing that narrows a caller below their full membership set. `scopeForCode` therefore does not just validate a code — it is the mechanism by which a multi-school account (or a demo account granted several schools) is held to one school per request. That has a corollary worth stating plainly: the memberships are the grant list, RLS renders all of them visible at once, and a screen reached without a scope shows the union. None of this is enforced by the URL alone, though. RLS already permits all of it; the scope only picks.

## Composition, and what a missing scope means

`app/(dashboard)/tenant-scope.ts` is the composition point, not a new rule: it lives in `app/` because it joins `modules/auth` identity to `modules/tenancy` profile data and a module may not import another's `data/`. `resolveRouteScope` is `cache()`-wrapped so a layout and its page share one profile read per request, and it collapses the profile snapshot into a `RouteScope` verdict in which `unknown` stays distinct from `no-tenant-access`; a non-member gets the caller's `defaultScope` as a `fallback` for the link, not as a substitute scope ([`tenant-scope.ts`](../../app/(dashboard)/tenant-scope.ts#L39-L54)).

The segment layout turns each non-`ok` verdict into a rendered state instead of a 404, including a "couldn't verify" state for `unknown` ([`layout.tsx`](../../app/(dashboard)/t/[tenantCode]/layout.tsx#L22-L49)). Pages use `requireScope`, which returns `null` for any non-`ok` verdict — **a page with no scope has no tenant id to query with** and renders nothing beneath the layout. Security never rests on that `null`; it rests on RLS. Only the eight screens in `SCOPED_SECTIONS` may take a scope, which is why `/overview`, `/users` and `/trainer` are absent ([`scope.ts`](../../modules/tenancy/domain/scope.ts#L22-L34)); copying `requireScope` into an unscoped screen silently narrows a read that is meant to span schools.

`requireScope` is also where signed-in trainers are redirected to `/trainer`, in the page path rather than the layout because a layout does not re-run on every navigation ([`tenant-scope.ts`](../../app/(dashboard)/tenant-scope.ts#L61-L72)); the trainer field trimming that redirect exists for is on [Next.js Routing and the Request Path](nextjs-routing-and-request-path.md).

Freshness beats re-use once identity can be forged by URL. Role authority is `profiles.role` through `resolveTrustedRole` ([`role.ts`](../../modules/auth/data/role.ts#L57-L67)), resolved again inside the write path — never `?role=`, which is a preview override ([`resolveDisplayRole`](../../modules/auth/data/role.ts#L78-L96)). [`t/[tenantCode]/actions.ts`](../../app/(dashboard)/t/[tenantCode]/actions.ts#L99-L116) re-resolves the school from the URL code **on the server** — no tenant id is ever read from the form — and records that both checks are "defence in depth and usability; the boundary is the `batches` UPDATE policy". On this path `unknown` returns `SAVE_FAILED` while `not-a-member` returns `DENIED`: a failure to check is not a refusal. Everyone who passes is left to the policy, whose zero-row update surfaces as the single status `conflict-or-denied`, shared deliberately with a concurrent edit ([`setBatchRqmCode`](../../modules/batches/data/batches.ts#L386-L412)).

### The `?tenant=` cookie — diagnosed, not in force

There is one candidate override mechanism in the tree, and a reviewer will ask about it. `modules/tenancy/domain/scope.ts` records the membership set as the **only** source of a scope (its header calls that a "locked domain fact"), `resolveRouteScope` takes nothing but the code, and no reader anywhere in `app/` reads a `tenant` search param. The documented overrides that do exist are the path segment and `?role=`; a cookie-carried `?tenant=` with a `src=url`/`src=auto` distinction, and the cross-origin `route:'/'` / `route:'/dashboard'` redirect it would need, are not implemented here.

Two mechanisms run alongside it today and are worth knowing because a cookie override would have to respect both. The legacy unscoped routes (`/billing`, `/documents`, a bookmark) are thin `legacyRoute(section)` wrappers that forward to the same section *of the caller's default school* and preserve the query string, rendering `NoTenantAccessState` or a "couldn't verify" state only when there is no school to send them to ([`legacy-redirect.tsx`](../../app/(dashboard)/legacy-redirect.tsx#L12-L29), [`redirectToDefaultScope`](../../app/(dashboard)/tenant-scope.ts#L78-L100)). And `/dashboard` is the role-based landing: trainer to `/trainer`, admin to `/overview`, everyone else into their default school ([`dashboard/page.tsx`](../../app/(dashboard)/dashboard/page.tsx#L1-L24)). A per-browser remembered school would sit between the two — and the visible effect is *cross-site*: a redirect target that hard-codes `/dashboard` re-resolves the school from the profile each time instead of honouring the remembered one, while a target that carries the path segment keeps the caller where they were. Neither helper in `tenant-scope.ts` is origin-aware; the target is decided at the call site, which is why every "Try again" action on the segment builds its link through `scopedPath`.

## Two reach-arounds, both bounded

"Selection, never authorization" is not a licence to stop checking. Two paths do what RLS cannot, and neither one uses the service client.

**The unassigned-profile pool.** Administrators are admitted to `/users`, `/schools` and `/overview` by `resolveTrustedRole(profile.role) === 'admin'`, not by a policy ([`users/new/actions.ts`](../../app/(dashboard)/users/new/actions.ts#L56-L83), [`overview/page.tsx`](../../app/(dashboard)/overview/page.tsx#L29-L32)). RLS keys permissions on `profiles.role` rather than on `can_access_tenant`, and the *pool* an admin may touch — profiles belonging to no school — is readable only because of that role. The gate is [review] on purpose: `resolveTrustedRole`, never the `?role=` preview, and the gate is repeated in the page itself because the Clerk invitation branch of the action has no RLS behind it ([`users/new/page.tsx`](../../app/(dashboard)/users/new/page.tsx#L92-L108)). A promotion that half-applied (role written, membership insert failed) leaves the person able to read and re-role the pool with no school of their own; the compensating `UPDATE` in `assignUserAccess` exists to close that window and says so ([`users.ts`](../../modules/tenancy/data/users.ts#L205-L243), [rollback](../../modules/tenancy/data/users.ts#L318-L345)). Because PostgREST blocks an RLS-refused `UPDATE` by returning zero rows instead of an error, the layer's two failure readings mean opposite things: *no rows* is `denied`, *error code `42501`* is also `denied`, anything else is `sync-failed` ([`setTargetRole`](../../modules/tenancy/data/users.ts#L251-L268)).

**Platform admin — the bounded exception.** `public.platform_admins` is a separate table with RLS enabled and **no policy at all**, so every operation is denied for `authenticated` and the role cannot be self-granted through any application path; the deny comes from RLS-with-no-policies, not from withheld grants, which is why the linter's `rls_enabled_no_policy` finding is the design ([migration](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql#L65-L90)). The app learns the answer through `public.current_user_is_platform_admin()`, a `security definer` function returning only a boolean about the *caller* ([functions](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql#L94-L122), [ADR-006](../../docs/adr/ADR-006-platform-admin-and-school-registry.md#L86-L98)) — the registry is its only reach, and adding `is_platform_admin()` to a compliance table needs its own ADR (rule 30).

Three properties keep the carve-out from becoming god-mode, and each has a mechanism rather than a promise:

- **The reach is enumerated.** No policy grants `batches`, `learners`, `documents`, `lamr_*` or `activity_log`; `grep is_platform_admin` over the migrations should match only the registry tables, `profile_tenant_memberships` and unassigned `profiles`. The seating policy carries two predicates — the operator may not seat *itself*, and only into a tenant with no members — because `can_access_tenant` resolves purely from memberships, so an operator who could insert `(any tenant, own profile_id)` would hand itself every compliance table in one statement ([policy](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql#L294-L337), [ADR-006](../../docs/adr/ADR-006-platform-admin-and-school-registry.md#L107-L123)).
- **The write is still RLS.** `create_school` is `security invoker`, so atomicity is bought without moving the boundary; a non-operator gets a policy violation, not a privilege ([function](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql#L376-L437), [ADR-006 P6](../../docs/adr/ADR-006-platform-admin-and-school-registry.md#L145-L156)). [`createSchool`](../../modules/tenancy/data/schools.ts#L123-L169) maps `42501` to `denied` and a null return to `sync-failed`, because a function that "returns uuid" and returns nothing must never read as success.
- **An unresolved answer shows the smaller surface.** Only a literal `true` from the RPC counts; `sync-failed` and `unconfigured` keep the smaller surface and keep the route's own distinct screens ([`platform.ts`](../../modules/tenancy/data/platform.ts#L38-L48)). The routes tell the two apart — [`schools/new/actions.ts`](../../app/(dashboard)/schools/new/actions.ts#L72-L82) returns `unconfigured`, `failed` and `denied` as three form states — while the layout only needs a boolean, through the `isPlatformAdmin()` convenience where hiding a row is the right degradation ([`platform.ts`](../../modules/tenancy/data/platform.ts#L55-L66), [`layout.tsx`](../../app/(dashboard)/layout.tsx#L25-L36)). A platform admin is a member of *nothing*, so `/overview` sends it on to `<NoTenantAccessState>` rather than pretending it has schools ([`overview/page.tsx`](../../app/(dashboard)/overview/page.tsx#L32)).

## Scoping is not "may this person read anything at all"

On the RLS-scoped client a legitimate empty result and a membership-less caller look identical, so the tenant-access verdict is folded into every scoped snapshot — `withTenantAccess` rewrites **only** an `ok` snapshot to `no-tenant-access` and lets `sync-failed` and `unconfigured` through untouched, because the tidier story would otherwise hide a real error ([`access.ts`](../../modules/tenancy/domain/access.ts#L38-L57), pinned in [`tenant-access.test.ts`](../../tests/unit/tenant-access.test.ts#L1-L12)). Every scoped page funnels its snapshot through the fold before rendering; it appears in all eight screen routes and nowhere else. The verdict itself is derived, not read: `not-found` maps to `none` and both failure statuses map to `unknown`, so "we could not check" is never rendered as a fact ([`deriveTenantAccess`](../../modules/tenancy/data/tenancy.ts#L167-L178)).

Precedence inside the dashboard guard follows the same order: `?state=denied`, then a failed fetch with zero rows, then no-tenant-access, then empty ([`dashboard/page.tsx`](../../app/(dashboard)/t/[tenantCode]/dashboard/page.tsx#L131-L161)). Putting "empty" before "failed" swaps a broken read for a plausible, wrong explanation.

## The leak classes a reviewer looks for

Each of these compiles, lints and passes the suite; none fails on its own:

- **A tenant filter copied out of a `data/` function into a route.** Harmless while the policy holds; the moment a policy widens, two spellings of the filter exist and neither is authoritative.
- **A service client in a page.** The page now reads across every school in the database, so a missing `tenant_id` filter becomes a cross-school read with no policy to catch it, and an empty membership list stops meaning "could not check".
- **A membership check re-implemented in JS** ("is the code in `profile.tenants`?") instead of `scopeForCode`, so case-folding and the never-broaden rule get re-derived per route and diverge.
- **A vendor value trusted as identity in a place `data/` would have narrowed it.** The report view takes `resolved.profile.tenants` from the page-level read with no filter of its own ([`report/page.tsx`](../../app/(dashboard)/t/[tenantCode]/(sections)/report/page.tsx#L90-L99)) — correct today only because the layout already gated the segment.
- **`is_default` written `true` on a path with an RLS-scoped view of memberships** — the symptom is a silent wrong-school landing, not an error.
- **A resolved-empty array instead of a `push`.** `mapProfileRow`'s `.map().filter()` discards a membership whose joined `tenants` row RLS hides and keeps the rest, so one filtered read cannot widen a caller — a hand-rolled `map` there would break that with no type change ([`tenancy.ts`](../../modules/tenancy/data/tenancy.ts#L80-L87)).

## The demo account is not a super-tenant

ADR-005 exists because RLS correctly returns zero rows to a user nobody assigned. Its answer was one seeded membership for the demo credential, scoped to one school, and its own text warns against the obvious successor — a multi-membership demo account makes isolation untestable, because `can_access_tenant` grants on **any** membership and never consults `is_default` ([ADR-005](../../docs/adr/ADR-005-demo-account-tenant-scoping.md#L31-L49)). A *super*-tenant would be something else again: an account that bypasses membership rather than merely holding all of it, which no one — platform admin included — does. The seed is the source of grants; the URL is the only thing that narrows them.

Two facts about that premise, kept separate because they are easy to merge. The seed *as written* is a deliberate one-membership-per-profile convergence: an unconditional delete over the three managed accounts followed by a re-insert, so a re-run cannot accumulate grants, and the header says so before the statements ([seed](../../supabase/seeds/dev_profile_memberships.sql#L56-L125)). The *dev database* is not: the developer account keeps AKB + J3ED + NEN, recorded as an open deviation against PR #174, and `can_access_tenant` is unchanged, so that account still sees three schools merged into one unscoped list ([deviation](../../supabase/seeds/dev_profile_memberships.sql#L167-L176)).

So "a second membership merges schools" is a statement about what RLS renders, not about what the URL can select. Two memberships widen every unscoped read and widen nothing else; on a scoped path `scopeForCode` still picks one, because it `find`s the single match. The merging is the *default* path and the cost is real — a per-tenant screen is now the only place a number is about one school — but it is not the ADR's "isolation is untestable" any more, and the null-on-no-match rule is unchanged either way. What the decision buys at runtime is not "the account sees one school"; it is that the *scoped* path exists and is what the account is tested through. The seed's "five seeded batches, one visible" assertion therefore only means anything on `/t/akb/dashboard`, and only on the `ok` path: the fallback narrows for every role except `viewer`, which is exactly what demo is ([`dashboard/page.tsx`](../../app/(dashboard)/t/[tenantCode]/dashboard/page.tsx#L74-L90)). Seeing the other four there is the fallback, not a scoping regression — a test that reads "four visible" as a pass has learned nothing.

## Extending safely

- **Adding a tenant-scoped read:** enable RLS, write the policy through an `app_private` helper, then ask whether your pre-filter does the policy's job. Take the school from the URL when the screen is per-school; omit it only when a policy already narrows the rows.
- **Adding a scoped screen:** live under `/t/[tenantCode]`, call `requireScope` — never `resolveRouteScope` directly, or you drop the trainer redirect — and add the section to `SCOPED_SECTIONS` before writing the query; a screen that reads every school under one school's name was audit I1.
- **Adding a redirect to an unscoped path:** decide explicitly whether it should re-resolve the school (`/dashboard`) or keep the caller's school (`scopedPath`); a hard-coded `/dashboard` inside a school screen is a silent switch.
- **Needing the service role:** first check the caller really has no session to scope by, then re-derive the meaning of every empty result the code inspects, and finally write the departure into the file's header.
- **Widening the platform admin:** give the new surface its own ADR before adding `is_platform_admin()` to a compliance policy, and re-check that both seating predicates survive any edit to the membership read policy — the "no members yet" guard is only correct because the operator can see every membership row.
- **Proving any of it:** the unit suite pins the JS half only — scope construction, the no-token throw, `resolveTrustedRole`, the access fold. The isolation case itself (two users, two schools, real Supabase, no mocks) does not exist, and standing it up needs rule 36's `[deny]` permission even for the `select`s, since there is one hosted project and no staging. Treat a migration as intent and an executed read as the only proof the chain is wired. [Verification and Test Strategy](../operations/verification-and-test-strategy.md) owns the gap.