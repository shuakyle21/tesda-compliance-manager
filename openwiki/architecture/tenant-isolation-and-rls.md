---
type: architecture
title: Tenant Isolation at Runtime — Scope Selection, the Empty-Read Fold and the Bounded Exceptions
description: The runtime half of the security boundary — how a request becomes an RLS-scoped query, why `tenant_id = scope.tenantId` is selection and never authorization, why a real empty read and an access refusal must render differently, the two clients and what departing from the RLS-scoped one costs, the service-role webhook and the platform-admin RPC as the two sanctioned reach-arounds, and the leak classes a reviewer checks.
tags: [security, rls, tenancy, authorization, failure-modes, invariants]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T09:51:35.844Z
sources:
  - id: openwiki-source-c6dae8084d42ad61957f6c24
    resource: repo://app/(dashboard)/overview/page.tsx
  - id: openwiki-source-0555213af97e8aa00bf4b119
    resource: repo://app/(dashboard)/schools/new/actions.ts
  - id: openwiki-source-b20398739f9d1bb1e83b20b2
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/batch-cards/page.tsx
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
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
  - id: openwiki-source-c0ad955c03733d7d70ef6ec6
    resource: repo://app/api/webhooks/clerk/route.ts
  - id: openwiki-source-624c50c8276ea1f31b187ca3
    resource: repo://docs/adr/ADR-005-demo-account-tenant-scoping.md
  - id: openwiki-source-852d3a9765c4d719dcd1ae2c
    resource: repo://docs/adr/ADR-006-platform-admin-and-school-registry.md
  - id: openwiki-source-77b021311c7cb4c8d8432fb2
    resource: repo://e2e/auth.spec.ts
  - id: openwiki-source-05f002e6c562443eaf0b089a
    resource: repo://lib/supabase/client.ts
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
  - id: openwiki-source-5daac74a025cc0c7c162bd20
    resource: repo://supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql
  - id: openwiki-source-ab3c62d5452f5df905bfc01d
    resource: repo://supabase/seeds/dev_profile_memberships.sql
  - id: openwiki-source-6ed4e46d555aa396c0204adb
    resource: repo://supabase/tests/README.md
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
  - id: openwiki-source-fe5bad314b3fc436410eb4b1
    resource: repo://tests/unit/user-access.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-13T09:51:35.844Z" }
---

# Tenant Isolation at Runtime — Scope Selection, the Empty-Read Fold and the Bounded Exceptions

Isolation has two halves. The boundary is Postgres RLS: which rows a caller may see is decided by policy, never by application code. The half this page owns is **selection** — how a signed-in caller is pointed at one school inside the set RLS already allows, why the query still carries `tenant_id` afterwards, when *not* to carry it, and where the two mechanisms get confused for each other.

Policy bodies, the `app_private` helpers and the per-table policy map live on [Data Model and RLS Policies](data-model-and-rls.md); the request path is [Next.js Routing and the Request Path](nextjs-routing-and-request-path.md). Three invariants frame everything below, all `[review]`-enforced in `RULES.md` §1: RLS is the boundary and UI hiding is usability (rule 1), a JS tenant check used as access control is a bug even when it returns the right answer (rule 2), and the service-role key must never reach client code (rule 3). None of the three fails `pnpm lint`, `pnpm exec tsc --noEmit`, or any test.

The rest of `RULES.md` §1 sits alongside them: viewer is server-denied on writes (rule 4), trainer DTOs are trimmed server-side (rule 5), and no raw Supabase error or internal id reaches the UI (rule 6). Rule 30 is the only rule that sanctions a widening of the boundary — and only through its own ADR; a platform admin lives behind it, bounded below.

## The membership primitive underneath

`app_private.can_access_tenant` is `exists` over `profile_tenant_memberships` for the *current, active* profile ([migration](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L380-L394)). It grants on **any** membership row and reads neither `is_default` nor `profiles.role`; role enters through `current_role()` in the write policies instead. Nothing in the schema constrains a profile to one membership — the only unique key is `(tenant_id, profile_id)` — so a second membership merges schools rather than making them switchable, and a caller with zero memberships does not learn that: `tenants`, `profile_tenant_memberships`, `batches` and every other tenant-scoped table answer with zero rows and no error, so the *tables* look empty rather than *inaccessible*.

