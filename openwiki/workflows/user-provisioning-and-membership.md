---
type: workflow
title: "Workflow: Seating a Person — Invitation, Atomic Membership, Deactivation"
description: How an admin makes a person a member of a school — the email lookup that decides seat-vs-invite, the Clerk invitation that parks the role/school grant on metadata, the webhook that applies it as viewer and inserts the one membership atomically, why profiles.role (never metadata) is the surviving authority, and what deactivation does not do.
tags: [workflow, provisioning, invitation, membership, clerk, deactivation, tenantless, atomicity]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-04T11:21:48.235Z
sources:
  - id: openwiki-source-20d1ca31256bf756f33f5462
    resource: repo://app/(dashboard)/tenant-scope.ts
  - id: openwiki-source-6e6cc525e98e274ad6c10b29
    resource: repo://app/(dashboard)/users/new/actions.ts
  - id: openwiki-source-c03196c12ed34c5537bd329f
    resource: repo://app/(dashboard)/users/new/page.tsx
  - id: openwiki-source-c0ad955c03733d7d70ef6ec6
    resource: repo://app/api/webhooks/clerk/route.ts
  - id: openwiki-source-852d3a9765c4d719dcd1ae2c
    resource: repo://docs/adr/ADR-006-platform-admin-and-school-registry.md
  - id: openwiki-source-485aa6e8f0db9dbe43144a50
    resource: repo://modules/auth/data/invitations.ts
  - id: openwiki-source-2aff630ed0688d80b1b707c8
    resource: repo://modules/auth/data/provisioning.ts
  - id: openwiki-source-3da0446fc6c5da744a43e0a3
    resource: repo://modules/auth/data/role.ts
  - id: openwiki-source-ea48dab7d1c137cf2f1308ae
    resource: repo://modules/auth/domain/invitationMetadata.ts
  - id: openwiki-source-6d398bd6713150c971d852b0
    resource: repo://modules/tenancy/data/tenancy.ts
  - id: openwiki-source-5b30b77204ee0533570c731e
    resource: repo://modules/tenancy/data/users.ts
  - id: openwiki-source-4a6c5a1d0a57f700524b0a69
    resource: repo://modules/tenancy/domain/access.ts
  - id: openwiki-source-8e7d5d9b6492b85170c2d1cd
    resource: repo://modules/tenancy/ui/CreateUserForm.tsx
  - id: openwiki-source-03656dd9cbbc89345a506c19
    resource: repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql
  - id: openwiki-source-fc8bca54fd802af39662de6c
    resource: repo://supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql
  - id: openwiki-source-13117a840913dd27670d0422
    resource: repo://supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql
  - id: openwiki-source-c25ad52388e27abc8c91b43f
    resource: repo://tests/unit/auth-provisioning.test.ts
  - id: openwiki-source-fe5bad314b3fc436410eb4b1
    resource: repo://tests/unit/user-access.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-04T11:21:48.235Z" }
---

# Workflow: Seating a Person — Invitation, Atomic Membership, Deactivation

The failure mode this page is written against is not an error message. It is a signed-in person
with a `profiles` row and **no** `profile_tenant_memberships` row: RLS answers every query with a
successful empty set, `withTenantAccess` folds the verdict to `no-tenant-access`, and the screens
tell them they belong to no school. This flow exists to close that window on purpose — and the
atomic migration exists to close the remaining sliver of it that concurrent deliveries used to
reopen ([migration
`20260906120000`](../../supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql)).

