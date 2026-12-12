---
type: module
title<|place_holder_mm_span_0442|>: tenancy
title: Tenancy — Membership, Tenant Scope and the School Registry
description: Why tenancy's membership fact never reaches a screen directly but as a verdict folded in the route, how the scope resolver turns a URL code into one of the caller's schools, and how member and school administration write through RLS onto the hardened profile policies.
tags: [tenancy, membership, tenant-scope, platform-admin, school-registry, rls, domain-layer, module-boundary]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-12T12:02:17.805Z
sources:
  - id: openwiki-source-d5b285e555b6625fe0efdaa2
    resource: repo://app/(dashboard)/dashboard/page.tsx
  - id: openwiki-source-1f0a12ecb6e407c4e68e28d8
    resource: repo://app/(dashboard)/layout.tsx
  - id: openwiki-source-a8f82cfd8b3b550b92770944
    resource: repo://app/(dashboard)/legacy-redirect.tsx
  - id: openwiki-source-c6dae8084d42ad61957f6c24
    resource: repo://app/(dashboard)/overview/page.tsx
  - id: openwiki-source-0555213af97e8aa00bf4b119
    resource: repo://app/(dashboard)/schools/new/actions.ts
  - id: openwiki-source-75140e138296a68cc258200e
    resource: repo://app/(dashboard)/schools/new/page.tsx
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
  - id: openwiki-source-6e6cc525e98e274ad6c10b29
    resource: repo://app/(dashboard)/users/new/actions.ts
  - id: openwiki-source-c03196c12ed34c5537bd329f
    resource: repo://app/(dashboard)/users/new/page.tsx
  - id: openwiki-source-a2371d6362e5db4bc834ad03
    resource: repo://CLAUDE.md
  - id: openwiki-source-852d3a9765c4d719dcd1ae2c
    resource: repo://docs/adr/ADR-006-platform-admin-and-school-registry.md
  - id: openwiki-source-2c2bee480a0d8469c64bf3d6
    resource: repo://docs/security/VERIFICATION_REPORT.md
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-fa1460427741e716baf8631a
    resource: repo://modules/batches/data/batches.ts
  - id: openwiki-source-7cb0b5f9c6ed9ed4128872a0
    resource: repo://modules/shell/ui/Sidebar.tsx
  - id: openwiki-source-a73ad3d1378cdffc9904678c
    resource: repo://modules/shell/ui/Topbar.tsx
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
  - id: openwiki-source-5be4fd1a47d9a6f2741928aa
    resource: repo://modules/tenancy/domain/profile.ts
  - id: openwiki-source-6a8e8eb585b473f51007f9ea
    resource: repo://modules/tenancy/domain/schoolDraft.ts
  - id: openwiki-source-b5e9a80328ba1dcd462db5c3
    resource: repo://modules/tenancy/domain/scope.ts
  - id: openwiki-source-d3e84a9ace1c1da681c2a858
    resource: repo://modules/tenancy/domain/userAccess.ts
  - id: openwiki-source-8e7d5d9b6492b85170c2d1cd
    resource: repo://modules/tenancy/ui/CreateUserForm.tsx
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-fc8bca54fd802af39662de6c
    resource: repo://supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql
  - id: openwiki-source-13117a840913dd27670d0422
    resource: repo://supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql
  - id: openwiki-source-5daac74a025cc0c7c162bd20
    resource: repo://supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql
  - id: openwiki-source-acb73c82b90d7c0325351e5f
    resource: repo://supabase/migrations/README.md
  - id: openwiki-source-31f7f51a25516927ce196213
    resource: repo://supabase/rollbacks/20261117120000_harden_profile_and_membership_policies.rollback.sql
  - id: openwiki-source-c60dfc38cf2db74c9a788a69
    resource: repo://supabase/tests/profile_membership_concurrency.test.sh
  - id: openwiki-source-ed98be7f7e2df3acabd22362
    resource: repo://supabase/tests/profile_membership_hardening.test.sql
  - id: openwiki-source-b602958ed9a6de9282d8520d
    resource: repo://tests/unit/school-draft.test.ts
  - id: openwiki-source-0fd3605db2590862922583b6
    resource: repo://tests/unit/tenant-access.test.ts
  - id: openwiki-source-15e8a5a27099d775d1c019e1
    resource: repo://tests/unit/tenant-scope.test.ts
  - id: openwiki-source-fe5bad314b3fc436410eb4b1
    resource: repo://tests/unit/user-access.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-12T12:02:17.805Z" }
---

