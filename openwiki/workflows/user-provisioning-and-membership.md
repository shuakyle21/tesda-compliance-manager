---
type: workflow
title: "Workflow: Granting, Activating, and Revoking a Person's Access"
description: The two ways a person gains access to a school — an admin seating an existing profile over RLS through two compensating statements, and an invitation whose grant the service-role webhook applies through one atomic membership function — plus the default viewer-with-no-membership posture, the unassigned-profile pool, revocation and deactivation, and the failure modes each mechanism guards.
tags: [workflow, provisioning, membership, invitations, webhook, rls, deactivation, atomicity]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-07T03:53:19.438Z
sources:
  - id: openwiki-source-75140e138296a68cc258200e
    resource: repo://app/(dashboard)/schools/new/page.tsx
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
  - id: openwiki-source-7cb0b5f9c6ed9ed4128872a0
    resource: repo://modules/shell/ui/Sidebar.tsx
  - id: openwiki-source-6d398bd6713150c971d852b0
    resource: repo://modules/tenancy/data/tenancy.ts
  - id: openwiki-source-5b30b77204ee0533570c731e
    resource: repo://modules/tenancy/data/users.ts
  - id: openwiki-source-4a6c5a1d0a57f700524b0a69
    resource: repo://modules/tenancy/domain/access.ts
  - id: openwiki-source-8e7d5d9b6492b85170c2d1cd
    resource: repo://modules/tenancy/ui/CreateUserForm.tsx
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
  - id: openwiki-source-c25ad52388e27abc8c91b43f
    resource: repo://tests/unit/auth-provisioning.test.ts
  - id: openwiki-source-fe5bad314b3fc436410eb4b1
    resource: repo://tests/unit/user-access.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-07T03:53:19.438Z" }
---

# Workflow: Granting and Revoking Access

A person gets access to a school one of two ways, and both end in a single
`profile_tenant_memberships` row. If they already have a profile, an admin seats them over the
RLS-scoped client and Postgres decides whether the write stands. If they have never signed up — and
they cannot have a profile, because `profiles.clerk_user_id` is `not null unique`
([L72-L81](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L72-L81)) — the
grant is parked on a Clerk invitation and applied by the webhook, the only service-role path in the
application.

What the flow is built against is not an error message. It is a **profile with no membership**.
`app_private.can_access_tenant()` resolves purely from memberships joined to an active profile
([L379-L391](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L379-L391)),
so every RLS-scoped read succeeds with an empty set, `withTenantAccess` folds the verdict to
`no-tenant-access`, and the screens tell the person they belong to no school. The gap between
"profile written" and "membership written" is therefore the only thing worth designing around.

## The default posture: an active viewer with no membership