Two schema facts set the shape before any code does. `profiles.clerk_user_id` is `not null unique`
([canonical migration](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L72-L81)),
so **no profile row can exist before the person has a Clerk account** — an admin inviting a stranger
has nothing to write a role onto. And there is no INSERT policy on `profiles` at all: `anon` and
`authenticated` can only SELECT/UPDATE the table
([policy list](../../supabase/migrations/20260904120000_add_user_admin_write_policies.sql#L45-L65)),
so a profile row is only ever created by the service role, from the webhook.

Authority is `profiles.role`, never Clerk metadata — Clerk is identity only
([`role.ts` L38-L60](../../modules/auth/data/role.ts#L38-L60)). The invited role therefore survives
**only if the profile/membership write lands**; the metadata copy is an input to that write and
nothing afterwards reads it.

## The path

```mermaid
sequenceDiagram
    participant Admin as Inviting admin
    participant Action as createUserAction
    participant Users as tenancy data users.ts
    participant Clerk
    participant Hook as webhook route
    participant Prov as auth data provisioning.ts
    participant DB as Postgres

    Admin->>Action: name, email, role, school
    Action->>Action: authorizeAdminCaller (trusted role = admin)
    Action->>Users: assignUserAccess
    Users->>DB: ilike lookup plus exact-equality recheck
    alt profile visible
        Users->>DB: UPDATE role (RLS), INSERT membership (RLS, is_default false)
    else nothing found
        Action->>Clerk: createInvitation with publicMetadata grant
        Note over Clerk: invitation accepted later
        Clerk->>Hook: user.created, signed
        Hook->>Prov: upsertProfileFromClerkUser(public_metadata)
        Prov->>DB: INSERT profiles (service role), role from grant or viewer
        Prov->>DB: ensure_profile_tenant_membership (locked, is_default true)
    end
    Note over Hook: user.deleted later sets is_active = false
```

## Entry point and its gate

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
[`/users/new`](../../app/(dashboard)/users/new/page.tsx) renders an empty state for every
prerequisite it cannot meet — no session, `unconfigured`, `sync-failed`, a non-admin, or an admin who
belongs to no school — so a denied operator never gets a form whose only outcome is a denial. The
gate is `resolveTrustedRole(profile.role)`, **never** `resolveRouteRole`, because the latter honours a
`?role=` preview override and the invitation branch has no RLS behind it.

That asymmetry is the interesting part of
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
[`createUserAction`](../../app/(dashboard)/users/new/actions.ts). For the assignment branch the
admin check is explicitly defence in depth — a non-admin's UPDATE matches zero rows and their INSERT
is refused, which comes back as `denied`. For the invitation branch nothing in Postgres is consulted
at all, so `authorizeAdminCaller` is load-bearing there and runs before it. The action is a Server
Action that lives in `app/` because it spans `tenancy` (Postgres) and `auth` (Clerk) and a module's
`data/` is private to it. Every rejection is a discriminated form state, never a throw — a thrown
error reaches the browser as an opaque digest.

## Step 1 — lookup decides seat vs invite

`assignUserAccess` resolves the target by email first
([`users.ts` L336-L381](../../modules/tenancy/data/users.ts#L336-L381)). The lookup is `ilike` because
the webhook stores Clerk's casing, then **re-checks exact equality after normalizing**
([L139-L179](../../modules/tenancy/data/users.ts#L139-L179)). This is not search quality: whatever row
comes back is the profile whose role is changed and whose school is granted. `%`, `_` and `\` are
escaped, and because PostgREST rewrites `*` to `%` before Postgres sees the escape, the equality check
is what makes a stray wildcard fail as *no match* rather than *wrong person granted*.

`not-registered` is deliberately ambiguous — "no row **this caller can see**" covers a stranger and a
person at a school the caller cannot see. Either way the action falls through to the invitation, and
`duplicate` is worded to stay true under both readings.

## Step 2 — the grant travels on Clerk metadata

[`inviteUser`](../../modules/auth/data/invitations.ts#L56-L83) writes the role and school into the
invitation's `publicMetadata` under the namespaced keys `tvicamsRole` / `tvicamsTenantId`
([`invitationMetadata.ts` L39-L56](../../modules/auth/domain/invitationMetadata.ts#L39-L56)). Clerk
copies that onto `User.publicMetadata` at sign-up, where `user.created` reads it back.

Trusting it is justified by one property: `publicMetadata` is readable and settable only through
Clerk's Backend API, so the person signing up cannot author or alter what arrives with them
([safety argument L18-L33](../../modules/auth/domain/invitationMetadata.ts#L18-L33)). The webhook
honours the inviting admin's authority, not the new user's. It is still an admin assignment — one
made before the account existed — and remains the single exception to "provisioning never grants
tenant access". Anything else that can write `publicMetadata` is a potential grant channel, and the
only conservative part of it is the parser: all-or-nothing, so a half-formed grant costs an admin one
manual assignment instead of handing out access nobody authorised
([L58-L78](../../modules/auth/domain/invitationMetadata.ts#L58-L78)).

`ignoreExisting` stays at its default `false`, so a second invitation for one address is reported as
`duplicate` instead of created — two live invitations carrying different grants would make *which
email is opened* decide someone's access. `redirectUrl` is derived from `NEXT_PUBLIC_APP_URL` and
omitted when absent, so Clerk falls back to its instance setting rather than a wrong host.

## Step 3 — `user.created`: insert a profile, apply the grant

The webhook verifies the body with `verifyWebhook()` against `CLERK_WEBHOOK_SIGNING_SECRET` and
answers `400` on failure; it runs on the service-role client, the one path that bypasses RLS
([`route.ts`](../../app/api/webhooks/clerk/route.ts)).

[`upsertProfileFromClerkUser`](../../modules/auth/data/provisioning.ts#L58-L106) inserts with
`role: grant?.role ?? 'viewer'` and `is_active: true`, then calls the membership RPC **only when a
grant parsed**. A self sign-up gets `viewer` and no membership: the sign-up copy already promises an
admin will assign school and role, so self sign-up must never confer tenant access itself.

On the existing-profile branch only `full_name`/`email` are written. Role and `is_active` are absent
from that column list, so no Clerk profile edit and no re-delivered `user.updated` can silently
re-grant authority. If a grant parses, the membership helper runs as a **repair** — but only when the
profile holds none, so a grant can never add a second school or move someone an admin already placed.

## Step 4 — the membership insert

[`ensure_profile_tenant_membership`](../../supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql#L4-L29)
locks the profile row `for update`, returns if any membership exists, and otherwise inserts with
`is_default: true`. The lock gives every call for that profile one serialization point, *including
calls proposing different tenants*, and it is what makes `true` correct by construction — true is
right exactly when there are no others.

The state it replaced was a check-then-insert over two round trips: two concurrent deliveries could
both observe an empty set, write two defaults, and leave the person landing in whichever order
Postgres returned. The RPC is `security invoker` but granted to `service_role` alone, so RLS never
evaluates inside it — safe only because nothing else can reach it. `public.create_school` is the
deliberate mirror: also invoker, but granted to `authenticated`, so policies do fire inside it
([ADR-006 P6](../../docs/adr/ADR-006-platform-admin-and-school-registry.md)).

A `23505` is accepted rather than treated as failure, because a writer outside this helper may have
inserted the same membership without the lock. Any other error is logged and rethrown, so Clerk
retries
([L123-L146](../../modules/auth/data/provisioning.ts#L123-L146); pinned by
[`auth-provisioning.test.ts`](../../tests/unit/auth-provisioning.test.ts#L57-L85)). A `200` would end
the partial state forever.

Because the retry lands on the existing-profile branch, the repair hangs off that branch and not the
insert one. Note the ordering consequence for a `user.created` that inserts the profile and then fails
at the membership: the route answers `500`, Clerk retries, and the retry repairs.

## Step 5 — seating someone who is already visible

The RLS-governed twin issues two statements, not a transaction. An admin may only grant a school they
belong to themselves and may only touch an unassigned profile or one sharing a tenant with them
([policies 1–3](../../supabase/migrations/20260904120000_add_user_admin_write_policies.sql#L36-L92)).

Ordering carries the safety: the role UPDATE runs first because it is the safer half to stop after. If
the INSERT then fails, `restorePriorRole` compensates — matters beyond tidiness, since policies 1 and
2 are keyed on `current_role() = 'admin'` and match profiles with **no** tenant, so a half-applied
promotion to `admin` can read and re-role the whole unassigned pool with no membership at all. The
restore is best effort and cannot itself be rolled back; a failed restore is logged and leaves the
state exactly as it would have been without the attempt.

Two PostgREST behaviours follow from RLS. A blocked UPDATE is not an error — zero rows come back, so
`setTargetRole` selects the updated id and reads empty as `denied`, not success. A refused INSERT
raises `42501`, which `writeFailureSnapshot` maps to `denied`; anything else is `sync-failed`.

The same asymmetry forces `is_default: false` here. The admin client's membership list is
RLS-scoped, so empty means "none *this admin can see*" and trusting it would write a second default —
the schema permits more than one. `mapProfileRow` falls back to `memberships[0]`, so a single-school
member still lands somewhere; only the service-role path writes `true`. Already-member is detected up
front and returns `alreadyMember: true` so the banner can say only the role changed.

## Step 6 — the platform admin, and no revoke

A new school has no members, so nothing a tenant member holds can satisfy it.
[The first-member policy](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql#L336-L352)
carries two predicates that both stay load-bearing: `profile_id <> current_profile_id()` (the operator
seats others, never itself — otherwise one INSERT hands them everything `can_access_tenant()` gates)
and `not exists (… memberships for that tenant)`. The second is racy; that is tolerable because the
first holds anyway and the worst case is two seated members. Its subquery is itself RLS-filtered, so
narrowing the sibling "Platform admins can read tenant memberships" SELECT policy silently weakens
the INSERT policy.

`public.create_school` inserts `tenants` and `tenant_qualifications` and nothing else
([L400-L446](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql#L400-L446)),
so the seat is a separate write. There is no DELETE counterpart to the first-member policy: revoking
is the school admin's operation, and the platform admin seats the first admin and steps back out.
Read the policies in [Tenant Isolation and RLS](../architecture/tenant-isolation-and-rls.md) before
touching either.

## Step 7 — the tenantless state the flow leaves behind

For a self sign-up that no admin has reached the outcome is a profile, a `viewer` role, and no
membership. Every read then succeeds with zero rows, so the data cannot say "you belong to nothing" —
`no-tenant-access` is never produced by a query. `deriveTenantAccess` maps `not-found` to `none` and
`sync-failed`/`unconfigured` to `unknown`
([tenancy.ts L168-L178](../../modules/tenancy/data/tenancy.ts#L168-L178)); `withTenantAccess` replaces
**only** an `ok` snapshot, so a real fetch failure is never dressed up as "no school"
([access.ts L53-L58](../../modules/tenancy/domain/access.ts#L53-L58)). The verdict then flows through
`resolveRouteScope`. The fold, the guard order, and the `/t/[tenantCode]` layout that renders the
verdict belong to [School Scope and Acting Role](../workflows/tenant-scoping-and-role-authority.md).

## Deactivation is not removal

`user.deleted` sets `is_active = false` and never deletes
([`deactivateProfileFromClerkUser`](../../modules/auth/data/provisioning.ts#L148-L167)). A hard delete
would cascade or orphan every FK pointing at `profiles.id` — batches, documents, activity log — and
destroy the compliance trail. `current_profile_id()` already filters `is_active = true`
([L354-L364](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L354-L364)), so
the profile immediately loses all tenancy: every role check, `can_access_tenant` and
`is_platform_admin` reads through it.

Two things survive. The `profiles` row and its role stay, so the person still *looks* seated — the
role column is preserved, and **the membership rows are left in place**. `user.tenantIds` on a lookup
therefore still lists schools a deactivated person belongs to, while `can_access_tenant` is false for
them until reactivation. Revoking a membership (policy 4) is a separate, admin-driven action; deleting
the Clerk account does not do it. There is no reactivation path either — a second `user.created`
cannot happen, and the update branch never touches `is_active`, so flipping it back is a manual write.

## Failure modes

- **Profile written, membership not.** Tenantless member, invisible to same-tenant reads; folded to
  `no-tenant-access`. Recovered by the next `user.updated`; permanent only if nothing delivers one.
- **`200` on a write error.** Terminal for that delivery, because it is the `500` that makes Clerk
  deliver the repair.
- **Half-applied promotion.** Role changed, membership refused — closed by `restorePriorRole`, which
  is itself unrecoverable if it fails.
- **Wildcard email match.** Would re-role and seat the wrong profile; closed by escaping plus the
  equality re-check.
- **Two invitations for one address.** Prevented by keeping `ignoreExisting` false.
- **Deactivated person read as a member.** `user.tenantIds` still populated; only the `is_active`
  predicates save it.
- **Platform admin seating itself.** Impossible through the first-member policy alone, which is why
  both predicates must be counted.
- **A second `service_role` importer.** Nobody is forced to go through the webhook, and the
  `user.created` and `user.deleted` handlers cannot add up to the same end state — a re-delivered
  `user.created` on an existing profile only repairs `full_name`/`email` and a missing membership.

## Tests and their limits

[`auth-provisioning.test.ts`](../../tests/unit/auth-provisioning.test.ts) pins the RPC name and its
arguments, the accepted `23505`, and the logged-then-rethrown other error.
[`user-access.test.ts`](../../tests/unit/user-access.test.ts) pins the refusal of `owner` and of any
unrecognised role, the all-or-nothing grant parse for role-without-school, school-without-role and
blank tenant, the ignoring of unrelated metadata keys, and the `ILIKE` escaping including backslash
order. `tenant-access.test.ts` covers the fold itself.

The write half has no unit coverage: **nothing exercises `assignUserAccess` or the webhook route
against a database**, so the compensation, the `42501` → `denied` mapping and both seating predicates
must be checked by reading the SQL. Real-Supabase isolation tests are outstanding (rule 35).