# Tenancy — Membership, Tenant Scope and the School Registry

`modules/tenancy` owns FR-02 and answers three questions no entity contract can answer for itself: *does this person belong to a school at all*, *which school is this screen about*, and *is this person the operator who provisions schools*. Where two *of those* answers become a permission is not here — that is Postgres RLS. This module supplies the verdict, the selection layer and the write paths above it; see [Tenant Isolation and RLS](../architecture/tenant-isolation-and-rls.md) for the boundary.

Three rules frame everything below. Rules 1 and 2 put authorization in Postgres and allow a `tenant_id = scope.tenantId` filter only as scope *selection*; rule 30 is the ADR-006 boundary that keeps the platform admin inside the school registry (ADR-006 P3) and names the exact reach, plus the two things that need a new ADR — reaching a compliance table, and self-seating into a tenant. All three are cited by number because none is enforced by a runner; rule 30 is stated in [`RULES.md` §7 rule 30](../../RULES.md#L100-L113), not merely implied by an ADR.

One migration sits under the whole member-administration half of this page and is **written but not applied**: [`20261117120000_harden_profile_and_membership_policies.sql`](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql) ([ledger entry](../../supabase/migrations/README.md#L132), owner approval needed per rule 36). Read the code below as "correct both before and after", because `users.ts` is written that way on purpose — except where it explicitly says to switch once the migration is live. What changes underneath it is the shape of the `profiles` policies, and the hardening narrows them a long way; the [data model page](../architecture/data-model-and-rls.md) carries the policy text.

## What crosses the module boundary, and why the split is `domain/` vs `data/`

The membership fact does not stay inside tenancy. Every entity contract folds it, and rule 8 (lint-enforced by the per-`data` `import/no-restricted-paths` zones in `eslint.config.mjs`) makes another module's `data/` private. So the module publishes exactly two things across its boundary, both from `domain/` and both I/O-free (rule 14):

- **The verdict**, `domain/access.ts` — the `TenantAccess` union, `tenantAccessOf(profile)`, `withTenantAccess(snapshot, access)`, and the `no-tenant-access` snapshot member that replaces the empty-state message every screen would otherwise show.
- **The scope type and its helpers**, `domain/scope.ts` — `TenantScope` is handed to `getBatchesSnapshot`-style readers, which add `tenant_id` on top of RLS.

Nothing in `data/` crosses the boundary; every consumer of `tenancy.data` is a route. The profile read `getProfileSnapshot` is reached from `app/(dashboard)/layout.tsx`, `tenant-scope.ts`, `tenant-access.ts`, `/users/new`, `/schools/new` and `/profile`; `getPlatformAdminSnapshot` from the layout, `/schools/new` and `t/[tenantCode]/actions.ts`; the two write files, `data/users.ts` and `data/schools.ts`, from their Server Actions in `app/(dashboard)/{users,schools}/new/actions.ts`. Both actions live in `app/` rather than in the module. `users/new` structurally must (it joins tenancy to auth's Clerk identity and invitations, which the module may not import); `schools/new` could have lived in the module and stays in `app/` by convention, so "what can this app write" has one place to look.

Two exports are dead ends worth knowing before grepping for callers. `profile.ts`'s `hasTenantMembership` has no caller: the membership question is asked through `tenantAccessOf`, and scope selection reads `profile.tenants` directly. `scope.ts`'s `isScopedSection` has no caller either — the guarantee comes from the `ScopedSection` type at each call site, not a runtime check.

## The verdict, and the fold

`domain/access.ts` names the difference between "this table is empty" and "this caller is attached to no tenant". Every tenant-scoped table reports the second as a *successful empty read*, so without the verdict a fully-provisioned-looking "No batches — import one" is offered to someone who cannot perform it. `TenantAccess` is `granted` | `none` | `unknown`, documented in the module with the rule that `unknown` must never be rendered as `none`.

The verdict has two derivation points, and only one of them can be used where a bare `Profile` is already in hand:

- `tenantAccessOf(profile)` is the pure `domain/` rule under `granted`/`none`; `deriveTenantAccess(snapshot)` in `data/tenancy.ts` is the wrapper that also maps `not-found` → `none` (a signed-in person with no profile row has no membership either way) and `sync-failed`/`unconfigured` → `unknown`.
- `deriveTenantAccess` lives in `data/`, so it is reachable only from `app/` (rules 8 and 14) and only with a snapshot. Routes holding just a `Profile` call `tenantAccessOf`; `/billing` and `/report` hold the snapshot itself and call `deriveTenantAccess`.

`withTenantAccess` then replaces **only** an `ok` snapshot. `sync-failed` and `unconfigured` pass through untouched and `unknown` changes nothing, because "you belong to no school" is a tidier story than "the fetch broke" and a fold that rewrote failures would bury a real error behind a plausible one. `tests/unit/tenant-access.test.ts` pins exactly those two decisions.

Where the fold actually appears is worth stating plainly, because it is the opposite of most callers: the seven pages under `/t/<code>` that render batch data — dashboard, batch-cards, table-view, documents, analytics, report and activity-log — reach `requireScope()`, get a non-null result (which already implies at least one membership), and fold before rendering. On that path the verdict is therefore almost always `granted`, and the `no-tenant-access` branch is in practice the layout's job, not the fold's. `/billing` and `/report` are the exception, and the only two live users of `deriveTenantAccess` from a snapshot: they already hold a profile snapshot for their trainer redirect, and `report` folds with `tenantAccessOf` while `billing` derives. Either way neither fetches the profile twice.

`app/(dashboard)/tenant-access.ts` wraps `getAuthUserId` and `deriveTenantAccess` in the same shape, returning `unknown` when the Clerk id cannot be read rather than `none` — but **nothing currently renders through `resolveTenantAccess`**, so it is unused, and a route that wanted the verdict without a profile would have to fetch the snapshot itself. Nothing about the fold decides visibility; it only chooses which empty state to render.

## Which school a screen is about

Tenant context lives in the URL path segment (`/t/<code>/<section>`) — a locked domain fact in `RULES.md`, because before it existed every office screen read every school the caller belonged to and a multi-school user saw three schools' batches summed under one school's name (audit I1, recorded in the module header).

`scopeForCode(profile, code)` builds a `TenantScope` only from `profile.tenants`, itself an RLS-scoped read of `profile_tenant_memberships`. An unknown *or foreign* code therefore yields `null`, never a scope. Code matching is case-insensitive on both sides — the wanted code is lowercased and each membership's `code` is lowercased per comparison, so `/t/akb` finds `AKB` — and `scopedPath` lowercases on the way out, so a link and its match always agree.

`defaultScope` takes the `is_default` membership, falls back to the first, and returns `null` with none. ADR-005's one-membership-per-profile decision is what makes the fallback resolve to the single row (the request-time path is in [Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md)); the fallback is also what lets a member-grant written with `is_default: false` still land a single-school person in their school.

`SCOPED_SECTIONS` is the single list of code that lives under `/t/<code>`, and it is a compile-time anchor rather than a mirror of the directory tree: `ScopedSection` is derived from it, the Sidebar's workspace rows and `Topbar`'s activity-log link both go through `scopedPath` with a `ScopedSection` (Topbar falls back to the unscoped `/activity-log`, which redirects), and `legacyRoute(section)` types each old unscoped route's target. `/overview` is deliberately *not* in the list: it is the one office screen that reads every school the caller belongs to and groups figures by school — that is why the page also carries `admin` on `profiles.role` and redirects anyone else to `/dashboard`. A section added outside the list is reachable but unscoped — it inherits no legacy redirect and appears in no nav row.

Note the capitalization round trip that `SCOPED_SECTIONS`, `legacyRoute` and the shell share: `scopedPath` lowercases the code, `parseScopedPath` does not, so the Sidebar compares `scoped.code.toLowerCase()` against each membership's code. A consumer that compared the parsed code directly would miss `/t/akb` for a stored `AKB`, and both values agree only because the comparison normalizes one side.

`parseScopedPath` is the read side of the same rule: the Sidebar resolves the active school from it and the Topbar the activity-log link. It accepts a bare `/t/<code>` and defaults the section to `dashboard`, which is what makes the segment root a valid landing.

Composition stays in `app/(dashboard)/tenant-scope.ts` because it joins `modules/auth` identity to this module's profile read. `resolveRouteScope` is `cache()`-wrapped so a request pays one profile read, and it has three callers: the `/t/[tenantCode]` layout, which renders each non-`ok` state (the four arms and `requireScope()` are documented in [Next.js Routing and the Request Path](../architecture/nextjs-routing-and-request-path.md)), and `layout.tsx`'s "Go to <school>" link on the `not-a-member` arm — the *only* consumer of `fallback` — plus the segment's `actions.ts`. `redirectToDefaultScope` is the only thing that forwards to a default, and only for a legacy unscoped path. A foreign code therefore yields `not-a-member` with a `fallback` scope used for one link, **never an all-schools scope**.

`tenant-scope.ts` also exports `getSignedInProfile`, `cache()`-wrapped and reused wherever a route needs the signed-in profile: `/dashboard` (its role-based landing) and `/overview`. `requireScope` additionally sends a trainer to `/trainer` from inside the page path rather than the layout, because a layout does not re-run on navigation.

## The profile snapshot and its four states

`getProfileSnapshot(clerkUserId)` takes the Clerk id as a parameter rather than resolving it, because the `profiles` SELECT policies admit "own or same-tenant" rows and so need an explicit filter — and the resolver lives in `modules/auth/data`, which this module may not import. Routes reach it directly (`layout.tsx`, `/profile`, `/users/new`, `/schools/new`'s neighbours, `/billing`, `/report`) or through `tenant-scope.ts`. The join to `profile_tenant_memberships(is_default, tenants(*))` is what makes one read serve both the review path and the scope; it is `cache()`-wrapped so a request pays one read however many callers ask.

Its snapshot is the standard union plus one: `ok`, `not-found` (authenticated but not yet provisioned — the `user.created` webhook usually beats the request), `sync-failed`, `unconfigured`. `not-found` is kept distinct from `sync-failed` because both are "no access yet", not errors.

`mapProfileRow` carries the conventions the rest of the codebase depends on: `DB_TO_UI_ROLE` is a total map (a new `profile_role` variant fails compilation until its UI treatment is chosen, per rule 18), and tenant registry fields fall back to `''` rather than `null` so consumers need no null check. `defaultTenantId` resolves the `is_default` membership and falls back to `memberships[0]`. `Profile` reuses the same `UserRole` the auth module resolves against, so there is one role vocabulary and `profiles.role` stays the only authority.

## Member administration

`/users/new` is gated on `resolveTrustedRole` and never `resolveRouteRole`, whose `?role=` override would let a non-admin preview the screen into existence — and this gate is load-bearing rather than cosmetic, because the Clerk-invitation branch of the write has no RLS beneath it. The page renders an honest state for a signed-in non-admin and for an admin who belongs to no school (nothing to grant, so every path would end in a denial).

`data/users.ts` is the write half: set a person's role and grant them a school. `ASSIGNABLE_ROLES` in `domain/userAccess.ts` is deliberately narrower than `UserRole` — the UI-only `'owner'` has no enum value, so offering it would build a write Postgres rejects. `validateUserAccessDraft` takes `allowedTenantIds` as an argument so a submitted school outside the admin's own generates "Choose a school you have access to" instead of a bare RLS denial. Validation is a usability contract throughout; the Server Action's admin check is defence in depth, load-bearing only on the invitation branch. The action and that flow are walked through in [User Provisioning and Membership](../workflows/user-provisioning-and-membership.md).

The module header is explicit that every statement here goes through `createSupabaseServerClient()` — the anon-key client carrying the caller's Clerk token — so the caller's own grant set decides everything, and the service-role client is reserved for the webhook. That is only meaningful because the policy work underneath is real; before it, a subquery inside a policy ran as the caller and "this person has no membership" silently meant "no membership I can see", so every person in another school — and the platform admin, who has no school by design — read as unassigned and was editable by any admin. The three parts of the fix that matter to this page are below: the definer helpers, the column grants, and the checked predicates.

`findUserByEmail` is where an access bug would be quietest, since `assignUserAccess` changes the role of whatever row comes back. Three defenses stack in one function: `escapeLikePattern` escapes `\`, `%` and `_` for the `ILIKE` ([backslash first, or it escapes its own output](../../modules/tenancy/data/users.ts#L56-L58); `_` is a legal character in real addresses and matches any single character); a comment records that PostgREST rewrites `*` before Postgres could escape it; and an [exact normalized-equality re-check](../../modules/tenancy/data/users.ts#L175-L184) turns any residue into `not-registered`, which falls through to the invitation path rather than granting the wrong person. `not-registered` stays ambiguous by design — distinguishing "nobody has that address" from "they belong to another school" would leak other tenants' membership, and the `duplicate` banner is worded so that both cases are true. The hardening widens what lands in that bucket rather than narrowing it: someone who belongs only to another school, and a platform admin, are both invisible to a school admin's lookup.

`assignUserAccess` runs the role UPDATE **before** the membership INSERT — the safer half to stop after — and treats zero updated rows as `denied`, because an RLS-blocked UPDATE is not an error in PostgREST (the policy's `using` clause simply excludes the row; `setTargetRole` selects the updated id for exactly this reason, and `writeFailureSnapshot` maps the `42501` from a blocked `with check` to the same `denied`). Two other narrowings belong to the write: the role UPDATE also fills `full_name` **only into a blank** ([`fullNamePatch`](../../modules/tenancy/data/users.ts#L236-L243); an admin's typing never overwrites the name the person set on their own Clerk account), and a target already in the school short-circuits with `alreadyMember: true` — the role still changes, no redundant membership row is attempted.

On INSERT failure it compensates with a [best-effort `restorePriorRole`](../../modules/tenancy/data/users.ts#L208-L224), since the admin branch of the profile policies — in `20260904120000` and again in `20261117120000` — is keyed on `current_role() = 'admin'` and the unassigned-pool policy matches profiles belonging to no tenant: a half-applied promotion could read and set roles across the whole unassigned pool. This is compensation, not a transaction (PostgREST exposes none; real atomicity would take a `security invoker` function, as `create_school` does), and a failed restore leaves the state as it would have been, logged. The restore is reachable only for a target the caller was already allowed to change, so the same update predicate still matches and the restore lands. `writeFailureSnapshot` draws the `42501` → `denied` line once for both statements so neither can report a refusal as a broken connection.

**Rewritten predicates, and what they cost.** The three helpers that make this decidable — `profile_has_any_membership`, `profile_is_platform_admin`, `caller_is_admin_over_all_schools_of` — are `security definer` with boolean answers only, so a policy subquery sees every row instead of the caller's visible subset. The update policy then requires "not a platform admin" plus "every school of theirs is a school of mine" ([`using` and `with check` repeated verbatim](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L228-L252)), and the membership INSERT requires the person be active, not a platform admin, and have [no membership anywhere](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L283-L294). Because a role is still global (F-03, not fixed), an admin can now change a person **only when every school that person belongs to is one the caller belongs to** — so **a school admin can no longer add someone who already works at another school**; that is a platform-operator step until per-school roles exist. The same globality is why the `Insert` policy says "no school anywhere" rather than "not already in mine": otherwise school A could add a member of school B, and B's admin would lose the right to edit them. A side effect of repeating `using` in `with check` is that an unassigned person cannot be deactivated until they have a school.

The update is also restricted in *columns*: migration `20261117120000` revokes the table-wide UPDATE grant and [grants only `role`, `is_active` and `full_name`](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L186-L190), so `email` and the `clerk_user_id` login link are unreachable from this client — F-01's real payload — and a trigger backstops the two identity columns for the day someone re-runs a table-wide grant.

The INSERT always writes `is_default: false`. `user.tenantIds` comes from that same RLS-scoped join, so an admin of school A used to see an *empty* membership list for someone at school B; after the migration the insert policy itself guarantees "no other school", so `is_default` is no longer load-bearing for correctness, but `false` is still safe on both sides of it and the [code comment says so, with the switch to `true` deferred to the migration going live](../../modules/tenancy/data/users.ts#L272-L288). Nothing in the schema forbids a second default, and `mapProfileRow` picks the flagged row first, so a wrong flag turns landing into row order. The partial unique index `profile_tenant_memberships_one_default_per_profile` and an [AFTER INSERT trigger, `serialize_first_membership`](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L444-L477), close that in the migration — including the case the index cannot catch, two admins adding the same unassigned person at once with `false` on both. The trigger runs only for the `authenticated` role (no `is_default` involvement, so `false` and `true` are both fine there), locks the profile row, and raises `42501`, which arrives as `denied`.

The only writer of `true` is the invitation path: [`ensure_profile_tenant_membership`](../../supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql#L1-L32) inserts `is_default = true` under a `for update` lock on the profile, is `security invoker` but granted to `service_role` only, and skips the insert when the profile already has any membership. That is why `assignUserAccess` writing `false` never contends with it over a landing default — the two paths never both insert.

## The platform-admin axis

A platform admin is an operator outside every tenant who provisions schools the way TESDA issues T2MIS/BSRS accounts (ADR-006 P1, superseding FR-02's "Super Admin is not implemented").

It is a separate table, `public.platform_admins`, never a fifth `profile_role` (P2): `profile_role` is a tenant-scoped vocabulary every policy switches on, and platform admin is a different axis — not "a bigger admin", which is also why `/schools/new` is gated on neither `resolveTrustedRole` nor `resolveRouteRole`. The table has RLS enabled and **no policy at all**, so no authenticated statement can read or write it and the role cannot be self-granted through any application path; the deny comes from RLS-with-no-policies, not from withheld grants, which Supabase's default privileges would supply anyway. The Supabase linter's `rls_enabled_no_policy` finding is the design — any policy here is a way in. Conferring the role is a statement against the project directly (rule 36), so "who can create schools" is answered by the table, not the migrations.

The RPC exists because `public.platform_admins` is unreadable through the anon client: there is no SELECT the application could issue itself. So the app asks through `public.current_user_is_platform_admin()`, a `security definer` wrapper over the `app_private` helper that joins `platform_admins` to an **active** profile — deactivating a profile silently revokes the role. It returns only the caller's boolean, never the membership list, so asking leaks nothing; the helper itself is `stable`, which is what lets the registry policies call it from `using` clauses.

That wrapper is not a gate on *other* people's rows, though. The hardening's own [`profile_is_platform_admin(target_profile_id)`](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L97-L107) is a second, separate helper that takes an id, and is [deliberately **not** filtered on `is_active`](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L95-L96): a deactivated platform admin must stay out of every school-admin path, so an inactive one is both excluded from the unassigned pool the admin read policy shows and left unchangeable. Both INSERT policies also call it, so an operator cannot seat another platform admin into a school.

`getPlatformAdminSnapshot` wraps that RPC in `cache()` and reads `data === true` — a false on an unexpected shape shows the smaller surface. `isPlatformAdmin` collapses every failure to `false` for callers where a failed check should *hide* a link: the dashboard layout, which runs the check in `Promise.all` with the profile read and hands the boolean to the Sidebar's `PLATFORM_OPERATIONS` row, and the Sidebar props' own default. The route (`/schools/new`'s page) and the action (`authorizePlatformAdmin`) must use the snapshot, because they need `sync-failed` and `denied` told apart (rule 24's six states). Hiding the sidebar row is usability; the route and RLS are the control.

## The reach boundary

**The reach is the registry and nothing else** (P3, [rule 30](../../RULES.md#L102-L112)): `tenants` (SELECT/INSERT/UPDATE, no DELETE), `qualifications`, `tenant_qualifications`, unassigned `profiles`, all membership rows (SELECT), and seating a tenant's *first* member (INSERT). No policy grants `batches`, `learners`, `documents`, `lamr_*` or `activity_log`. Rule 30 states the boundary in exactly those terms and says the same about self-seating: granting `app_private.is_platform_admin()` access to a compliance table, or letting it seat itself into a tenant, is a boundary change needing its own ADR.

The [grep check](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql#L307-L308) still reads the migration files, but its answer has stopped being "one file": the *actor* helper `is_platform_admin()` now appears in `20261117120000` as well, and every one of those hits is either a policy on the registry tables or a policy on `profiles`/`profile_tenant_memberships`, never a compliance table. Where rule 30 names the reach, [`CLAUDE.md`](../../CLAUDE.md) does not mention the platform admin at all — it is a file about the auth chain and module layering — so the enumeration to check a grep hit against is rule 30's own. The second helper, `profile_is_platform_admin(target)`, is the hardening's and also only used against those two shared tables.

`profile_tenant_memberships` carries no platform-admin DELETE policy either: revoking a membership stays the school admin's operation.

Reaching a new table is not a widening in one direction only: the registry policies carry `with check` as well as `using`, so the operator can write the rows it can read, and `qualifications` is `for all` — read *and* write. There is a `/schools/new` but no screen editing the national qualifications list or an existing school's program list, so those writes are reachable only by statement. `tenant_qualifications` writes are platform-admin-only on purpose (P7); a school admin maintaining its own list is one more policy, not an oversight.

Four sharp edges sit on the seating INSERT.

- **The policy carries two predicates of its own and neither may be removed:** `profile_id <> app_private.current_profile_id()` — the operator seats other people, never themselves — and "the target tenant has no members yet". Without the first, an operator could insert `(any tenant, own profile_id)` and gain everything `can_access_tenant` gates in one statement. Without the second it would be self-service into established schools. The seating INSERT is also the one non-`create_school` path where a membership row lands *without* the `serialize_first_membership` trigger (that trigger skips every role but `authenticated`, and the operator is `authenticated` — so it does fire for them; it is `ensure_profile_tenant_membership`'s service-role call that is exempt).
- **Ordering note on the second guard:** its subquery reads `profile_tenant_memberships` and is therefore itself filtered by that table's SELECT policies. It is correct only while the companion SELECT policy shows the operator every membership row; narrowing that silently weakens the INSERT. Guard 2 is racy under concurrent inserts, tolerably: the worst outcome is two seated members, and guard 1 holds regardless.
- **The hardening adds three more predicates** — the person is active, is not a platform admin, and has [no membership anywhere](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L305-L320). The first two are provided by fresh helpers (the hardening's `profile_is_active` / `profile_is_platform_admin`); the third reuses the `profile_has_any_membership` predicate the admin INSERT also carries. That "no membership anywhere" set is exactly the unassigned pool the operator's read policy shows, so no real flow is narrowed, but it stops the operator attaching someone who already works elsewhere (whose global role would then apply in the new school too).
- **The hardening also moved the pool read onto the definer helper**, so ["may I see this unassigned profile" no longer depends on which sibling membership rows a policy happens to show](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L325-L333).

## The school-provisioning path

`/schools/new` is the one write path outside a tenant, and unscoped for a structural reason: a school with no members cannot satisfy a membership-scoped `tenants` policy, so there is no tenant to scope to yet. The registry read the form depends on is public reference data — `listQualifications` filters `is_active` rather than a tenant, and an empty list makes the form unsubmittable, because a school must record at least one program. The page enforces that before rendering anything: an empty registry gets a plain "No qualifications are registered yet" state instead of a select with nothing in it. [Becoming the platform operator](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql#L82-L85) is one statement, `insert into public.platform_admins (profile_id) select id from public.profiles where email = '<operator email>'`, run against the project directly.

Failure states map one-to-one onto the form's banners, and three are kept apart on purpose: `denied` is "not the operator", `duplicate-code` is the one failure the operator can fix, and `failed`/`unconfigured` get their own honest screens (`unconfigured` means no Supabase at all; `failed` offers a retry). A thrown error in a Server Action would arrive as an opaque digest and strand the operator, so every arm returns state.

```mermaid
flowchart TD
  A["POST /schools/new — createSchoolAction"] --> B{"signed in?"}
  B -- no --> D1["denied"]
  B -- yes --> C{"getPlatformAdminSnapshot"}
  C -- unconfigured --> D2["unconfigured"]
  C -- sync-failed --> D3["failed"]
  C -- not a platform admin --> D1
  C -- platform admin --> E["listQualifications (live ids)"]
  E -- unreadable --> D3
  E --> F["validateSchoolDraft(draft, allowedIds)"]
  F -- errors --> D4["invalid + field errors"]
  F -- command --> G["create_school RPC (security invoker)"]
  G -- 42501 --> D1
  G -- 23505 --> D5["duplicate-code"]
  G -- other --> D3
  G -- null uuid --> D3
  G -- uuid --> D6["created"]
```

The page gate and the action's `authorizePlatformAdmin` are the operator's interface, not the boundary: a non-operator who reached either still gets `denied` from policy, and RLS covers this whole path — unlike `/users/new`, nothing here touches Clerk.

`data/schools.ts` writes through the `create_school` RPC, which is `security invoker`: RLS evaluates every statement inside, the caller gets a policy violation rather than a privilege, and the two statements still land atomically — a school with no programs cannot run a batch and would leave nothing on screen to say so. The client stays anon-key throughout. Failures are separated because they need different screens: `42501` → `denied`, `23505` → `duplicate-code` (`tenants.code` is the one unique constraint a typist can hit), anything else → `sync-failed`, and a null return from the `returns uuid` function is a failure rather than a success. The later `(tenant_id, qualification_id)` collision is not left to Postgres at all — the draft validator catches it first. The action re-validates against the live list, so a page rendered before the registry changed still cannot submit a foreign id.

`domain/schoolDraft.ts` is the pure validator ahead of any write, and its job is to make refusals land where the operator typed them: it normalizes the code to uppercase with whitespace stripped — `akb` beside `AKB` would be two schools reading as one and the unique constraint would not catch it — rejects a code outside `[A-Z0-9]{2,12}` and a non-numeric provider code, and leaves a blank COPR number valid, since a school is routinely entered while its certificate is still being issued (COPR shape is never checked at all: the format moves by issuing year and office, and rejecting a printed number would block exactly the school the screen exists to onboard). Programs are checked in the draft's own index space: blank rows are skipped as untouched spares, a partial row without a qualification is flagged, a duplicate qualification is caught before the constraint produces an unactionable error, and an unknown id becomes "Choose a qualification from the list" instead of a foreign-key failure. Zero programs is an error. `tests/unit/school-draft.test.ts` pins each of those decisions.

The index space is the subtle half. Row errors are keyed by the index the **form** rendered, not by a position in the compacted `rows` list: blank rows and duplicates never reach that list, so the two diverge the moment either appears, and a check against the compacted list flags an innocent row and reports only the first offender. Two regression cases — an unknown id on row 1 behind a blank row 0, and two unknown ids — hold that. Every optional field also becomes `null`, never `''`, so "not recorded" has one representation.

What the success banner asks for next — "give someone at the school access" — is `/users/new`; the chain is not one screen. ADR-006 records "deliberately not done": no `/schools` list, no edit or deactivate flow, and no way to enrol a new program at an existing school, so a mistyped COPR currently needs a statement. Batch-to-qualification linking (amendment, TES-49) has a column and an export consumer but no screen and no backfill.

## Failure modes in one place

- **Swapping the verdict helper.** Reaching for `tenantAccessOf` where the snapshot's own status was available discards the `not-found` → `none` mapping; reaching for `deriveTenantAccess` from `domain/` picks up a `data/` import.
- **Folding too eagerly.** `withTenantAccess` must replace only `ok`, and `unknown` must never behave like `none`.
- **A fold that assumes it will fire.** Under `/t/<code>` the verdict is nearly always `granted`, so a `no-tenant-access` branch added to a scoped page is close to dead code — the segment layout is what renders that state.
- **A scope treated as authorization.** A scope that is `null` gives the page nothing to query with, but RLS still decides.
- **An unescaped email lookup.** `_` in an address matches a stranger, and the stranger gets the role and the school.
- **A second default membership.** Writing `is_default: true` from an RLS-scoped list produces a row-order-dependent wrong-school landing.
- **A policy subquery that runs as the caller.** "No membership" silently means "no membership I can see", which is F-01/F-02; the `security definer` boolean helpers are what fix it, and reverting one to an inline `exists` re-opens it.
- **A table-wide `profiles` grant.** It re-exposes `clerk_user_id` and `email` to the assign-user screen even though the policy text is correct; the column grants are the control, and the trigger is only a backstop.
- **Trusting the platform flag as the boundary.** The "seats other people" predicate is the only thing between the operator and tenant-wide visibility.
- **Forgetting `is_active` in an actor-side check.** `current_user_is_platform_admin()` filters it on purpose; the row-side helper deliberately does not, and the two are not interchangeable.
- **A new section outside `SCOPED_SECTIONS`.** Reachable, unlinked, and unscoped — it inherits no legacy redirect and appears in no nav row.
- **A consumer that reads the parsed code without normalizing case.** `scopedPath` writes lowercase, `parseScopedPath` returns it verbatim; comparing it to a stored `AKB` without `toLowerCase()` silently loses the school.
- **A new `is_platform_admin()` policy on a compliance table.** Silently makes ADR-006 P3 false and turns the page's "registry only" rule into a stale comment.
- **Reaching for platform admin where a tenant role was meant (or the reverse).** Holding `admin` at a school grants nothing on `/schools/new` — it is a different table and a different axis — so gating a registry screen on `resolveTrustedRole`, or a tenant write on the operator flag, is wrong in both directions.

## Tests that pin it

`tests/unit/tenant-access.test.ts` fixes the three-way verdict and the fold's precedence; `tests/unit/tenant-scope.test.ts` fixes scope-from-membership-only, the default fallback, path round-tripping, and that `resolveTrustedRole` reads `profiles.role` and never Clerk metadata. `tests/unit/user-access.test.ts` covers the assignable role set, the `ILIKE` escaping (including backslash order), and `parseInvitationGrant`'s all-or-nothing parse — load-bearing there because the webhook runs with no RLS above it. `tests/unit/school-draft.test.ts` covers every refusal above.

Nothing exercises `assignUserAccess` or `createSchool` against a database from the application suite, and real-Supabase isolation tests are still outstanding. The RLS itself is covered, but only by the migration's own SQL suite, and only under the local harness: `supabase/tests/profile_membership_hardening.test.sql` runs 91 cases against a throwaway Postgres 16 and `supabase/tests/profile_membership_concurrency.test.sh` drives two READ COMMITTED sessions to prove the serialization trigger blocks the second insert; the [verification report](../../docs/security/VERIFICATION_REPORT.md#L74-L148) records both, including that they have *not* run on a real local Supabase stack (`supabase db reset`), and that each security case also fails against the pre-migration schema. Until `20261117120000` is applied, none of that hardening protects the hosted project: the seating predicates and the new `profiles` policies must be checked by reading the migration, not assumed from the running database. The application-side cover that does exist is domain-level — the verdicts, the scope helpers, the two validators and the `ILIKE` escaping — plus `tests/unit/tenant-scope.test.ts`'s confirmation that `resolveTrustedRole` reads `profiles.role` and never Clerk metadata (an admin role in Clerk metadata must not leak through).