A new profile is written **active** off the Clerk user event — `role = viewer` when a self sign-up,
`is_active: true` either way ([L93-L101](../../modules/auth/data/provisioning.ts#L93-L101)). There is
no separate activation step.

The posture therefore rests on the **absence of a membership plus a least-privileged role**, not on
the flag. Any account without a membership reads the unassigned pool (write policy 1, below): the
name and email of everyone who has signed up and holds no school. Nothing else follows from it,
because policy 1 is the only policy that matches a tenantless profile.

Promoting and seating are one operation, and the ordering matters. `assignUserAccess` sets the role
*before* the membership, and when the membership INSERT fails it restores the prior role rather than
leaving a half-applied promotion. That matters precisely because the role alone buys pool writes:
a seat the admin stopped midway through could otherwise leave the person `admin`-badged, able to set
roles on every unassigned profile, while belonging to no school.

## The two entry points

```mermaid
flowchart TD
    A["admin submits /users/new"] --> B["authorizeAdminCaller<br/>resolveTrustedRole === admin"]
    B --> C["findUserByEmail<br/>(escaped ILIKE + exact re-check)"]
    C -- found --> D["setTargetRole<br/>UPDATE profiles"]
    D -- "0 rows" --> DEN["denied"]
    D -- ok --> E{"already a member?"}
    E -- yes --> DONE1["assigned, alreadyMember"]
    E -- no --> F["INSERT membership<br/>is_default false"]
    F -- "42501" --> G["restorePriorRole<br/>→ denied"]
    F -- ok --> DONE2["assigned"]
    C -- not-registered --> H["inviteUser (Clerk)<br/>grant on publicMetadata"]
    H -- "accepted: user.created" --> I["webhook verifies signature"]
    I --> J["INSERT profiles<br/>role from grant or viewer<br/>is_active true"]
    J --> K["ensure_profile_tenant_membership<br/>lock · zero-gate · is_default true"]
    K -- "23505" --> OK["accepted"]
    K -- other error --> R["throw → 500 → Clerk retries"]
```

Both entry points live in one Server Action,
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
[`createUserAction`](../../app/(dashboard)/users/new/actions.ts#L113-L163), which is in `app/` and
not in a module because it composes `tenancy`'s write with `auth`'s Clerk call and neither module's
`data/` layer may import the other (rule 8). No business rule lives there: validation is
`modules/tenancy/domain/userAccess.ts`, the write is [`modules/tenancy/data/users.ts`](../../modules/tenancy/data/users.ts),
the invitation is [`modules/auth/data/invitations.ts`](../../modules/auth/data/invitations.ts).

Task-shaped and shared with the neighbours: the grant parser and the invitation call belong to the
[auth module](../modules/auth-and-provisioning.md), the write policies to
[data model and RLS](../architecture/data-model-and-rls.md), and role definitions to
[tenant scoping and role authority](./tenant-scoping-and-role-authority.md). What follows is the
ordering, which works with two different clients and two different trust models.

## Path 1: seating a registered person

`assignUserAccess` runs two statements, not one transaction — PostgREST exposes no multi-statement
transaction, so ordering carries the safety. The role UPDATE goes **first** because it is the safer
half to stop after: if the membership INSERT then fails, the person holds a changed role but no
access to any school, rather than access at a role nobody chose.

The failure handling is where the real reasoning sits
([L325-L352](../../modules/tenancy/data/users.ts#L325-L352)). A membership INSERT failure runs a
compensating role restore, because policy 2 below matches a profile with **no** memberships: a
half-applied promotion to `admin` would otherwise widen access the admin never finished granting.
The restore is best-effort, not a transaction: if it fails too, the state is what it would have been
without the attempt and the log is the only trace. Real atomicity would take a `security invoker`
function of the kind Path 2 already uses, so this pair is the precedent to weigh before adding a
second statement anywhere.

A role UPDATE that matches zero rows is `denied`, not success: PostgREST reports a blocked UPDATE as
an empty result rather than an error, so the code selects the updated id and checks the row count.
This is the case that must be looked at rather than trusted to `error`.

## Path 2: inviting somebody who has never signed up

The grant's two namespaced keys are written into the invitation's `publicMetadata`, which Clerk
copies onto the user at sign-up and the webhook reads back. Trusting it rests on one property —
`publicMetadata` is settable only via Clerk's Backend API — so the person signing up cannot author
what arrives with them, and the webhook is honouring the *inviting admin's* authority. The parser is
all-or-nothing ([`invitationMetadata.ts` L53-L78](../../modules/auth/domain/invitationMetadata.ts#L53-L78)),
so a half-formed grant costs one manual assignment instead of handing out access nobody authorised.

`ignoreExisting` stays at its default false, so an address that already holds an account or a
pending invitation reports a `duplicate` rather than creating a second live invitation: two
invitations with different grants would let whichever email the person opens decide their access.

## Why the membership insert is one statement

[`ensure_profile_tenant_membership`](../../supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql#L1-L29)
exists for one reason: **a profile without a membership is an unusable account**, and a membership
insert that half-succeeds is not reported to anybody. Both deliveries for one profile are made
sequential by the `for update` row lock, so the zero-membership gate is a fact rather than a race
and `is_default: true` is correct by construction — true is right exactly when there are none. The
lock covers calls proposing *different* tenants too, which a check-then-insert over two round trips
would not.

The function is `security invoker` but `execute` is granted to `service_role` alone
([L31-L35](../../supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql#L31-L35)),
so RLS never evaluates inside it — safe only because nothing else can reach it.
`public.create_school` is the mirror image: also `security invoker`, granted to `authenticated` so
policies do fire, buying atomicity without moving the boundary ([ADR-006 P6](../../docs/adr/ADR-006-platform-admin-and-school-registry.md#L144-L154)).

A `23505` from this call is accepted rather than treated as failure, because a writer outside the
helper may have inserted the same row without taking the lock. Any other error is logged and
rethrown, so the route answers `500` and Clerk redelivers
([L131-L146](../../modules/auth/data/provisioning.ts#L131-L146); pinned by
[`auth-provisioning.test.ts`](../../tests/unit/auth-provisioning.test.ts)). That rethrow is also what
makes the repair reachable: the retry lands on the existing-profile branch, where the parsed grant
calls the same helper again.

## The admin write policies that make this the only route

Migration `20260904120000` is the whole reason assignment cannot be done with a hand-written query,
and its header records the hole it closed: the base SELECT policy matches a profile only when reader
and target share a tenant, so a profile with zero memberships was not merely unwritable but
**invisible** — no admin could list the people waiting to be assigned. Four additive policies fix
that, and each one constrains a different statement:

| Policy | Constraint it adds |
| --- | --- |
| 1 — read unassigned profiles | `current_role() = 'admin'` and the profile has no memberships |
| 2 — assign roles | `using` repeats policy 1's predicate or same-tenant; `with check` re-asserts `admin` |
| 3 — grant membership | `admin` **and** `can_access_tenant(tenant_id)` |
| 4 — revoke membership | the DELETE mirror of 3 |

Policy 3 is the one to preserve in any refactor: it stops an admin of school A from granting anyone
access to school B. Policy 4 exists so a mis-assignment never needs a DBA — without it policy 3 is a
one-way door. The scope decision is admin-only rather than admin+coordinator, because a coordinator
who could grant tenant access while only an admin could set roles would be a boundary that drifts.

Policy 1 is what makes the whole assignment reachable, and its exposure should be named rather than
assumed: the pool is **deliberately not scoped to the admin's own tenants** — an unassigned profile
has no tenant to scope by — so every admin reads the name and email of everyone who has signed up
and holds no access anywhere, and loses them the moment the profile is assigned.

Two consequences follow. First, the admin check in the action and on the page is usability plus
defence in depth, not the boundary — for the Postgres branch RLS refuses anyway. On the page it also
becomes an enablement problem: an admin with no school of their own is given an explicit empty
state, because every path from the form would end in policy 3's denial. Second, for the
**invitation** branch that check *is* load-bearing, because Clerk invitations have no RLS behind
them, which is why both places resolve the role through `resolveTrustedRole` and never
`resolveRouteRole` (the latter honours a `?role=` query override).

## The email lookup is part of the boundary

`assignUserAccess` sets the role on whatever row [`findUserByEmail`](../../modules/tenancy/data/users.ts#L147-L177)
returns, so the lookup tolerates nothing. `%`, `_` and `\` are escaped before the `ILIKE`, because
`_` is common in real addresses and an unescaped `john_doe@` also matches `johnXdoe@`. PostgREST
rewrites `*` to `%` before Postgres can escape it, so the residue is closed by re-checking
normalized exact equality afterwards — making the wrong outcome "no match found", which falls
through to the invitation path, rather than "the wrong person was granted access". `not-registered`
is ambiguous by design: no row *this caller can see* covers both "nobody signed up" and "they belong
to another school", and distinguishing them would leak other tenants' membership.

## Why the grant is not just a late seat

An admin can already do everything a grant does, so the grant's value is timing rather than
authority: it serves the person who has not signed up, and no statement can be written against a
profile that does not exist yet.

The narrowing is the point, and it is narrow on purpose. The helper fires only when the profile
holds **none**, so a grant can never add a second school or move somebody an admin already placed;
what it does allow is an admin authoring a grant onto an existing tenantless user through Clerk's
Backend API and having it applied ([L44-L56](../../modules/auth/data/provisioning.ts#L44-L56)). It
also reaches nothing else — the grant cannot write `role` into `platform_admins`, cannot confer the
operator role, and cannot seat the operator into a school. That boundary is the registry's, not
this workflow's ([rule 30](../../RULES.md#L120-L132)).

## First-member seating: the platform-admin special case

Someone has to seat a school's first admin, and every membership-scoped write needs a membership to
scope by, so `tenants` cannot even be read back by its creator. `20260906114735` adds a separate
axis for it — a row in `platform_admins`, deliberately not a fifth `profile_role`
([ADR-006 P2/P3](../../docs/adr/ADR-006-platform-admin-and-school-registry.md#L60-L67)) — plus a
first-member INSERT policy that is the one place assignment happens **outside** `createUserAction`
and has no policy 3 to lean on.

It carries `is_platform_admin()` and two row predicates: `profile_id <> current_profile_id()` (the
operator seats others, **never itself** — one self-INSERT would hand them everything
`can_access_tenant()` gates, the escalation ADR-006 P3 promises cannot happen) and
`not exists (memberships for that tenant)`. The second is racy under concurrent inserts, tolerable
only because the first holds regardless and the worst case is two seated members. Its subquery is
itself RLS-filtered, so narrowing the sibling platform-admin SELECT policy on memberships silently
weakens the INSERT policy.

That policy is **ungranted by any UI** — no screen holds the operator's session for a mid-state
insert — so the grant is issued by running the INSERT itself, and the role separately (policy 2 is
not in play for an operator, so nothing sets `profiles.role` for them). The self-exclusion means a
privileged operator still cannot seat themselves. Platform admin is **not** a shortcut past the
person gate either: `/schools/new` reads `getPlatformAdminSnapshot` and never a role resolver, so
holding `admin` at a school grants nothing there, and holding platform admin grants nothing on
`/users/new`. The sidebar keeps the two operations in separate lists for the same reason.

**Demo-account scoping is a special case, not the general rule.** `demo@tvicams.app` is a `viewer`
scoped to AKB and internal-only ([ADR-005](../../docs/adr/ADR-005-demo-account-tenant-scoping.md)):
a real 1:1 membership whose visibility comes from the row rather than from anything the person did.
It exists because the seed was written while this assignment path did not yet exist, and `?role=`
outranks the database role on it, which is why it never faces a panel.

## Revocation and deactivation

Revoking a grant is the admin's own operation (policy 4), and deleting the Clerk account does not do
it: `user.deleted` only sets `is_active = false`
([`deactivateProfileFromClerkUser`](../../modules/auth/data/provisioning.ts#L148-L167)). The row and
its memberships stay, because a hard delete would cascade or orphan every FK pointing at
`profiles.id` — batches, documents, activity log — and destroy the compliance trail. Two things
survive on purpose, and both are the design rather than gaps: the person still *looks* seated in a
membership list, and no reactivation path exists — a second `user.created` cannot happen and the
update branch never touches `is_active`, so flipping it back and revoking the membership are both
manual writes.

`current_profile_id()` already requires `is_active = true`, so a deactivated profile immediately
loses every tenancy: role checks, `can_access_tenant` and `is_platform_admin` all read through it,
and the platform role goes silently too. The pool read goes with them, which is the one upside of a
posture with no flag of its own.

## Failure modes

- **Active, with no role and no membership.** The default posture. No grant, a malformed grant, or a
  mis-issued seat all end here without an error. Cheap for a `viewer` — it is only the pool; a
  promotion to `admin` that never got its membership is the wider one, which is what the role
  restore exists to catch.
- **Profile written, membership not.** Recovered by the next delivery carrying a grant; permanent
  only if nothing delivers one.
- **Seat landing in the wrong school.** Prevented by the role-first ordering, the exact-match recheck
  behind the lookup, and policy 3. The nearer trap is copying one layer's INSERT into the other: the
  admin path's client is RLS-scoped, so an empty membership list there means "none this admin can
  see", and trusting it writes a second `is_default` row that makes landing depend on row order.
  Only the service-role caller sees the whole truth and may write `true`.
- **Leaving platform admin unrevoked.** Nothing expires it and the sidebar keeps offering the
  school-registry rows, so it is removed by a statement like the one that granted it.
- **`200` on a write error.** Terminal for that delivery, because it is the `500` that makes Clerk
  deliver the repair.
- **Deactivated person read as a member.** The membership list is still populated; only the
  `is_active` predicates save it.

## Tests and their limits

[`auth-provisioning.test.ts`](../../tests/unit/auth-provisioning.test.ts) pins the RPC name and
arguments, the accepted `23505`, and the logged-then-rethrown other error, all against a mocked
service client. [`user-access.test.ts`](../../tests/unit/user-access.test.ts) pins the all-or-nothing
grant parse and the `ILIKE` escaping.

Nothing exercises the webhook route, the two-statement seat, or the first-member grant against a
database, so the compensation and every predicate above must be checked by reading the SQL.
Real-Supabase isolation tests are outstanding (rule 35).
