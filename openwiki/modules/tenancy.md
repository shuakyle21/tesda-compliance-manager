---
type: module
title: Tenancy — Profile, Tenant Scope and the Platform-Admin Registry
description: How the tenancy module reads the membership fact and folds a tenant-access verdict into every other module's snapshot, resolves which school a screen is about, and why the ADR-006 platform admin reaches the school registry, unassigned profiles and a tenant's first seat and nothing in the compliance tables.
tags: [tenancy, membership, tenant-scope, platform-admin, school-registry, rls, domain-layer, module-boundary]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
sources:
  - id: openwiki-source-1f0a12ecb6e407c4e68e28d8
    resource: repo://app/(dashboard)/layout.tsx
  - id: openwiki-source-a8f82cfd8b3b550b92770944
    resource: repo://app/(dashboard)/legacy-redirect.tsx
  - id: openwiki-source-0555213af97e8aa00bf4b119
    resource: repo://app/(dashboard)/schools/new/actions.ts
  - id: openwiki-source-75140e138296a68cc258200e
    resource: repo://app/(dashboard)/schools/new/page.tsx
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-b2197972d3af51fefd258a4a
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/documents/page.tsx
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
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-fc8bca54fd802af39662de6c
    resource: repo://supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql
  - id: openwiki-source-13117a840913dd27670d0422
    resource: repo://supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql
  - id: openwiki-source-b602958ed9a6de9282d8520d
    resource: repo://tests/unit/school-draft.test.ts
  - id: openwiki-source-0fd3605db2590862922583b6
    resource: repo://tests/unit/tenant-access.test.ts
  - id: openwiki-source-15e8a5a27099d775d1c019e1
    resource: repo://tests/unit/tenant-scope.test.ts
  - id: openwiki-source-fe5bad314b3fc436410eb4b1
    resource: repo://tests/unit/user-access.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-05T03:58:21.008Z" }
---

# Tenancy — Profile, Tenant Scope and the Platform-Admin Registry

`modules/tenancy` (FR-02) is the owner of two facts no entity contract can hold for itself: *does this person belong to a school at all*, and *which school is this screen about*. Beside them sits a third, unrelated question the same module answers — *is this person the operator who provisions schools*. Where "who may see it" is decided is **not** here: that is Postgres RLS, and every rule below keeps the module *selecting* among rows RLS already allowed. Policy detail lives in [The Data Model and RLS](../architecture/data-model-and-rls.md); the auth-chain boundary in [Tenant Isolation and RLS](../architecture/tenant-isolation-and-rls.md).

Rules 1 and 2 frame the first two facts (authorization is Postgres; a `tenant_id = scope.tenantId` filter is permitted only as *selection*). Rule 30 frames the third: the platform admin's reach is the school registry, and anything past it is a new ADR.

## The boundary the module is allowed to cross

The membership verdict does not stay inside tenancy — every entity contract folds it. Rule 8 (lint-enforced by the per-`data` `import/no-restricted-paths` zones in `eslint.config.mjs`) makes another module's `data/` private, so the module publishes exactly two things, both from `domain/` and both I/O-free (rule 14):

- **The verdict**, `domain/access.ts` — the `TenantAccess` union, `tenantAccessOf(profile)`, `withTenantAccess(snapshot, access)`, and the `no-tenant-access` member that replaces the empty state every screen would otherwise show.
- **The scope type and its helpers**, `domain/scope.ts` — `TenantScope` is handed to `getBatchesSnapshot`-style readers, which add `tenant_id` on top of RLS.

The read itself, `data/tenancy.ts`'s `getProfileSnapshot`, is reached only from `app/`, which may fetch from any module's `data/`: the dashboard `layout`, `tenant-scope.ts`, `tenant-access.ts`, `/users/new`, `/schools/new` and `/profile`. `data/users.ts` and `data/schools.ts` have the same single caller class, their Server Actions in `app/(dashboard)/{users,schools}/new/actions.ts`. Both actions live in `app/` because a Server Action is a route-level entry point; `users/new` also joins auth's Clerk identity and invitations, which the module may not import.

