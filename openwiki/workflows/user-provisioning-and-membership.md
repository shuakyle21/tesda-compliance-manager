---
type: workflow
title: "Workflow: Provisioning, Seating, and Revoking a Person"
description: The lifecycle from Clerk sign-up to a usable account — the active, roleless, tenantless profile the webhook writes, the invitation grant applied by one atomic service-role function, the admin's two-statement seat over RLS, and the platform admin's unrouted first-member INSERT, each with the invariant it holds and the failure it leaves behind.
tags: [workflow, provisioning, membership, invitations, webhook, atomicity, deactivation, platform-admin]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-08T07:57:49.887Z
---

# Workflow: Provisioning, Seating, and Revoking a Person

A person becomes a usable account in three steps that live in three different places, and only
one of them is an application screen. `user.created` writes the `profiles` row over the
service-role client; an admin at `/users/new` either seats that row or invites the person into it;
and a platform admin seats a new school's very first member with SQL at the console. The first and
third have no route of their own, which is why this is one workflow rather than three.

What the flow is built against is not an error message. It is a **profile with no membership**.
`app_private.can_access_tenant()` resolves purely from memberships joined to an active profile
([L379-L391](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L379-L391)),
so every RLS-scoped read succeeds with an empty set, `withTenantAccess` folds only an `ok` snapshot
to `no-tenant-access` ([access.ts L40-L57](../../modules/tenancy/domain/access.ts#L40-L57)), and the
screens tell the person they belong to no school. The gap between "profile written" and
"membership written" is therefore the only thing worth designing around.

## The default posture: an active profile with no role and no membership

`upsertProfileFromClerkUser` inserts every new profile **active**, and `role` comes from a grant or
from the code's own literal fallback of `viewer` — the column itself has no default
([L88-L101](../../modules/auth/data/provisioning.ts#L88-L101),
[L72-L80](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L72-L80)) — so a
self sign-up lands on the honest, least-privileged value rather than on a privileged one waiting to
be narrowed.

The posture rests on the **absence of a membership** plus a least-privileged role, not on the
flag. Any tenantless account reads the unassigned pool ([policy 1, below](#the-admin-write-policies-that-make-this-the-only-route)),
and nothing else follows, because policy 1 is the only policy that matches a tenantless profile.

Seating and promoting are one operation, and the ordering matters. `assignUserAccess` sets the role
*before* the membership and restores the prior role when the INSERT fails. That matters precisely
because the role alone buys pool writes: a seat abandoned midway could otherwise leave the person
`admin`-badged, able to set roles on every unassigned profile, while belonging to no school.

## The invitation path, end to end

```mermaid
sequenceDiagram
    autonumber
    participant Admin
    participant Action as createUserAction
    participant Clerk as Clerk Backend API
    participant Hook as /api/webhooks/clerk
    participant Provisioning as provisioning.ts
    participant DB as Supabase (service role)

    Admin->>Action: email, role, tenant
    Action->>Action: authorizeAdminCaller (resolveTrustedRole === admin)
    Action->>Action: findUserByEmail → not-registered
    Action->>Clerk: inviteUser, grant on publicMetadata
    Note over Clerk: role and tenantId are Backend-API-only<br/>so the signer cannot author them
    Clerk-->>Hook: user.created on acceptance
    Hook->>Hook: verifyWebhook against the signing secret
    Hook->>Provisioning: upsertProfileFromClerkUser(id, email, name, publicMetadata)
    Provisioning->>Provisioning: parseInvitationGrant — all or nothing
    Provisioning->>DB: INSERT profiles (role from grant or viewer, is_active true)
    Provisioning->>DB: ensure_profile_tenant_membership
    Note over DB: lock profile · zero-membership gate · is_default true
    DB-->>Provisioning: void, or 23505
    alt any other error
        Provisioning-->>Hook: throw
        Hook-->>Clerk: 500
        Clerk->>Hook: redelivered event
    end
```

The grant's two namespaced keys ride in the invitation's `publicMetadata`, which Clerk copies onto
the user at sign-up. Trusting it rests on one property — `publicMetadata` is settable only through
Clerk's Backend API — so the person signing up cannot author what arrives with them and the webhook
is honouring the *inviting admin's* authority. The parser is all-or-nothing
([L53-L78](../../modules/auth/domain/invitationMetadata.ts#L53-L78)), so a half-formed grant costs
one manual assignment instead of handing out access nobody authorised.

`ignoreExisting` stays at its default false, so an address that already holds an account or a
pending invitation reports a `duplicate` rather than creating a second live invitation: two
invitations with different grants would let whichever email the person opens decide their access.

**Why the membership insert is one statement.** `ensure_profile_tenant_membership` exists because
a profile without a membership is an unusable account, and a membership insert that half-succeeds
is reported to nobody. Both deliveries for one profile are made sequential by the `for update` row
lock, so the zero-membership gate is a fact rather than a race and `is_default: true` is correct by
construction — true is right exactly when there are none. The lock also covers calls proposing
*different* tenants, which a check-then-insert over two round trips would not.

The function is `security invoker` yet `execute` is revoked from `authenticated` and granted to
`service_role` alone
([L31-L35](../../supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql#L31-L35)),
so RLS never evaluates inside it — safe only because nothing else can reach it. `create_school` is
the mirror image: also `security invoker`, granted to `authenticated` so policies do fire, buying
atomicity without moving the boundary ([ADR-006 P6](../../docs/adr/ADR-006-platform-admin-and-school-registry.md#L144-L154)).

A `23505` from the helper is accepted rather than treated as failure, because a writer outside it
may have inserted the same row without taking the lock. Any other error is logged and rethrown, so
the route answers `500` and Clerk redelivers
([L131-L146](../../modules/auth/data/provisioning.ts#L131-L146); pinned by
[`auth-provisioning.test.ts`](../../tests/unit/auth-provisioning.test.ts)). That rethrow is what
makes the repair reachable: the retry lands on the existing-profile branch, where the parsed grant
calls the same helper again.

**The narrowing.** The helper fires only when the profile holds **none**, so a grant can never add
a second school or move somebody an admin already placed. What it does allow is an admin authoring
a grant onto an existing tenantless user through the Backend API and having it applied
([L44-L56](../../modules/auth/data/provisioning.ts#L44-L56)). It reaches nothing else: it cannot
write into `platform_admins`, cannot confer the operator role, and cannot seat the operator.

## The admin seat at `/users/new`

```mermaid
flowchart TD
    A["admin submits /users/new"] --> B["authorizeAdminCaller<br/>resolveTrustedRole === admin"]
    B --> C["findUserByEmail<br/>escaped ILIKE, then exact re-check"]
    C -- found --> D["setTargetRole<br/>role UPDATE, and name if blank"]
    D -- "0 rows" --> DEN["denied"]
    D -- ok --> E{"already a member?"}
    E -- yes --> DONE1["assigned, alreadyMember"]
    E -- no --> F["INSERT membership<br/>is_default false"]
    F -- "42501" --> G["restorePriorRole, then denied"]
    F -- ok --> DONE2["assigned"]
    C -- not-registered --> H["inviteUser, see diagram above"]
```

Both branches live in one Server Action,
[`createUserAction`](../../app/(dashboard)/users/new/actions.ts#L113-L163), which sits in `app/`
rather than a module because it composes `tenancy`'s write with `auth`'s Clerk call and neither
module's `data/` may import the other. No business rule lives there: validation is
[`userAccess.ts`](../../modules/tenancy/domain/userAccess.ts), the write is
[`users.ts`](../../modules/tenancy/data/users.ts), the invitation is
[`invitations.ts`](../../modules/auth/data/invitations.ts). Module detail belongs to
[auth and provisioning](../modules/auth-and-provisioning.md); the ordering is what follows.

`assignUserAccess` runs two statements, not one transaction — PostgREST exposes no multi-statement
transaction, so ordering carries the safety. The role UPDATE goes first because it is the safer
half to stop after: if the membership INSERT then fails, the person holds a changed role but no
access to any school ([L325-L352](../../modules/tenancy/data/users.ts#L325-L352)).

The failure handling is where the reasoning sits. A membership INSERT failure runs a compensating
role restore, because policy 2 below matches a profile with **no** memberships: a half-applied
promotion to `admin` would otherwise widen access the admin never finished granting. The restore is
best-effort, not a transaction — if it fails too, the state is what it would have been without the
attempt and the log is the only trace. Real atomicity would take a `security invoker` function of
the kind the invitation path already uses, so this pair is the precedent to weigh before adding a
second statement anywhere.

A role UPDATE matching zero rows is `denied`, not success: PostgREST reports a blocked UPDATE as an
empty result rather than an error, so the code selects the updated id and checks the row count.

## The first-member seat is not a route

```mermaid
flowchart LR
    P["platform admin<br/>/schools/new"] --> CS["createSchoolAction<br/>getPlatformAdminSnapshot"]
    CS --> RPC["create_school<br/>tenant, then qualifications, one transaction"]
    RPC --> ROW["tenants row, read back under a SELECT policy"]
    ROW --> MAN["manual SQL: INSERT profiles.role hand-set,<br/>then INSERT profile_tenant_memberships"]
    MAN --> POL["policy allows only a non-self profile<br/>into a tenant with no members"]
    POL --> ADM["school admin seated, /users/new becomes usable"]
    ADM --> U["later people via /users/new"]
```

Someone has to seat a school's first admin, and every membership-scoped write needs a membership to
scope by, so `tenants` cannot even be read back by its creator. `20260906114735` adds a separate
axis for it — a row in `platform_admins`, deliberately not a fifth `profile_role`
([ADR-006 P2/P3](../../docs/adr/ADR-006-platform-admin-and-school-registry.md#L60-L67), [rule 30](../../RULES.md#L120-L132))
— plus a first-member INSERT policy that is the one place assignment happens **outside**
`createUserAction` and has no policy 3 to lean on.

It carries `is_platform_admin()` and two row predicates: `profile_id <> current_profile_id()` (the
operator seats others, **never itself** — one self-INSERT would hand them everything
`can_access_tenant()` gates, the escalation ADR-006 P3 promises cannot happen) and
`not exists (memberships for that tenant)`. The second is racy under concurrent inserts, tolerable
only because the first holds regardless and the worst case is two seated members. Its subquery is
itself RLS-filtered, so narrowing the sibling platform-admin SELECT policy on memberships silently
weakens the INSERT policy.

**What is missing is the call, not the policy.** `create_school` writes `tenants` and
`tenant_qualifications` only, and `/users/new` resolves the caller through `getProfileSnapshot` —
which returns `ok` only when a profile row exists — then demands `resolveTrustedRole === 'admin'`.
Nothing resolves platform admin there, so an operator, who belongs to no tenant by design, is turned
away before the form. The seat is therefore issued by running the two INSERTs directly: the role
separately, because write policy 2 is an admin-only UPDATE that never matches an operator.

The old `findUserByEmail` + `assignUserAccess` route is closed to them by policy as well. Every
`profiles` write policy is keyed on `current_role() = 'admin'`, which an operator need not hold; the
unassigned-profile SELECT policy carries the same key; and the insert-time recheck runs under the
operator's own RLS view, so a profile they cannot see is not found and the action falls through to
the invitation branch — where an invitation grant cannot seat the operator either.

Platform admin is **not** a shortcut past the person gate: `/schools/new` reads
`getPlatformAdminSnapshot` and explicitly neither role resolver, and the sidebar keeps the two
operations in separate lists because the roles are different axes
([Sidebar.tsx L100-L124](../../modules/shell/ui/Sidebar.tsx#L100-L124)). It is also
deny-all by RLS-with-no-policies despite Supabase's default grants, so the role is conferred only
by a statement run against the project ([rule 36](../../RULES.md#L133-L147)).

## The admin write policies that make the route unique

Migration `20260904120000` is why assignment cannot be done with a hand-written query, and its
header records the hole it closed: the base SELECT policy matches a profile only when reader and
target share a tenant, so a profile with zero memberships was not merely unwritable but
**invisible** — no admin could list the people waiting to be assigned. Four additive policies fix
that, each constraining a different statement:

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

Policy 1 is what makes assignment reachable, and its exposure should be named: the pool is
**deliberately not scoped to the admin's own tenants** — an unassigned profile has no tenant to
scope by — so every admin reads the name and email of everyone who signed up and holds no access
anywhere, and loses them the moment the profile is assigned.

Two consequences follow. First, the admin check in the action and on the page is usability plus
defence in depth, not the boundary — for the Postgres branch RLS refuses anyway. On the page it
also becomes an enablement problem: an admin with no school is given an explicit empty state,
because every path from the form would end in policy 3's denial. Second, for the **invitation**
branch that check *is* load-bearing, because Clerk invitations have no RLS behind them — which is
why both places resolve the role through `resolveTrustedRole` and never `resolveRouteRole` (the
latter honours a `?role=` query override).

## The email lookup and the default flag

`assignUserAccess` sets the role on whatever row [`findUserByEmail`](../../modules/tenancy/data/users.ts#L147-L177)
returns, so the lookup tolerates nothing. `%`, `_` and `\` are escaped before the `ILIKE`, because
`_` is common in real addresses and an unescaped `john_doe@` also matches `johnXdoe@`. PostgREST
rewrites `*` to `%` before Postgres can escape it, so the residue is closed by re-checking
normalized exact equality afterwards — making the wrong outcome "no match found", which falls
through to the invitation, rather than "the wrong person was granted access". `not-registered` is
ambiguous by design: no row *this caller can see* covers both "nobody signed up" and "they belong
to another school", and distinguishing them would leak other tenants' membership.

Exactly one application writer sets the default flag and it is not this one. The invitation path's
service-role count is the whole truth, so it writes `is_default: true`; the admin path's client is
RLS-scoped, so an empty list there means "none this admin can see", and it writes `false`
unconditionally. `mapProfileRow` falls back to `memberships[0]` when nothing is flagged
([L80-L97](../../modules/tenancy/data/tenancy.ts#L80-L97)), so a person with one school still lands
in it — but copying the invitation path's `true` here would make the landing of someone in two
schools depend on row order.

## Revocation and deactivation

Revoking a grant is the admin's operation (policy 4), and deleting the Clerk account does not do it:
`user.deleted` only sets `is_active = false`
([`deactivateProfileFromClerkUser`](../../modules/auth/data/provisioning.ts#L148-L167)). The row and
its memberships stay, because a hard delete would cascade or orphan every FK pointing at
`profiles.id` — batches, documents, activity log — and destroy the compliance trail.

Two things survive on purpose, and both are the design rather than gaps: the person still *looks*
seated in a membership list, and no reactivation path exists — a second `user.created` cannot
happen and the update branch never touches `is_active`, so flipping it back and revoking the
membership are both manual writes.

`current_profile_id()` already requires `is_active = true`, so a deactivated profile immediately
loses every tenancy: role checks, `can_access_tenant` and `is_platform_admin` all read through it,
and the platform role goes silently too. The pool read goes with them, which is the one upside of a
posture with no flag of its own.

## Failure modes

- **Active, no role, no membership.** The default posture. No grant, a malformed grant, a mis-issued
  seat — or, as above, an operator correctly refused at `/users/new` — all end here without an
  error. Cheap for a `viewer`; a promotion that never got its membership is the wider one, which is
  what the role restore catches.
- **Profile written, membership not.** Recovered by the next delivery carrying a grant; permanent
  only if nothing delivers one.
- **Seat landing in the wrong school.** Prevented by the role-first ordering, the exact-match recheck,
  and policy 3. The nearer trap is copying one layer's INSERT into the other: an admin seat with
  `is_default: true` or a hand-written first-member INSERT that drops either predicate.

## What the tests pin

[`auth-provisioning.test.ts`](../../tests/unit/auth-provisioning.test.ts) fixes the RPC argument
names, the accepted `23505` and the rethrow against a mocked service client;
[`user-access.test.ts`](../../tests/unit/user-access.test.ts) fixes the grant parser and the ILIKE
escaping. Nothing exercises the webhook route, the two-statement seat, or the first-member INSERT
against a database, so the compensation and the seating predicates are verifiable only by reading
the SQL — [rule 35](../../RULES.md#L160-L163) still stands.