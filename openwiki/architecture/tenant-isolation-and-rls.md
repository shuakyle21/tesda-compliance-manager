---
type: Architecture
title: Tenant Isolation — Scope Selection on Top of RLS
description: What the RLS boundary means once someone is signed in — `/t/<code>` as selection rather than authorization, the one legal JS-side filter shape, the service-role path and what it forfeits, and the leak classes a reviewer looks for.
tags: [security, rls, tenancy, authorization, failure-modes, invariants]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-05T03:58:21.008Z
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
generated: { by: "openwiki/0.9.0", at: "2026-12-05T03:58:21.008Z" }
---

# Tenant Isolation — Scope Selection on Top of RLS

Isolation has two halves. The boundary is Postgres RLS: which rows a caller may see is decided by policy, never by application code. The half this page owns is **selection** — how a signed-in caller is pointed at one school inside the set RLS already allows, why the query still carries `tenant_id` afterwards, and where the two mechanisms get confused for each other.

Policy bodies, the `app_private` helpers and the per-table policy map live on [Data Model and RLS Policies](data-model-and-rls.md); the request path itself is [Next.js Routing and the Request Path](nextjs-routing-and-request-path.md). Three invariants frame everything below, all `[review]`-enforced in `RULES.md` §1: RLS is the boundary and UI hiding is usability (rule 1), a JS tenant check used as access control is a bug even when it returns the right answer (rule 2), and the service-role key must never reach client code (rule 3). None of the three fails `pnpm lint`, `pnpm exec tsc --noEmit`, or any test.

The membership primitive underneath all of it is one line wide: `app_private.can_access_tenant` is `exists` over `profile_tenant_memberships` for the *current, active* profile — it grants on **any** membership row and reads neither `is_default` nor `profiles.role` ([migration](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L380-L394)).

## The two clients, and what a departure means