## The verdict, its two derivation points, and the fold

`domain/access.ts` names the difference between "this table is empty" and "this caller is attached to no tenant". Every tenant-scoped read filters through `app_private.can_access_tenant()`, so an unattached profile reads zero batches, zero documents, zero activity — and a fully-provisioned-looking "No batches — import one" is offered to someone who cannot perform it.

`TenantAccess` is `granted` | `none` | `unknown`, and the two derivations are deliberately asymmetric:

- `tenantAccessOf(profile)` takes a `Profile`, so it can *only* return `granted` or `none`.
- `deriveTenantAccess(snapshot)` in `data/tenancy.ts` sees the fetch's outcome and maps `not-found` → `none` (a signed-in person with no profile row has no membership either way, and the honest message is the same one) while `sync-failed` and `unconfigured` → `unknown`.

`withTenantAccess` then replaces **only** an `ok` snapshot. A `sync-failed` or `unconfigured` result passes through untouched, and `unknown` changes nothing: "you belong to no school" is a tidier story than "the fetch broke", and a fold that rewrote failures would bury a real error behind a plausible one. `tests/unit/tenant-access.test.ts` pins exactly those two decisions.

The fold is applied at the route, not inside tenancy's `data/`, for the same rule-8 reason: the foreign route composes it around its own snapshot. Most callers hold a scope already — under `/t/<code>` a `none` verdict cannot normally survive the layout — so the `no-tenant-access` branch is reached most plausibly through the legacy unscoped paths, whose redirect finds no default and falls through to `shared/ui/NoTenantAccessState`. `/billing` and `/report` already hold a profile snapshot for their trainer redirect and derive the verdict from it rather than fetching twice; `app/(dashboard)/tenant-access.ts` is the resolver for routes without one, and returns `unknown` — never `none` — when the Clerk id cannot be read.

## Which school a screen is about

Tenant context lives in the URL path segment (`/t/<code>/<section>`) — a locked domain fact in `RULES.md`, because before it existed every office screen read every school the caller belonged to and a multi-school user saw three schools' batches summed under one school's name (audit I1, recorded in the module header).

`scopeForCode(profile, code)` builds a `TenantScope` only from `profile.tenants`, itself an RLS-scoped read of `profile_tenant_memberships`, so an unknown *or foreign* code yields `null`, never a scope. Matching is case-insensitive on both sides, and `scopedPath` lowercases on the way out, so a link and its match always agree.

`defaultScope` takes the flagged membership, falls back to the first, and returns `null` with none; ADR-005's one-membership-per-profile decision is what makes the fallback resolve to the single row, and it is also what lets a grant written with `is_default: false` still land a single-school person in their school. The request-time path is walked through in [Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md); the scope's *consumers* are the parts that belong here:

- `SCOPED_SECTIONS` is the one list of code that lives under `/t/<code>`. `ScopedSection` is derived from it, the Sidebar's workspace rows and the Topbar's activity-log link go through `scopedPath` with a `ScopedSection`, and `legacyRoute(section)` types each old unscoped route's target. Nothing enumerates the route directory, so a section added outside the list is reachable but unlinked, unscoped, and inherits no legacy redirect.
- `parseScopedPath` is the read side: the Sidebar resolves the active school from it, the Topbar the activity-log link, and a bare `/t/<code>` defaults to `dashboard`, which is what makes the segment root a valid landing.
- Composition stays in `app/(dashboard)/tenant-scope.ts` (it joins `modules/auth` identity to this module's profile read). `resolveRouteScope` returns `not-a-member` with a `fallback` scope used only for the layout's "Go to <school>" link, **never an all-schools scope**; only `redirectToDefaultScope` forwards to a default, and only from a legacy unscoped path. `requireScope()` layers the trainer refusal on top — in the page path, because a layout does not re-run on every navigation.

## The profile snapshot and its four states

`getProfileSnapshot(clerkUserId)` takes the Clerk id as a parameter rather than resolving it, because the `profiles` SELECT policy admits "own or same-tenant" rows and so needs an explicit filter — and the resolver lives in `modules/auth/data`, which this module may not import. The `profile_tenant_memberships(is_default, tenants(*))` join is what makes one read serve both the review path and the scope, and `cache()` means a request pays one read however many callers ask.

The snapshot is the standard union plus one: `ok`, `not-found` (authenticated but not yet provisioned — the `user.created` webhook usually beats the request), `sync-failed`, `unconfigured`. `not-found` stays distinct from `sync-failed` because both are "no access yet", not errors.

`mapProfileRow` carries two conventions worth naming: `DB_TO_UI_ROLE` is a total map (a new `profile_role` variant fails compilation until its UI treatment is chosen, rule 18), and tenant registry fields fall back to `''` rather than `null` so consumers need no null check. `Profile` reuses the same `UserRole` auth resolves against, so `profiles.role` stays the only role authority. Its `.map().filter()` discards a membership whose joined tenant row RLS hides and keeps the rest — a hand-rolled `map` there would break that with no type change.

## Member administration

`/users/new` is gated on `resolveTrustedRole`, never `resolveRouteRole`, whose `?role=` preview override would let a non-admin preview the screen into existence — load-bearing rather than cosmetic, because the Clerk-invitation branch of the write has no RLS beneath it. The module's side of that is small: `ASSIGNABLE_ROLES` in `domain/userAccess.ts` is narrower than `UserRole` (the UI-only `'owner'` has no enum value, so offering it would build a write Postgres rejects) and `validateUserAccessDraft` takes `allowedTenantIds` so a school outside the admin's own yields "Choose a school you have access to" instead of a bare denial.

Two write-layer decisions exist because an RLS-scoped read cannot be trusted as a fact. `findUserByEmail` escapes `\`, `%` and `_` for the `ILIKE` (backslash first) and then re-checks exact normalized equality, because `assignUserAccess` sets the role of whatever row comes back; PostgREST's `*` → `%` rewrite is the residue the re-check catches. And `assignUserAccess` always writes `is_default: false`, because an empty membership list means "none this admin can see" and a second default would make landing depend on row order — the only writer of `true` is the invitation path's `ensure_profile_tenant_membership`, where the service-role client knows the profile is new. The action, its compensation semantics and the invitation flow are in [User Provisioning and Membership](../workflows/user-provisioning-and-membership.md).

## The platform-admin axis

A platform admin is an operator outside every tenant who provisions schools the way TESDA issues T2MIS/BSRS accounts (ADR-006 P1, superseding FR-02's "Super Admin is not implemented").

It is a separate table, `public.platform_admins`, never a fifth `profile_role` (P2): `profile_role` is a tenant-scoped vocabulary every policy switches on, and platform admin is a different axis — not "a bigger admin", but "not in any tenant". The table has RLS enabled and **no policy at all**, so no authenticated statement can read or write it and the role cannot be self-granted through any application path. The deny comes from RLS-with-no-policies, not from withheld grants, which Supabase's default privileges would supply anyway; the linter's `rls_enabled_no_policy` finding is the design. Conferring the role is a statement run against the project directly (rule 36), so "who can create schools" is answered by the table, not the migrations.

The app asks through `public.current_user_is_platform_admin()`, a `security definer` wrapper over the `app_private` helper that joins `platform_admins` to an **active** profile — deactivating a profile silently revokes the role. It returns only the caller's boolean, never the membership list. `getPlatformAdminSnapshot` wraps that RPC in `cache()` and reads `data === true`, so a false on an unexpected shape shows the smaller surface. `isPlatformAdmin` collapses every failure to `false` for callers where a failed check should *hide* a link: the dashboard layout, which resolves it in `Promise.all` with the profile read and hands the boolean to the Sidebar's `PLATFORM_OPERATIONS` list. The route and the action must use the snapshot, because they need `sync-failed` and `denied` told apart (rule 24's six states).

## The registry invariant: what the reach is, and where it stops

**The reach is the registry, the unassigned pool and a first seat — and nothing in the compliance tables** (P3, rule 30). The migration's ten policies are exactly:

| Table | Platform-admin policy |
| --- | --- |
| `tenants` | SELECT every row, INSERT, UPDATE — no DELETE |
| `qualifications` | `for all` |
| `tenant_qualifications` | SELECT with members, `for all` |
| `profiles` | SELECT **unassigned only** (no membership row) |
| `profile_tenant_memberships` | SELECT all rows, INSERT a tenant's first members |

No policy names `batches`, `learners`, `learner_details`, `documents`, `lamr_*` or `activity_log`. `grep is_platform_admin` over the migrations is the check; today it matches in `20260906114735` only, so a hit in any other migration file is a boundary change. Extending the helper to a compliance table, or letting the operator seat itself into a tenant, is a new ADR.

Two sharp edges sit on the seating reach.

- **The seating INSERT carries two predicates and neither may be removed:** `profile_id <> current_profile_id()` — the operator seats other people, never themselves — and "the target tenant has no members yet". Without the first, an operator could insert `(any tenant, own profile_id)` and gain everything `can_access_tenant` gates in one statement; without the second it would be self-service into established schools. The policy is correct only while the companion SELECT shows the operator *every* membership row: the empty-tenant subquery is itself RLS-filtered, so narrowing that SELECT silently weakens the INSERT. Guard 2 is racy under concurrent inserts, tolerably — guard 1 holds regardless and the worst outcome is two seated members.
- **Nothing issues the seat.** `create_school` writes only the registry, and the operator re-entering `/users/new` resolves their *tenant* role, reads `not-found`, and is turned away as `denied`. The first-member policy is live and load-bearing but unexercised by application code; the row is inserted by statement. `qualifications` is likewise `for all` with no editing screen, so the national list and an existing school's program list are statement-only today.

Hiding the sidebar row is usability; the route gate and RLS are the control. `/schools/new` is deliberately gated on neither role resolver — `?role=` would preview the screen into existence, and holding `admin` at some school grants nothing here.

## The school-provisioning path

`/schools/new` is the one write path outside a tenant, and unscoped for a structural reason: a school with no members cannot satisfy a membership-scoped `tenants` policy, so there is no tenant to scope to yet. The registry read the form depends on is public reference data — `listQualifications` filters `is_active` rather than a tenant, and an empty list makes the form unsubmittable, because a school must record at least one program. The page enforces that before rendering anything: an empty registry gets a plain "No qualifications are registered yet" state instead of a select with nothing in it.

Failure states map one-to-one onto the form's banners, and three stay apart on purpose: `denied` is "not the operator", `duplicate-code` is the one failure the operator can fix, and `failed`/`unconfigured` get their own honest screens (`unconfigured` means no Supabase at all; `failed` offers a retry). A thrown error in a Server Action would arrive as an opaque digest and strand the operator, so every arm returns state.

```mermaid
flowchart TD
  A["POST /schools/new — createSchoolAction"] --> C{"authorizePlatformAdmin"}
  C -- "no Clerk id / not the operator" --> D1["denied"]
  C -- unconfigured --> D2["unconfigured"]
  C -- sync-failed --> D3["failed"]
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

The page gate and the action's `authorizePlatformAdmin` are the operator's interface, not the boundary: they run *before* `create_school`, so on this screen `42501` is reached only by an operator whose seat was revoked mid-request. RLS would refuse anyone else — unlike `/users/new`, nothing on this path touches Clerk, so RLS covers all of it.

`data/schools.ts` writes through the `create_school` RPC, which is `security invoker`: RLS evaluates every statement inside, the caller gets a policy violation rather than a privilege, and the two statements still land atomically — a school with no programs cannot run a batch and would leave nothing on screen to say so. The client stays anon-key throughout. Failures are separated because they need different screens: `42501` → `denied`, `23505` → `duplicate-code` (`tenants.code` is the one unique constraint a typist can hit), anything else → `sync-failed`, and a null return from the `returns uuid` function is a failure rather than a success. The later `(tenant_id, qualification_id)` collision is not left to Postgres at all — the draft validator catches it first.

## Draft rules are a domain concern, not route code

`domain/schoolDraft.ts` is the pure validator ahead of any write and states plainly that it is a usability contract, not a security one; `tests/unit/school-draft.test.ts` pins the decisions that are easy to tidy into something wrong. Cite both rather than re-deriving them at a call site. It uppercases and strips the code (`akb` beside `AKB` would be two schools reading as one, and the unique constraint would not catch it), rejects a code outside `[A-Z0-9]{2,12}` and a non-numeric provider code, and leaves a blank COPR valid, since a school is routinely entered while its certificate is still being issued — COPR shape is never checked at all: the format moves by issuing year and office, and rejecting a printed number would block exactly the school the screen exists to onboard. Programs are validated in the draft's own index space: blank rows are skipped as untouched spares, a partial row without a qualification is flagged, a duplicate is caught before the constraint produces an unactionable error, every bad row is reported (not only the first), and an unknown id becomes "Choose a qualification from the list" instead of a foreign-key failure. Zero programs is an error. The index space is the point — the messages are keyed by the index the form rendered, and a check against the compacted command list flags an innocent row.

The action re-reads the live list, so a page rendered before the registry changed still cannot submit a foreign id. What the success banner asks for next — "give someone at the school access" — is `/users/new`; the chain is not one screen. ADR-006 records the rest as deliberately not done: no `/schools` list, no edit or deactivate flow, no way to enrol a new program at an existing school (P7's school-admin-maintained list is open, not implemented), and no screen writes `batches.tenant_qualification_id`, so a mistyped COPR or an unlinked batch needs a statement.

## Failure modes in one place

- **Swapping the verdict helper.** `tenantAccessOf` cannot produce `unknown`; put it where `deriveTenantAccess` belongs and every unreadable profile reads as "you have no school".
- **Folding too eagerly.** `withTenantAccess` must replace only `ok`, and `unknown` must never behave like `none`.
- **An unescaped email lookup.** `_` in an address matches a stranger, who then receives the role and the school.
- **A second default membership.** Writing `is_default: true` from an RLS-scoped list makes the landing row-order dependent.
- **Reading the platform flag as the boundary.** The "seats other people" predicate is the only thing between the operator and tenant-wide visibility.
- **A new section outside `SCOPED_SECTIONS`.** Reachable, unlinked and unscoped.
- **Widening the registry.** `is_platform_admin()` on a compliance table, or the operator inside a tenant, without an ADR.

## Tests that pin it

`tests/unit/tenant-access.test.ts` fixes the three-way verdict and the fold's precedence; `tests/unit/tenant-scope.test.ts` fixes scope-from-membership-only, the default fallback, path round-tripping, and that `resolveTrustedRole` reads `profiles.role` and never Clerk metadata; `tests/unit/user-access.test.ts` covers the assignable role set, the `ILIKE` escaping (including backslash order) and `parseInvitationGrant`'s all-or-nothing parse; `tests/unit/school-draft.test.ts` covers every refusal above.

Nothing exercises `assignUserAccess` or `createSchool` against a database: RLS itself has no unit coverage, real-Supabase isolation tests are outstanding (rule 35), and the seating predicates must be checked by reading the migration, not assumed.