## The two clients, and what a departure costs

`lib/supabase/server.ts` is the default and the only client an ordinary read or write may use. It carries the anon key plus the caller's Clerk session through the `accessToken` callback — invoked with no template argument, because `current_clerk_user_id()` needs only `auth.jwt() ->> 'sub'` and role, profile and memberships are looked up in the database ([`server.ts`](../../lib/supabase/server.ts#L21-L66)). The callback is re-invoked on expiry rather than being a static header, and it **throws** `NO_CLERK_TOKEN_MESSAGE` when `getToken()` returns `null`: RLS answers an anonymous query with zero rows *and no error*, which is indistinguishable from "this user has nothing". The throw lands in each contract's existing `catch` as `sync-failed` ([`getProfileSnapshot`](../../modules/tenancy/data/tenancy.ts#L136-L154)); [`tests/unit/supabase-server.test.ts`](../../tests/unit/supabase-server.test.ts#L99-L124) pins the throw and pins that `getToken` is called with no template argument. The browser twin, `useSupabaseClient` in `lib/supabase/client.ts`, repeats the same throw for the same reason and has no consumers yet.

`lib/supabase/service.ts` is the **escape hatch**: `createSupabaseServiceClient()` builds a client from `SUPABASE_SERVICE_ROLE_KEY` and **bypasses RLS entirely**. No policy evaluates, so the client's own `where` clauses are the only narrowing. Its header writes the contract — trusted server-to-server work with no Clerk session, server-only imports, never prefix the key `NEXT_PUBLIC_` ([`service.ts`](../../lib/supabase/service.ts#L4-L13)) — and it is honoured: the only production importer is [`modules/auth/data/provisioning.ts`](../../modules/auth/data/provisioning.ts#L18), reachable only through `/api/webhooks/clerk`, whose handler verifies Clerk's body signature with `verifyWebhook` before calling `upsertProfileFromClerkUser` or `deactivateProfileFromClerkUser` ([`route.ts`](../../app/api/webhooks/clerk/route.ts#L18-L39)). `eslint.config.mjs` encodes no rule, so a second importer is a review obligation, not a lint failure; the admin user-management layer states in its own header why it does *not* take the shortcut, which is what a legitimate exception looks like ([`users.ts`](../../modules/tenancy/data/users.ts#L1-L18)). What the webhook writes is on [User Provisioning and Membership](../workflows/user-provisioning-and-membership.md).

The service role also forfeits the "could not check" signal, and here that signal has teeth. `ensure_profile_tenant_membership` locks the profile, gates on an atomic *zero-membership* count, and may therefore set `is_default: true` ([function](../../supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql#L1-L29)); the admin UI's own client is RLS-scoped, so an empty membership list there means "none this admin can see" and `grantMembership` must write `false` ([`grantMembership`](../../modules/tenancy/data/users.ts#L277-L305)). The two writers disagree deliberately and the disagreement is load-bearing: "which school does this person land in" is `memberships.find(m => m.is_default) ?? memberships[0]`, so a second `is_default` row makes the answer depend on PostgREST row order ([`mapProfileRow`](../../modules/tenancy/data/tenancy.ts#L80-L99)). An insert copied from one layer to the other writes a second default and lands people in the wrong school with no error.

## The one legal JS filter

Rule 2 bans a JS tenant check **used as** access control. The failure mode is not a leak today but drift: a query written as if RLS did not exist keeps working when a policy is widened, and the reviewer of that policy has lost the reader who could see the consequence. The one sanctioned shape is a filter taken from a validated `TenantScope`:

```ts
scopeForCode(profile, code)   // → TenantScope | null, built ONLY from profile.tenants
supabase.from('batches').eq('tenant_id', scope.tenantId)   // selection, on top of RLS
```

[`modules/tenancy/domain/scope.ts`](../../modules/tenancy/domain/scope.ts#L37-L52) holds the validation and is deliberately pure — it reads `profile.tenants`, itself an RLS-scoped read of `profile_tenant_memberships`, and matches codes case-insensitively. A foreign or unknown code yields `null`, **never a fallback to "all schools"**; `defaultScope` is the only fallback and it is used for *redirects*, not in-place broadening. [`tests/unit/tenant-scope.test.ts`](../../tests/unit/tenant-scope.test.ts#L24-L31) pins membership-only construction, the default ordering and path round-tripping.

`tenant_id` never appears in `app/` code. Pages hand `scope.tenantId` to a module's `data/` function and the filter is written only in the query, under a comment naming it as selection, and the comment also names the two exceptions ([`getBatchesSnapshot`](../../modules/batches/data/batches.ts#L330-L345), [`getTenantRosterSnapshot`](../../modules/batches/data/learners.ts#L238-L285)). The roster is the one place the filter is mandatory rather than optional: it is the only scoped read with no unscoped caller.

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
A scope *can* be redundant and still be right. `getBatchesSnapshot(tenantId?)` and `getActivitySnapshot(limit, offset, tenantId?)` append the filter only when an id is passed; a read that legitimately spans the caller's schools passes none and is correct because a policy already narrowed the rows ([`batches.ts`](../../modules/batches/data/batches.ts#L331-L340), [`activity.ts`](../../modules/activity/data/activity.ts#L113-L124)). Exactly two screens omit it, each for a policy of its own: `/trainer` relies on `can_read_batch`'s trainer narrowing, `/overview` on `can_access_tenant`. `/overview` is the office screen that must not be scoped by path: it reads every school the caller belongs to and labels the groups from `profile.tenants` while the row set stays RLS's, `?school=` only narrows what has already been returned, and the single tenant id on that page goes to the activity feed alone, which carries no school name to label itself with ([`overview/page.tsx`](../../app/(dashboard)/overview/page.tsx#L1-L12), [feed query](../../app/(dashboard)/overview/page.tsx#L60-L70)).

## Composition, and what a missing scope means

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
`app/(dashboard)/tenant-scope.ts` is the composition point, not a new rule: it lives in `app/` because it joins `modules/auth` identity to `modules/tenancy` profile data and a module may not import another's `data/`. `resolveRouteScope` is `cache()`-wrapped so a layout and its page share one profile read per request, and it collapses the profile snapshot into a `RouteScope` verdict in which `unknown` stays distinct from `no-tenant-access`; a non-member gets the caller's `defaultScope` as a `fallback` for the link, not as a substitute scope ([`tenant-scope.ts`](../../app/(dashboard)/tenant-scope.ts#L39-L54)).

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
The segment layout turns each non-`ok` verdict into a rendered state instead of a 404, including a "couldn't verify" state for `unknown` ([`layout.tsx`](../../app/(dashboard)/t/[tenantCode]/layout.tsx#L24-L49)). Pages use `requireScope`, which returns `null` for any non-`ok` verdict — **a page with no scope has no tenant id to query with** and renders nothing beneath the layout. Security never rests on that `null`; it rests on RLS. Only the eight screens in `SCOPED_SECTIONS` may take a scope, which is why `/overview`, `/users` and `/trainer` are absent and why `/profile` and the `/schools` registry screens are too ([`scope.ts`](../../modules/tenancy/domain/scope.ts#L21-L33)); copying `requireScope` into an unscoped screen silently narrows a read that is meant to span schools. The unscoped legacy paths are covered separately: `redirectToDefaultScope` resolves the caller's own default from the same profile read and sends a bookmark or an old link to `/t/<code>/<section>`, returning only when there is no school to send them to ([`tenant-scope.ts`](../../app/(dashboard)/tenant-scope.ts#L80-L99), [`legacy-redirect.tsx`](../../app/(dashboard)/legacy-redirect.tsx#L15-L20)).

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
`requireScope` is also where signed-in trainers are redirected to `/trainer`, in the page path rather than the layout because a layout does not re-run on every navigation ([`tenant-scope.ts`](../../app/(dashboard)/tenant-scope.ts#L61-L72)); the trainer field trimming that redirect exists for is on [Next.js Routing and the Request Path](nextjs-routing-and-request-path.md).

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
Freshness beats re-use once identity can be forged by URL. Role authority is `profiles.role` through `resolveTrustedRole` ([`role.ts`](../../modules/auth/data/role.ts#L57-L67)), resolved again inside the write path — never `?role=`, which is a preview override ([`resolveDisplayRole`](../../modules/auth/data/role.ts#L78-L96)). [`t/[tenantCode]/actions.ts`](../../app/(dashboard)/t/[tenantCode]/actions.ts#L1-L17) re-resolves the school from the URL code **on the server** — no tenant id is ever read from the form — and records that both checks are "defence in depth and usability; the boundary is the `batches` UPDATE policy". On this path `unknown` returns `SAVE_FAILED` while `not-a-member` returns `DENIED`: a failure to check is not a refusal ([`actions.ts`](../../app/(dashboard)/t/[tenantCode]/actions.ts#L103-L109)). Everyone who passes is left to the policy, whose zero-row update surfaces as the single status `conflict-or-denied`, shared deliberately with a concurrent edit ([`setBatchRqmCode`](../../modules/batches/data/batches.ts#L386-L412)).

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
The other two write paths draw the same line at a coarser grain rather than copying the `SAVE_FAILED`/`DENIED` split: user creation returns `failed` for an unreadable profile, `unconfigured` when Supabase is absent, and `denied` only for an insufficient role ([`users/new/actions.ts`](../../app/(dashboard)/users/new/actions.ts#L54-L68)), and school creation turns the platform-admin RPC's three outcomes into `unconfigured`, `failed` and `denied` form states ([`schools/new/actions.ts`](../../app/(dashboard)/schools/new/actions.ts#L72-L82)). The rule to preserve when touching any of them is the ordering, not the vocabulary: an unverified check is never reported as a refusal.

## Two reach-arounds for role, both bounded

"Selection, never authorization" is not a licence to stop checking. Two paths do what RLS cannot, and neither one uses the service client.

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
**The unassigned-profile pool.** Administrators are admitted to `/users`, `/schools` and `/overview` by `resolveTrustedRole(profile.role) === 'admin'`, not by a policy ([`users/new/actions.ts`](../../app/(dashboard)/users/new/actions.ts#L60-L83), [`overview/page.tsx`](../../app/(dashboard)/overview/page.tsx#L44)). RLS keys permissions on `profiles.role` rather than on `can_access_tenant`, and the *pool* an admin may touch — profiles belonging to no school — is readable only because of that role. A promotion that half-applied (role written, membership insert failed) leaves the person able to read and re-role the pool with no school of their own; that is why `assignUserAccess` writes the role first, stops before the insert, and closes the window with a compensating `UPDATE` that says in its header that there is no transaction to roll back with and logs rather than returns when the restore itself fails ([`users.ts`](../../modules/tenancy/data/users.ts#L181-L221), [`grantMembership`](../../modules/tenancy/data/users.ts#L296-L316)).

The two statements also read a refusal differently, because PostgREST refuses them differently. A blocked `UPDATE` is not an error at all — the row stops matching the policy's `using` clause and zero rows come back — so `setTargetRole` `.select('id')`s the result and treats an empty array as `denied` ([`setTargetRole`](../../modules/tenancy/data/users.ts#L246-L268)); the membership INSERT is gated by `with check`, which *does* raise, so the shared `writeFailureSnapshot` maps SQLSTATE `42501` to `denied` and everything else to `sync-failed` ([`writeFailureSnapshot`](../../modules/tenancy/data/users.ts#L168-L180)). Reading either one the other way is silent: an empty result taken as success reports a role nobody set.

<!-- openwiki: broken internal link [../architecture/data-model-and-rls.md#the-migration-ledger] heading anchor "the-migration-ledger" does not exist in "../architecture/data-model-and-rls.md". Fix the href or restore the target, then delete this comment. -->
Who may be assigned is narrower than "someone an admin can see", and the lookup has to agree. `findUserByEmail` ILIKEs the escaped address and then re-checks exact equality, because PostgREST rewrites `*` to `%` before Postgres sees the escape — without the re-check the first row would be *somebody else's* and the grant would land on them ([`findUserByEmail`](../../modules/tenancy/data/users.ts#L150-L174)). The checked-in hardening migration then replaces the read, update and insert policies this depends on with `security definer` helpers, so a target must be active, not a platform admin, and the caller an admin of *every* school the target belongs to ([migration](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L218-L297)). It is **not applied**, so on today's database the pool is still "no membership I can see" and the two failure readings above are the only signal that a refusal happened ([ledger](../architecture/data-model-and-rls.md#the-migration-ledger)).

**Platform admin — the bounded exception.** `public.platform_admins` is a separate table with RLS enabled and **no policy at all**, so every operation is denied for `authenticated` and the role cannot be self-granted through any application path; the deny comes from RLS-with-no-policies, not from withheld grants, which is why the linter's `rls_enabled_no_policy` finding is the design ([migration](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql#L65-L90)). The app learns the answer through `public.current_user_is_platform_admin()`, a `security definer` function returning only a boolean about the *caller* ([functions](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql#L94-L122), [ADR-006](../../docs/adr/ADR-006-platform-admin-and-school-registry.md#L86-L98)) — the registry is its only reach, and adding `is_platform_admin()` to a compliance table needs its own ADR (rule 30).

Three properties keep the carve-out from becoming god-mode, and each has a mechanism rather than a promise:

- **The reach is enumerated.** No policy grants `batches`, `learners`, `documents`, `lamr_*` or `activity_log`; `grep is_platform_admin` over the migrations should match only the registry tables, `profile_tenant_memberships` and unassigned `profiles`. The seating policy carries two predicates — the operator may not seat *itself*, and only into a tenant with no members — because `can_access_tenant` resolves purely from memberships, so an operator who could insert `(any tenant, own profile_id)` would hand itself every compliance table in one statement ([policy](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql#L294-L337), [ADR-006](../../docs/adr/ADR-006-platform-admin-and-school-registry.md#L107-L123)).
- **The write is still RLS.** `create_school` is `security invoker`, so atomicity is bought without moving the boundary; a non-operator gets a policy violation, not a privilege ([function](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql#L376-L437), [ADR-006 P6](../../docs/adr/ADR-006-platform-admin-and-school-registry.md#L145-L156)). [`createSchool`](../../modules/tenancy/data/schools.ts#L123-L169) maps `42501` to `denied`, `23505` to `duplicate-code` and a null return to `sync-failed`, because a function that "returns uuid" and returns nothing must never read as success.
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
- **An unresolved answer shows the smaller surface.** Only a literal `true` from the RPC counts; `sync-failed` and `unconfigured` keep the smaller surface and keep the route's own distinct screens ([`platform.ts`](../../modules/tenancy/data/platform.ts#L26-L48)). The route tells the two apart ([`schools/new/actions.ts`](../../app/(dashboard)/schools/new/actions.ts#L72-L82)) while the layout only needs a boolean, through the `isPlatformAdmin()` convenience where hiding a row is the right degradation ([`platform.ts`](../../modules/tenancy/data/platform.ts#L55-L66), [`layout.tsx`](../../app/(dashboard)/layout.tsx#L20-L27)). A platform admin is a member of *nothing*, so `/overview` sends it on to `<NoTenantAccessState>` rather than pretending it has schools ([`overview/page.tsx`](../../app/(dashboard)/overview/page.tsx#L48)).

## Scoping is not "may this person read anything at all"

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
On the RLS-scoped client a legitimate empty result and a membership-less caller look identical, so the tenant-access verdict is folded into every scoped snapshot — `withTenantAccess` rewrites **only** an `ok` snapshot to `no-tenant-access` and lets `sync-failed` and `unconfigured` through untouched, because the tidier story would otherwise hide a real error ([`access.ts`](../../modules/tenancy/domain/access.ts#L38-L57), pinned in [`tenant-access.test.ts`](../../tests/unit/tenant-access.test.ts#L1-L12)). Every screen in `SCOPED_SECTIONS` funnels its snapshot through the fold before rendering, and the verdict reaches the fold by the shortest route the page already has: six of them (dashboard, batch-cards, table-view, documents, analytics, activity-log) call `tenantAccessOf(profile)` on the `requireScope` result ([`table-view/page.tsx`](../../app/(dashboard)/t/[tenantCode]/(sections)/table-view/page.tsx#L28-L33)), while billing and report, which fetch the profile anyway for the trainer redirect, call `deriveTenantAccess` on that snapshot ([`report/page.tsx`](../../app/(dashboard)/t/[tenantCode]/(sections)/report/page.tsx#L60-L65)). The verdict is derived, not read: `not-found` maps to `none` and both failure statuses map to `unknown`, so "we could not check" is never rendered as a fact ([`deriveTenantAccess`](../../modules/tenancy/data/tenancy.ts#L167-L178)). `resolveTenantAccess()` in [`tenant-access.ts`](../../app/(dashboard)/tenant-access.ts#L22-L36) is the third door and today has no caller — the screens that need the verdict already hold the facts it would re-fetch.

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
The fold is a *sentence about the empty state*, not a gate. `requireScope` already returns `null` for a caller with no memberships — `resolveRouteScope` collapses an empty tenant list into `no-tenant-access` before any page runs ([`tenant-scope.ts`](../../app/(dashboard)/tenant-scope.ts#L46-L53)). What the fold therefore buys is that a snapshot's own status, not a re-derived guess, decides which of the two empty sentences a screen is allowed to say. The compact form is the standard one: test `sync-failed` first, then `no-tenant-access`, then empty ([`table-view/page.tsx`](../../app/(dashboard)/t/[tenantCode]/(sections)/table-view/page.tsx#L39-L55), [`report/page.tsx`](../../app/(dashboard)/t/[tenantCode]/(sections)/report/page.tsx#L73-L91)). The dashboard guard is the exception and inverts the first two deliberately: `?state=denied` first, then a failure **only while it left zero rows showing**, then no-tenant-access, then empty — a failure that still produced rows keeps the screen and shows the banner instead of replacing it ([`guardState`](../../app/(dashboard)/t/[tenantCode]/dashboard/page.tsx#L141-L163)). Putting "empty" before "failed" anywhere swaps a broken read for a plausible, wrong explanation.

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
Two leaks survive the fold by construction. The report page's roster read is fetched outside it and its failure travels as a separate `rosterFailed` flag into the view ([`report/page.tsx`](../../app/(dashboard)/t/[tenantCode]/(sections)/report/page.tsx#L66-L72), [`ReportView` call](../../app/(dashboard)/t/[tenantCode]/(sections)/report/page.tsx#L96)). And the dashboard teaches the trap the other way round: despite a render-side redirect, a trainer who requests a scoped URL directly gets the page's own layout, not `/trainer`, because the layout rendered `children` before the page's `redirect` fired ([`dashboard/page.tsx`](../../app/(dashboard)/t/[tenantCode]/dashboard/page.tsx#L74-L78)).

## The leak classes a reviewer looks for

Each of these compiles, lints and passes the suite; none fails on its own:

- **A tenant filter copied out of a `data/` function into a route.** Harmless while the policy holds; the moment a policy widens, two spellings of the filter exist and neither is authoritative.
- **A service client in a page.** The page now reads across every school in the database, so a missing `tenant_id` filter becomes a cross-school read with no policy to catch it, and an empty membership list stops meaning "could not check".
- **A membership check re-implemented in JS** ("is the code in `profile.tenants`?") instead of `scopeForCode`, so case-folding and the never-broaden rule get re-derived per route and diverge.
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
- **A vendor value trusted as identity in a place `data/` would have narrowed it.** The report view takes `resolved.profile.tenants` from the page-level read and hands it straight to `ReportView` with no filter of its own ([`report/page.tsx`](../../app/(dashboard)/t/[tenantCode]/(sections)/report/page.tsx#L96)) — correct today only because the layout already gated the segment.
- **`is_default` written `true` on a path with an RLS-scoped view of memberships** — the symptom is a silent wrong-school landing, not an error.
- **A lookup trusted without an exact-match check.** `findUserByEmail` mirrors what the escaping cannot cover, and the residue is exactly where PostgREST performs its own rewrite; deleting the re-check turns "no match" into "the wrong person was granted access", which nobody sees until the wrong account signs in.
- **A resolved-empty array instead of a `push`.** `mapProfileRow`'s `.map().filter()` discards a membership whose joined `tenants` row RLS hides and keeps the rest, so one filtered read cannot widen a caller — a hand-rolled `map` there would break that with no type change ([`tenancy.ts`](../../modules/tenancy/data/tenancy.ts#L80-L87)).

## The demo account is not a super-tenant

ADR-005 exists because RLS correctly returns zero rows to a user nobody assigned. Its answer was one seeded membership for the demo credential, scoped to one school, and its own text warns against the obvious successor — a multi-membership demo account makes isolation untestable, because `can_access_tenant` grants on **any** membership and never consults `is_default` ([ADR-005](../../docs/adr/ADR-005-demo-account-tenant-scoping.md#L31-L49)). A *super*-tenant would be something else again: an account that bypasses membership rather than merely holding all of it, which no one — platform admin included — does. The seed is the source of grants; the URL is the only thing that narrows them.

**ADR-005's one-membership premise no longer holds, and the conclusion survives without it.** The grant block is an unconditional delete-then-insert scoped to three Clerk ids, so a re-run converges rather than accumulates, and the header says so up front ([seed](../../supabase/seeds/dev_profile_memberships.sql#L85-L108)). The seed as written keeps ADR-005 §1 exactly — demo holds AKB only ([seed](../../supabase/seeds/dev_profile_memberships.sql#L112-L121)) — but the dev database does not: the developer account keeps AKB + J3ED + NEN, recorded as an open deviation against PR #174 ([deviation](../../supabase/seeds/dev_profile_memberships.sql#L167-L176)).

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
The premise is not merely untidy there; it is live on one account, and `can_access_tenant` is unchanged, so that account still sees three schools merged into one unscoped list. What the decision buys at runtime is not "the account sees one school" — it is that the *scoped* path exists and is what demo is tested through, and the mechanism is the URL scope plus the per-school filter, not the membership count. Its "five seeded batches, one visible" assertion therefore only means anything on `/t/akb/dashboard`, and only on the `ok` path: any non-`ok` snapshot renders empty, because `selectBatchesForDisplay` substitutes no mock data ([`batches.ts`](../../modules/batches/data/batches.ts#L310-L314), [`dashboard/page.tsx`](../../app/(dashboard)/t/[tenantCode]/dashboard/page.tsx#L83-L84)).

## Extending safely

- **Adding a tenant-scoped read:** enable RLS, write the policy through an `app_private` helper, then ask whether your pre-filter does the policy's job. Take the school from the URL when the screen is per-school; omit it only when a policy already narrows the rows, and name that policy in the query's comment.
- **Adding a scoped screen:** live under `/t/[tenantCode]`, call `requireScope` — never `resolveRouteScope` directly, or you drop the trainer redirect — and add the section to `SCOPED_SECTIONS` before writing the query; a screen that reads every school under one school's name was audit I1.
- **Needing the service role:** first check the caller really has no session to scope by, then re-derive the meaning of every empty result the code inspects, and finally write the departure into the file's header.
- **Widening the platform admin:** give the new surface its own ADR before adding `is_platform_admin()` to a compliance policy, and re-check that both seating predicates survive any edit to the membership read policy — the "no members yet" guard is only correct because the operator can see every membership row.
- **Proving any of it:** the unit suite pins the JS half only — scope construction, the no-token throw, `resolveTrustedRole`, the access fold. The user-administration write half has no test beyond `escapeLikePattern`, and the isolation case itself (two users, two schools, real Supabase, no mocks) still does not exist in the PR path: `tests/` holds only `unit/`, and `e2e/` holds a single unauthenticated sign-in spec with no `tenantCode` segment. The closest real execution is `supabase/tests/`, whose hardening file drives the actual policies through `set local role authenticated` — but it runs by hand against a throwaway local database and is not wired into CI. Standing anything else up needs rule 36's `[deny]` permission even for the `select`s, since there is one hosted project and no staging. Treat a migration as intent and an executed read as the only proof the chain is wired. [Verification and Test Strategy](../operations/verification-and-test-strategy.md) owns the gap.