`lib/supabase/server.ts` is the default and the only client an ordinary read or write may use. It holds the anon key plus the caller's Clerk session via the `accessToken` callback — invoked with no template argument, because `app_private.current_clerk_user_id()` needs only `auth.jwt() ->> 'sub'`, and role, profile and memberships are looked up in the database ([`server.ts`](../../lib/supabase/server.ts#L21-L66)). The callback is re-invoked on expiry rather than being a static header, and it **throws** `NO_CLERK_TOKEN_MESSAGE` when `getToken()` returns `null`: RLS answers an anonymous query with zero rows *and no error*, which a compliance tool cannot tell from "this user has nothing". The throw lands in each contract's existing `catch` as `sync-failed` ([`getProfileSnapshot`](../../modules/tenancy/data/tenancy.ts#L136-L151)); [`tests/unit/supabase-server.test.ts`](../../tests/unit/supabase-server.test.ts#L114-L124) pins the throw against a silent `anon` client, and pins that `getToken` is called with no template argument.

`lib/supabase/service.ts` is the **escape hatch**: `createSupabaseServiceClient()` builds a client from `SUPABASE_SERVICE_ROLE_KEY`, which **bypasses RLS entirely**. No policy evaluates, so the client's own `where` clauses are the only thing narrowing rows. Its header writes the contract — trusted server-to-server work with no Clerk session, server-only imports, never prefix the key `NEXT_PUBLIC_` ([`service.ts`](../../lib/supabase/service.ts#L4-L33)) — and it is honoured: `createSupabaseServiceClient`/`import '@/lib/supabase/service'` has exactly one production caller, [`modules/auth/data/provisioning.ts`](../../modules/auth/data/provisioning.ts#L56-L166), reachable only through `/api/webhooks/clerk`, whose handler verifies the Clerk signature before calling it ([`route.ts`](../../app/api/webhooks/clerk/route.ts#L18-L36)). `eslint.config.mjs` encodes no rule, so a second importer is a review obligation and not a lint failure; the admin user-management layer states the departure in its own header, which is what a legitimate exception looks like ([`users.ts`](../../modules/tenancy/data/users.ts#L5-L12)). What the webhook writes is on [User Provisioning and Membership](../workflows/user-provisioning-and-membership.md).

The service role also forfeits the "could not check" signal, and here that signal has teeth. `ensure_profile_tenant_membership` gates on an atomic *zero-membership* count and may therefore set `is_default: true`; the admin UI's own client is RLS-scoped, so an empty membership list there means "none this admin can see" and that path must write `false` ([`provisioning.ts`](../../modules/auth/data/provisioning.ts#L96-L158), [function](../../supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql#L1-L29), [the `false`](../../modules/tenancy/data/users.ts#L277-L305)). The two writers disagree deliberately, and the disagreement is load-bearing rather than cosmetic: "which school does this person land in" is `memberships.find(is_default) ?? memberships[0]`, so a second `is_default` row makes the answer depend on PostgREST row order ([`mapProfileRow`](../../modules/tenancy/data/tenancy.ts#L80-L99)). An insert copied from one layer to the other writes a second default and lands people in the wrong school.

## The one legal JS filter

Rule 2 bans a JS tenant check **used as** access control. The failure mode is not a leak today but drift: a query written as if RLS did not exist keeps working when a policy is widened, and the reviewer of that policy has lost the reader who could see the consequence. The one sanctioned shape is a filter taken from a validated `TenantScope`:

```ts
scopeForCode(profile, code)   // → TenantScope | null, built ONLY from profile.tenants
supabase.from('batches').eq('tenant_id', scope.tenantId)   // selection, on top of RLS
```

[`modules/tenancy/domain/scope.ts`](../../modules/tenancy/domain/scope.ts#L1-L54) is where the validation lives, and it is deliberately pure — it reads `profile.tenants`, itself an RLS-scoped read of `profile_tenant_memberships` under `can_access_tenant(tenant_id)` ([policy](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L494-L498)), and matches codes case-insensitively. A foreign or unknown code yields `null`, **never a fallback to "all schools"**. `defaultScope` is the only fallback and it is used for *redirects*, not in-place broadening. [`tests/unit/tenant-scope.test.ts`](../../tests/unit/tenant-scope.test.ts#L28-L45) pins membership-only construction, the default ordering, and path round-tripping; the same file pins that the trusted role comes from `profiles.role` and never from Clerk metadata.

`tenant_id` never appears in `app/` code. Pages hand `scope.tenantId` to a module's `data/` function and the filter is written only in the query, under a comment naming it as selection ([`getBatchesSnapshot`](../../modules/batches/data/batches.ts#L330-L345), [`getTenantRosterSnapshot`](../../modules/batches/data/learners.ts#L238-L285)). The roster is the one place the filter is mandatory rather than optional: it is the only scoped screen read with no unscoped caller.

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
A scope *can* be redundant and still be right. `getBatchesSnapshot(tenantId?)` and `getActivitySnapshot(limit, offset, tenantId?)` append the filter only when an id is passed; a read that legitimately spans the caller's schools passes none and is correct because a policy already narrowed the rows ([`batches.ts`](../../modules/batches/data/batches.ts#L339-L345), [`activity.ts`](../../modules/activity/data/activity.ts#L113-L124)). `/overview` is the office screen that must not be scoped by path: it reads every school the caller belongs to and groups the figures by school so nothing is summed under one school's name, labelling the groups from `profile.tenants` while the row set stays RLS's ([`overview/page.tsx`](../../app/(dashboard)/overview/page.tsx#L14-L45)).

## Composition, and what a missing scope means

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
`app/(dashboard)/tenant-scope.ts` is the composition point, not a new rule: it lives in `app/` because it joins `modules/auth` identity to `modules/tenancy` profile data and a module may not import another's `data/`. `resolveRouteScope` is `cache()`-wrapped so a layout and its page share one profile read per request, and it collapses the profile snapshot into a `RouteScope` verdict — `unknown` stays distinct from `no-tenant-access`, and a non-member gets the caller's `defaultScope` as a `fallback` for the link rather than a substitute scope ([`tenant-scope.ts`](../../app/(dashboard)/tenant-scope.ts#L44-L52)).

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
The segment layout turns each non-`ok` verdict into a rendered state instead of a 404 ([`layout.tsx`](../../app/(dashboard)/t/[tenantCode]/layout.tsx#L24-L49)). Pages use `requireScope`, which returns `null` for any non-`ok` verdict — so **a page with no scope has no tenant id to query with** and renders nothing, the layout having already rendered the reason; security never rests on that `null`. Only the eight screens under `/t/<code>/` may take a scope, which is why `SCOPED_SECTIONS` lists exactly them and not `/overview`, `/users` or `/trainer` ([`scope.ts`](../../modules/tenancy/domain/scope.ts#L22-L33)); someone copying `requireScope` into an unscoped screen would silently narrow a read that is meant to span schools.

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
`requireScope` is also where signed-in trainers are redirected to `/trainer`, in the page path rather than the layout because a layout does not re-run on every navigation ([`tenant-scope.ts`](../../app/(dashboard)/tenant-scope.ts#L61-L72)); the trainer-field trimming that redirect exists for is on [Next.js Routing and the Request Path](nextjs-routing-and-request-path.md).

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
Freshness beats re-use once identity can be forged by URL. Role authority is `profiles.role` through `resolveTrustedRole`, resolved again inside the write path — never `?role=`, which is a preview override kept for guard-state demonstration. [`t/[tenantCode]/actions.ts`](../../app/(dashboard)/t/[tenantCode]/actions.ts#L99-L116) re-resolves the school from the URL code **on the server** — no tenant id is ever read from the form — and records that both checks are "defence in depth and usability; the boundary is the `batches` UPDATE policy". A non-member gets `denied`; everyone else is left to the policy, whose zero-row update surfaces as the single status `conflict-or-denied`, shared deliberately with a concurrent edit ([`setBatchRqmCode`](../../modules/batches/data/batches.ts#L386-L412)).

## Two checks that read like selection but are not

"Selection, never authorization" is not a licence to stop checking — two paths do things RLS cannot do, and both depend on the service client not being involved.

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
**The unassigned-profile pool.** Administrators are admitted to `/users`, `/schools` and `/overview` by `resolveTrustedRole(profile.role) === 'admin'`, not by a policy ([`users/new/actions.ts`](../../app/(dashboard)/users/new/actions.ts#L56-L83), [`overview/page.tsx`](../../app/(dashboard)/overview/page.tsx#L29-L32)). RLS keeps permissions keyed on `profiles.role` rather than `can_access_tenant`, and the *pool* an admin may touch — profiles belonging to no school — is readable only because of that role. A promotion that half-applied (role written, membership insert failed) leaves the person able to read and re-role the pool with no school of their own; the compensating `UPDATE` in `assignUserAccess` exists to close that window, and its comment says so rather than leaving it to the reader ([`users.ts`](../../modules/tenancy/data/users.ts#L205-L243), [rollback](../../modules/tenancy/data/users.ts#L318-L345)). Because PostgREST blocks an RLS-refused `UPDATE` by returning zero rows instead of an error, the layer's two failure readings mean opposite things: *no rows* is `denied`, *error code `42501`* is also `denied`, anything else is `sync-failed` ([`setTargetRole`](../../modules/tenancy/data/users.ts#L251-L268)).

**Platform admin.** `public.platform_admins` carries no policy and no grant for `authenticated`, so the answer arrives through a `security definer` RPC that returns only a boolean about the caller — a usability signal, with migration `20260906114735` as the boundary ([`platform.ts`](../../modules/tenancy/data/platform.ts#L1-L16), [ADR-006](../../docs/adr/ADR-006-platform-admin-and-school-registry.md#L86-L92)). The resolution is strict about *unresolved*: only a literal `true` from the RPC counts, and a `sync-failed` or `unconfigured` snapshot must render the smaller surface, not the larger one ([`platform.ts`](../../modules/tenancy/data/platform.ts#L36-L48)).

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
The two look identical in passing and are not: a **platform admin is a member of nothing**, so a `tenant_id` filter added "for safety" on a registry screen listed above is still correct, while `/overview` assumes `profile.tenants.length > 0` and sends a platform admin on to `<NoTenantAccessState>` ([`overview/page.tsx`](../../app/(dashboard)/overview/page.tsx#L32)). Any new screen has to pick a side, and the choice is a product statement about which axis the role lives on.

## Scoping is not "may this person read anything at all"

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
On the RLS-scoped client a legitimate empty result and a membership-less caller look identical, so the tenant-access verdict is folded into every scoped snapshot — `withTenantAccess` rewrites **only** an `ok` snapshot to `no-tenant-access` and lets `sync-failed` and `unconfigured` through untouched, because the tidier story would otherwise hide a real error ([`access.ts`](../../modules/tenancy/domain/access.ts#L38-L57), pinned in [`tenant-access.test.ts`](../../tests/unit/tenant-access.test.ts#L1-L12)). Every scoped page funnels its snapshot through the fold before rendering (`withTenantAccess` appears in all eight screen routes and nowhere else). Precedence inside the dashboard guard follows the same order: `?state=denied`, then a failed fetch with zero rows, then no-tenant-access, then empty ([`dashboard/page.tsx`](../../app/(dashboard)/t/[tenantCode]/dashboard/page.tsx#L136-L161)). Putting "empty" before "failed" would swap a broken read for a plausible, wrong explanation.

## The leak classes a reviewer looks for

Each of these compiles, lints and passes the suite; none fails on its own:

- **A tenant filter copied out of a `data/` function into a route.** Harmless while the policy holds; the moment a policy widens, two spellings of the filter exist and neither is authoritative.
- **A service client in a page.** The page now reads across every school in the database, so a missing `tenant_id` filter silently becomes a cross-school read with no policy to catch it, and an empty membership list stops meaning "could not check".
- **A membership check re-implemented in JS** ("is the code in `profile.tenants`?") instead of `scopeForCode`, so case-folding and the never-broaden rule get re-derived per route and diverge.
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
- **A vendor value trusted as identity in a place the `data/` layer would have narrowed.** The report view receives `profile.tenants` straight from the URL page rather than through a `data/` function, and takes `resolved.profile.tenants` from the page-level read with no filter of its own ([`report/page.tsx`](../../app/(dashboard)/t/[tenantCode]/(sections)/report/page.tsx#L90-L99)) — correct today only because the layout already gated the segment.
- **`is_default` written `true` on a path with an RLS-scoped view of memberships** — see the two-writer disagreement above; the symptom is a silent wrong-school landing, not an error.
- **A resolved-empty array instead of a `push`.** `mapProfileRow`'s `.map().filter()` discards a membership whose joined `tenants` row RLS hides and keeps the rest, so one filtered read cannot widen a caller — but a hand-rolled `map` there would break that with no type change ([`tenancy.ts`](../../modules/tenancy/data/tenancy.ts#L80-L87)).

## The demo account is not a super-tenant

ADR-005 exists because RLS correctly returns zero rows to a user nobody assigned. Its answer was one seeded membership for the demo credential, scoped to one school, and its own text warns against the obvious successor — a multi-membership demo account makes isolation untestable, because `can_access_tenant` grants on **any** membership and never consults `is_default` ([ADR-005](../../docs/adr/ADR-005-demo-account-tenant-scoping.md#L31-L49)). A *super*-tenant would be something else again: an account that bypasses membership rather than merely holding all of it, which no one — platform admin included — does. The seed is the source of grants, the URL is the only thing that narrows them.

**ADR-005's one-membership premise no longer holds, and the conclusion survives without it.** The block that grants memberships is an unconditional delete-then-insert, so the account is multi-school by construction; the premise survives as policy while reality diverges. Concretely:

- The seed as written keeps ADR-005 §1 exactly — demo holds AKB only, "because an all-tenants demo account makes tenant isolation untestable" ([seed](../../supabase/seeds/dev_profile_memberships.sql#L112-L121)).
- The dev database does not. The seed's own header records the deviation and says the delete *will* remove those grants without asking: the developer account keeps AKB + J3ED + NEN, so one real account is a multi-school account today and the merged unscoped list that ADR-005 §1 predicted is live on it ([header](../../supabase/seeds/dev_profile_memberships.sql#L68-L83), [open deviation](../../supabase/seeds/dev_profile_memberships.sql#L167-L176)).

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
The premise is not merely untidy in the dev instance; it is live on an account. `can_access_tenant` is unchanged, so a second membership still merges schools into one unscoped list. What ADR-005 buys at runtime is not "the account sees one school" — it is that the *scoped* path exists and is what the account is tested through, and the mechanism is the URL scope plus the per-school filter, not the membership count. Its "five seeded batches, one visible" assertion therefore only means anything on `/t/akb/dashboard`, and only on the `ok` path: on `unconfigured`/`sync-failed` the guard hands every school's mock data to a `viewer`, which is exactly what demo is ([`dashboard/page.tsx`](../../app/(dashboard)/t/[tenantCode]/dashboard/page.tsx#L74-L90)). Seeing the other four there is the fallback, not a scoping regression — a test that reads "four visible" as a pass has learned nothing.

## Extending safely

- **Adding a tenant-scoped read:** enable RLS, write the policy through an `app_private` helper, then ask whether your pre-filter does the policy's job. Take the school from the URL when the screen is per-school; omit it only when a policy already narrows the rows.
- **Adding a scoped screen:** live under `/t/[tenantCode]`, call `requireScope` — never `resolveRouteScope` directly, or you drop the trainer redirect — and add the section to `SCOPED_SECTIONS` before writing the query; a screen that reads every school under one school's name was audit I1.
- **Needing the service role:** first check the caller really has no session to scope by, then re-derive the meaning of every empty result the code inspects, and finally write the departure into the file's header.
- **Proving any of it:** the unit suite pins the JS half only — scope construction, the no-token throw, `resolveTrustedRole`, the access fold. The isolation case itself (two users, two schools, real Supabase with no mocks) does not exist, and standing it up needs rule 36's `[deny]` permission even for the `select`s, since there is one hosted project and no staging. Treat a migration as intent and an executed read as the only proof the chain is wired. [Verification and Test Strategy](../operations/verification-and-test-strategy.md) owns both gaps.
