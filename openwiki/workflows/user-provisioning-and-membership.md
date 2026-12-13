---
type: workflow
title: "Workflow: Granting, Activating, and Revoking a Person's Access"
description: The two ways a person gains access to a school — an admin seating a registered profile over RLS with a role-first pair of compensating statements, and an invitation whose grant the service-role webhook applies after its signature check through one atomic membership function — plus the unassigned-pool posture, revocation and deactivation, and the hardened policies of unapplied migration 20261117120000 that narrow both.
tags: [workflow, provisioning, membership, invitations, webhook, rls, deactivation, atomicity, security-hardening]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T09:51:35.844Z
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
  - id: openwiki-source-c06996997d123afe275c62d8
    resource: repo://docs/security/FINDINGS.md
  - id: openwiki-source-8758b08542d46f2287a41256
    resource: repo://docs/security/REMEDIATION_PLAN.md
  - id: openwiki-source-2c2bee480a0d8469c64bf3d6
    resource: repo://docs/security/VERIFICATION_REPORT.md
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
  - id: openwiki-source-5daac74a025cc0c7c162bd20
    resource: repo://supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql
  - id: openwiki-source-31f7f51a25516927ce196213
    resource: repo://supabase/rollbacks/20261117120000_harden_profile_and_membership_policies.rollback.sql
  - id: openwiki-source-c60dfc38cf2db74c9a788a69
    resource: repo://supabase/tests/profile_membership_concurrency.test.sh
  - id: openwiki-source-ed98be7f7e2df3acabd22362
    resource: repo://supabase/tests/profile_membership_hardening.test.sql
  - id: openwiki-source-c25ad52388e27abc8c91b43f
    resource: repo://tests/unit/auth-provisioning.test.ts
  - id: openwiki-source-fe5bad314b3fc436410eb4b1
    resource: repo://tests/unit/user-access.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-13T09:51:35.844Z" }
---

# Workflow: Granting and Revoking Access

A person gets access to a school one of two ways, and both end in a single
`profile_tenant_memberships` row. If they already have a profile, an admin seats them over the
RLS-scoped client and Postgres decides whether the write stands. If they never signed up — and
they cannot have a profile, because `profiles.clerk_user_id` is `not null unique`
([L72-L81](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L72-L81)) — the
grant is parked on an invited Clerk user's metadata and applied by the webhook, the only
service-role path in the application.

What the flow is built against is not an error message. It is a **profile with no membership**.
`app_private.can_access_tenant()` resolves purely from memberships joined to an active profile
([L379-L391](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L379-L391)),
so every RLS-scoped read succeeds with an empty set, `withTenantAccess` folds the verdict to
`no-tenant-access`, and the screens tell the person they belong to no school. The gap between
"profile written" and "membership written" is therefore the only thing worth designing around.

**Read this page in two tenses.** Migration
[`20261117120000_harden_profile_and_membership_policies.sql`](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql)
is the security remediation item 1.1 that rewrites the profile and membership policy surface and
adds four `security definer` boolean helpers plus two triggers, a partial index and column
privileges. It is **written and verified locally but NOT applied** — its own header says so
([L9-L12](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L9-L12))
and applying it needs owner approval under [rule 36](../../RULES.md#L133-L147). So "today" means
the applied policy set from `20260904120000` and `20260906114735`; "after the migration" means the
narrower checks that file writes, and every one of those claims is
**local-only until it lands**. The marker that settles it is the migration ledger, not a file
header ([operation of the ledger](../operations/live-supabase-and-migrations.md)); the register of
what is open and what a rollback re-opens is on
[Audit and Remediation Status](../security/audit-and-remediation-status.md).
`users.ts` is written to be correct on both sides of that line, and one `is_default` decision is
deliberately deferred to the day it lands.

## The default posture: an active viewer with no membership

A new profile is written **active** off the Clerk user event — `role = viewer` when a self sign-up,
`is_active: true` either way ([L93-L101](../../modules/auth/data/provisioning.ts#L93-L101)). There is
no separate activation step.

The posture therefore rests on the **absence of a membership plus a least-privileged role**, not on
the flag. A tenantless profile reads the unassigned pool and nothing else, and promoting plus
seating is one operation whose ordering matters.

`assignUserAccess` sets the role *before* the membership, and when the membership INSERT fails it
restores the prior role rather than leaving a half-applied promotion. That compensation matters
precisely because the role alone buys pool writes — both the applied policy and the hardened one
are keyed on `current_role() = 'admin'` and match tenantless profiles — so a seat the admin stopped
midway through could otherwise leave the person `admin`-badged, able to set roles on every
unassigned profile, while belonging to no school.

## The two entry points

```mermaid
flowchart TD
    A["admin submits /users/new"] --> B["authorizeAdminCaller<br/>resolveTrustedRole must be admin"]
    B --> C["findUserByEmail<br/>escaped ILIKE plus exact re-check"]
    C -- found --> D["setTargetRole<br/>UPDATE profiles role and name"]
    D -- "0 rows" --> DEN["denied — an RLS-refused UPDATE returns zero rows, not an error"]
    D -- error --> WS["writeFailureSnapshot<br/>42501 is denied, anything else sync-failed"]
    D -- ok --> E{"already a member?"}
    E -- yes --> DONE1["assigned, alreadyMember"]
    E -- no --> F["INSERT membership<br/>is_default false"]
    F -- error --> G["restorePriorRole<br/>then denied or sync-failed"]
    F -- ok --> DONE2["assigned"]
    C -- not-registered --> H["inviteUser via Clerk<br/>grant on publicMetadata"]
    H -- "user.created" --> I["verifyWebhook<br/>400 on a bad signature"]
    I --> J["upsertProfileFromClerkUser<br/>service client; role from grant or viewer"]
    J --> K["ensure_profile_tenant_membership<br/>lock, zero-gate, is_default true"]
    K -- "23505" --> OK["accepted"]
    K -- "other error" --> R["throw, 500, Clerk retries"]
    R --> J
```

Both entry points live in one Server Action,
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
[`createUserAction`](../../app/(dashboard)/users/new/actions.ts#L113-L163), which is in `app/` and
not in a module because it composes `tenancy`'s write with `auth`'s Clerk call and neither module's
`data/` layer may import the other (rule 8). No business rule lives there: validation is
[`modules/tenancy/domain/userAccess.ts`](../../modules/tenancy/domain/userAccess.ts), the write is
[`modules/tenancy/data/users.ts`](../../modules/tenancy/data/users.ts), the invitation is
[`modules/auth/data/invitations.ts`](../../modules/auth/data/invitations.ts).

The invite branch is reached only when the lookup reports `not-registered`, and the action's
translation is exhaustive over every snapshot — so a `denied` from Postgres stops there and never
falls through to Clerk.

Task-shaped and shared with the neighbours: the grant parser and the invitation call belong to the
[auth module](../modules/auth-and-provisioning.md), the policy text to
[data model and RLS](../architecture/data-model-and-rls.md) and the runtime client rules to
[tenant isolation](../architecture/tenant-isolation-and-rls.md), and role definitions and the
seat's own predicates to [tenancy](../modules/tenancy.md). What follows is the ordering, which works
with two different clients and two different trust models.

## Path 1: seating a registered person

`assignUserAccess` runs two statements, not one transaction — PostgREST exposes no multi-statement
transaction, so ordering carries the safety. The role UPDATE goes **first** because it is the safer
half to stop after: if the membership INSERT then fails, the person holds a changed role but no
access to any school, rather than access at a role nobody chose.

The failure handling is where the real reasoning sits
([L325-L352](../../modules/tenancy/data/users.ts#L325-L352)). A membership INSERT failure runs a
compensating role restore, because the profile policies match a profile with **no** memberships: a
half-applied promotion to `admin` would otherwise widen access the admin never finished granting.
The restore is best-effort, not a transaction: if it fails too, the state is what it would have been
without the attempt and the log is the only trace. Real atomicity would take a `security invoker`
function of the kind Path 2 already uses, so this pair is the precedent to weigh before adding a
second statement anywhere. Even the restore cannot be relied on in every race: two admins assigning
the same new person at once leave the loser's role landed with no undo, because the person now
belongs to the other admin's school (finding F-29, unfixed until plan item 3.2).

**A refused write has three shapes, and only two of them are errors.** An UPDATE blocked by a
policy's `using` clause is not an error in PostgREST — the row simply does not match and zero rows
come back — so `setTargetRole` selects the updated id and treats an empty result as `denied`, never
as success. A blocked `with check` raises `42501`, which is the same refusal. Anything else is a
broken write, `sync-failed`. [`writeFailureSnapshot`](../../modules/tenancy/data/users.ts#L240-L253)
draws that second line once and for both statements, so neither can report a refusal as a failure
or the reverse.

Two refinements sit between these sentences. A role UPDATE when the person is already a member of
the chosen school still runs, so the banner can truthfully say the role was updated and access
already existed. And the UPDATE writes `full_name` only as a **fill**: `fullNamePatch` supplies the
admin-typed name when the profile has none, and never overwrites a name the person set on their own
Clerk account ([L256-L263](../../modules/tenancy/data/users.ts#L256-L263)).

## Path 2: inviting somebody who has never signed up

The grant's two namespaced keys are written into the invitation's `publicMetadata`, which Clerk
copies onto the user at sign-up and the webhook reads back. Trusting it rests on one property —
`publicMetadata` is settable only via Clerk's Backend API — so the person signing up cannot author
what arrives with them, and the webhook is honouring the *inviting admin's* authority. The parser is
all-or-nothing ([`invitationMetadata.ts` L53-L78](../../modules/auth/domain/invitationMetadata.ts#L53-L78)),
so a half-formed grant costs one manual assignment instead of handing out access nobody authorised.

Because that metadata is the only narrowing left once RLS is bypassed, **the signature check has to
precede the service client**. `verifyWebhook(req)` runs before any event is inspected and validates
the body against `CLERK_WEBHOOK_SIGNING_SECRET`; on failure it logs and returns `400` with nothing
downstream seen ([L20-L26](../../app/api/webhooks/clerk/route.ts#L20-L26)). The route is
unauthenticated by design — Clerk is calling, and `/api/*` sits outside the session gate — so
without that call the endpoint would be a public "write me a profile, with whatever grant you like"
API. Only after it does the route extract `public_metadata` and call
`upsertProfileFromClerkUser`.

`ignoreExisting` stays at its default false, so Clerk refuses with its `duplicate_record` code and
the action reports `duplicate` rather than creating a second live invitation: two invitations
carrying different grants would let whichever email the person opens decide their access
([L38-L83](../../modules/auth/data/invitations.ts#L38-L83)). The banner has to be true in two
situations at once, because the lookup behind it is RLS-scoped — a pending invitation, *or* an
account at a school this admin cannot see, which after the migration includes every person who
already belongs to another school. So it says "already has an account or a pending invitation, so
nothing was sent" and sends the admin to the platform operator rather than to an inbox that may hold
nothing ([`CreateUserForm.tsx` L62-L78](../../modules/tenancy/ui/CreateUserForm.tsx#L62-L78)).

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
policies do fire, buying atomicity without moving the boundary
([ADR-006 P6](../../docs/adr/ADR-006-platform-admin-and-school-registry.md#L144-L154)).

A `23505` from this call is accepted rather than treated as failure, because a writer outside the
helper may have inserted the same row without taking the lock. Any other error is logged and
rethrown, so the route answers `500` and Clerk redelivers
([L131-L146](../../modules/auth/data/provisioning.ts#L131-L146); pinned by
[`auth-provisioning.test.ts`](../../tests/unit/auth-provisioning.test.ts)). That rethrow is also what
makes the repair reachable: the retry lands on the existing-profile branch, where the parsed grant
calls the same helper again. A `200` on a failed membership is therefore terminal — it is the `500`
that buys the second attempt.

## The admin write policies, before and after the hardening

Migration `20260904120000` is why assignment cannot be done with a hand-written query, and its
header records the hole it closed: the base SELECT policy matches a profile only when reader and
target share a tenant, so a profile with zero memberships was not merely unwritable but
**invisible** — no admin could list the people waiting to be assigned. Four additive policies fix
that, and each constrains a different statement:

| Policy | Constraint it adds |
| --- | --- |
| 1 — read unassigned profiles | `current_role() = 'admin'` and the profile has no memberships |
| 2 — assign roles | `using` repeats policy 1's predicate or same-tenant; `with check` re-asserts `admin` |
| 3 — grant membership | `admin` **and** `can_access_tenant(tenant_id)` |
| 4 — revoke membership | the DELETE mirror of 3 |

Every one of those predicates is a subquery evaluated **as the caller**, under the caller's RLS.
"This profile has no membership" therefore means "no membership I can see", and an admin sees only
their own schools — so everybody in every other school, and the platform admin (who has no school by
design), looked unassigned. Policy 2 wrote only `role` because the table-wide UPDATE grant let it
reach any column, including the `clerk_user_id` login link. On today's database that is the
posture.

After the migration the same four statements keep their shape and gain four
`security definer`, boolean-only helpers in `app_private` that see every row, one per question
([L76-L133](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L76-L133)):

| Helper | Question it answers |
| --- | --- |
| `profile_has_any_membership` | does this person belong to any school, anywhere |
| `profile_is_platform_admin` | operator, and never filtered on `is_active` |
| `profile_is_active` | can this person be seated at all |
| `caller_is_admin_over_all_schools_of` | am I an admin, and is every school of theirs one of mine (no school passes) |

Policy 1 becomes active-only, genuinely unassigned, and never a platform admin. Policy 2 stays
admin-only over *all* of a person's schools — roles are still global (F-03), so a person who works
at two schools is editable by neither admin alone — and it repeats `using` verbatim in `with check`
so a row cannot be moved out of scope by the same statement. Policy 3 adds active, not-a-platform-admin
and no-school-anywhere. Column privileges then remove the table-wide UPDATE and leave
`role`, `is_active`, `full_name`.

Two consequences follow, and they are the operationally important ones.

**A school admin can no longer add someone who already works at another school.** Under the applied
policies they could, and the person's global role (chosen by the other school) then applied to the
new one. After the migration that is a platform-operator step until per-school roles exist.

**An admin can no longer deactivate a person who has no school yet.** Because `with check` repeats
`using`, setting `is_active = false` on a pool row would stop it being a *visible* pool row. Seat
them first, then deactivate — and the refusal arrives as `denied`, which is the same banner a
genuine permission problem gets, so the desk has no way to tell the two apart.

Policy 3 and policy 4 still matter exactly as before: policy 3 stops an admin of school A from
granting anyone access to school B, and policy 4 exists so a mis-assignment never needs a DBA —
without it policy 3 is a one-way door. The scope decision is admin-only rather than
admin+coordinator, because a coordinator who could grant tenant access while only an admin could set
roles would be a boundary that drifts.

The pool itself is **deliberately not scoped to the admin's own tenants** — an unassigned profile has
no tenant to scope by — so every admin reads the name and email of everyone who has signed up and
holds no access anywhere, and loses them the moment the profile is assigned. Both migrations'
headers flag that as the exposure and point at a narrower exact-email lookup instead (F-01 residual,
plan 3.7).

The admin check in the action and on the page is usability plus defence in depth, not the boundary —
for the Postgres branch RLS refuses anyway. On the page it also becomes an enablement problem: an
admin with no school of their own is given an explicit empty state, because every path from the
form would end in policy 3's denial. For the **invitation** branch that check *is* load-bearing,
because Clerk invitations have no RLS behind them, which is why both places resolve the role through
`resolveTrustedRole` and never `resolveRouteRole` (the latter honours a `?role=` query override).

### Applying it, and the way back

The policy text is only as good as the deployment step, and this one is deliberately manual: the
file is a checked-in migration, applying it is the owner's own action under
[rule 36](../../RULES.md#L133-L147), and it has never run on a real stack —
[`profile_membership_hardening.test.sql`](../../supabase/tests/profile_membership_hardening.test.sql)
executes on a plain local Postgres 16 for exactly that reason. Nothing here may be described as the
live posture until the ledger says so, and `pnpm test` passing proves nothing about the database.

The way back is
[`20261117120000_harden_profile_and_membership_policies.rollback.sql`](../../supabase/rollbacks/20261117120000_harden_profile_and_membership_policies.rollback.sql).
It lives outside `supabase/migrations/` on purpose so it is never auto-applied, and it is
all-or-nothing: it drops the new policies and helpers and restores the old policy text verbatim.
Part of the way back is worse than either state, because the new policies call helpers the partial
rollback would have dropped. Its header carries the price — rolling it back returns the project to
F-01 Critical, so it is for a broken assign-user flow and the Add user screen should be switched off
in the same breath.

## The email lookup is part of the boundary

`assignUserAccess` sets the role on whatever row [`findUserByEmail`](../../modules/tenancy/data/users.ts#L147-L177)
returns, so the lookup tolerates nothing. `%`, `_` and `\` are escaped before the `ILIKE`, because
`_` is common in real addresses and an unescaped `john_doe@` also matches `johnXdoe@`. PostgREST
rewrites `*` to `%` before Postgres can escape it, so the residue is closed by re-checking
normalized exact equality afterwards — making the wrong outcome "no match found", which falls
through to the invitation path, rather than "the wrong person was granted access".

`not-registered` is ambiguous by design: no row *this caller can see* covers "nobody signed up",
"they belong to another school", and "they are a platform admin" — after the migration the last two
are the same answer for a school admin. Distinguishing them would leak other tenants' membership.
The lookup also selects the membership join, so a person's `tenantIds` list is equally
RLS-scoped, which is what makes the `alreadyMember` short-circuit safe: it can only ever say yes
about a school the caller can already see.

## Why the grant is not just a late seat

An admin can already do everything a grant does, so the grant's value is timing rather than
authority: it serves the person who has not signed up, and no statement can be written against a
profile that does not exist yet.

The narrowing is the point, and it is narrow on purpose. The helper fires only when the profile
holds **none**, so a grant can never add a second school or move somebody an admin already placed;
what it does allow is an admin authoring a grant onto an existing tenantless user through Clerk's
Backend API and having it applied ([L44-L56](../../modules/auth/data/provisioning.ts#L44-L56)). It
also reaches nothing else — the grant cannot write `role` into `platform_admins`, cannot confer the
operator role and cannot seat the operator into a school. That boundary is the registry's, not this
workflow's ([rule 30](../../RULES.md#L102-L112)).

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

The migration rewrites that policy to the same terms as policy 3 — active person, not a platform
admin, no school anywhere — and rewrites the operator's pool read onto the definer helper, so "may I
see this unassigned profile" no longer depends on which sibling membership rows a policy happens to
show ([L296-L333](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L296-L333)).
The added predicates do not narrow any real flow, because the pool the operator can read is exactly
this set; what they stop is attaching somebody who already works elsewhere, whose global role would
then apply in the new school too.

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

## The central failure mode: the two writers disagree on `is_default`

Both paths insert the same table, and they write **opposite** values on purpose. The webhook's
helper writes `true`; [`grantMembership`](../../modules/tenancy/data/users.ts#L271-L303) writes
`false` and carries a comment saying the "obvious" one-line change is the trap. Copying an insert
across the two layers is the mistake to make once and then spend a day on: **it creates a second
default and lands the wrong school with no error anywhere.**

The reason is which set "empty" refers to. In the admin path the client is RLS-scoped, so an empty
membership list is the *caller's* view — an admin of school A sees an empty list for somebody at
school B — while in the webhook it is the whole truth, because the service client bypasses RLS.
Nothing in the schema forbids a second default row either: `unique (tenant_id, profile_id)` is the
only constraint
([L83-L90](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L83-L90)).
"Which school does this person land in" is
`memberships.find(m => m.is_default) ?? memberships[0]`
([L80-L97](../../modules/tenancy/data/tenancy.ts#L80-L97)), so a second flagged row turns landing
into PostgREST row order — and `defaultTenantId` decides where links and legacy redirects send the
person. An admin-side `true`, believing a scoped-empty list, is enough.

After the migration the insert policy guarantees the person has no other school, so `true` would
also be correct — and is then the better value, because the partial unique index
`profile_tenant_memberships_one_default_per_profile` starts protecting it. The rule on the day it
lands is to switch the value *because the policy guarantees it*, not because a test went green.

The migration also closes the gap from the database side rather than the client's, because the index
alone cannot: with `false` on both, it does not object. The policy check runs on the statement
snapshot, so two admins of different schools can both see "no school" under READ COMMITTED; the
`after insert` trigger
[`serialize_first_membership`](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L405-L467)
locks the person's profile row, re-checks as a fresh statement, and raises `42501` with
"This person already belongs to a school." It acts only for the `authenticated` role (read from the
`role` setting, since `current_user` is the definer owner), after the policies so a refused insert
never takes the lock, and it shares the profile-row lock with `ensure_profile_tenant_membership`.
The loser's `42501` is a refusal and therefore arrives as `denied` — and, per F-29, its role change
stays behind.

## Revocation and deactivation, and how they differ from a role change

Three operations get called "removing access" and they behave completely differently.

**A role change** is policy 2, one UPDATE on `profiles`: the person keeps the seat, keeps every
membership, and only what they may do inside it changes. It writes nothing to
`profile_tenant_memberships`, which is why it is the statement that has to be compensated when the
membership it was promoting for never lands.

**Revocation** is policy 4 — a DELETE on the membership, `admin` plus `can_access_tenant(tenant)`
and nothing else, unchanged by the migration. The person keeps the profile, the role and any other
school. It is the admin's own operation and, unusually, the repair route as well: somebody the new
rules block because they belong to another school is released by deleting the membership the caller
can see, after which they are an ordinary pool row again and can be seated here. Revoking the last
membership returns the person to the unassigned pool *with whatever role they hold*, so a revoked
`admin` is bigger than a fresh `viewer` and policy 2 still reaches them.

**Deactivation** is the flag, and the two paths onto it are different. The Clerk `user.deleted`
event sets `is_active = false` and revokes nothing
([`deactivateProfileFromClerkUser`](../../modules/auth/data/provisioning.ts#L148-L167)). The row and
its memberships stay, because a hard delete would cascade or orphan every FK pointing at
`profiles.id` — batches, documents, activity log — and destroy the compliance trail. An admin can
also flip the flag by hand, but only on somebody who already has a school: policy 2 refuses a pool
row (see above), so an unassigned person has to be seated first.

What both variants share is that nothing is deleted, so the person still *looks* seated in a
membership list, and there is no reactivation path: a second `user.created` cannot happen and the
update branch never touches `is_active`, so clearing the flag and revoking the membership are manual
writes. `current_profile_id()` already requires `is_active = true`
([L353-L365](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L353-L365)), so
a deactivated profile immediately loses every tenancy — role checks, `can_access_tenant` and
`is_platform_admin` all read through it, and the platform role goes silently too, because the
`profile_is_platform_admin` helper is deliberately not filtered on the flag. The pool read goes with
them, which is the one upside of a posture with no flag of its own.

Deactivation is therefore **stronger** than revocation and considerably less visible: a revoke is
undone by re-seating, a deactivation needs the account to still exist and has no UI at all. It is
also stronger than a downgrade — a demoted `admin` still reads the unassigned pool, and until the
migration runs still writes it — so stripping the role is not containment.

## Failure modes

- **Active, with no role and no membership.** The default posture. No grant, a malformed grant, or a
  mis-issued seat all end here without an error. Cheap for a `viewer` — it is only the pool; a
  promotion to `admin` that never got its membership is the wider one, which is what the role
  restore exists to catch.
- **Two default memberships.** The cross-layer copy above. Silent by construction; only the landing
  becomes arbitrary.
- **Signature check after the payload read.** A forged body accepted with a `viewer` role and no
  grant still creates a real profile, and the repair needs the real webhook to rediscover it.
- **Profile written, membership not.** Recovered by the next delivery carrying a grant; permanent
  only if nothing delivers one, or if an error is answered `200` instead of `500`.
- **Seat landing in the wrong school.** Prevented by the role-first ordering, the exact-match recheck
  behind the lookup, and policy 3; after the migration, also by the serialization trigger, which
  turns a lost race into a visible `denied` rather than a second membership.
- **The migration making an expected write fail.** A second-school assignment, an unassigned
  deactivation and a seat of an inactive person all start refusing the day it is applied. None of
  them is announced in the UI beyond the generic `denied` banner, so the desk has to know.
- **A partial rollback.** Leaves the new policies pointing at dropped helpers; there is no
  half-applied state.
- **Leaving platform admin unrevoked.** Nothing expires it and the sidebar keeps offering the
  school-registry rows, so it is removed by a statement like the one that granted it.
- **Deactivated person read as a member.** The membership list is still populated; only the
  `is_active` predicates save it.

## Tests and their limits

Three layers exist, and the important point is which of them is live.

*Application.* [`auth-provisioning.test.ts`](../../tests/unit/auth-provisioning.test.ts) pins the RPC
name and arguments, the accepted `23505` and the logged-then-rethrown other error, all against a
mocked service client. [`user-access.test.ts`](../../tests/unit/user-access.test.ts) pins the
all-or-nothing grant parse and the `ILIKE` escaping. Nothing exercises the webhook route, the
two-statement seat or the first-member grant against a database — including the signature check,
which is ordered in code and nowhere asserted.

*Policy, but only locally.*
[`profile_membership_hardening.test.sql`](../../supabase/tests/profile_membership_hardening.test.sql)
makes each persona's case by doing what PostgREST does — `request.jwt.claims` plus `set local role
authenticated` — inside a rolled-back transaction, and every denial asserts *which kind* of refusal
it was (`zero`, `rls`, `perm`) and that both tables are unchanged. It covers the pool read, the
column privileges, the seat, the unique index and the trigger, plus the service-role paths that must
keep working. The
[verification report](../../docs/security/VERIFICATION_REPORT.md#L75-L100) records 89 of 89 cases
passing with the migration and 42 failing without it — the proof the suite detects the vulnerability.

*Concurrency.* [`profile_membership_concurrency.test.sh`](../../supabase/tests/profile_membership_concurrency.test.sh)
runs two READ COMMITTED sessions against a throwaway database, parks the first on an advisory-lock
gate with its insert uncommitted, confirms with `pg_blocking_pids` that the second is waiting on that
specific session, releases it, and requires exactly one membership and a `42501` carrying the
trigger's own message from the loser.

The limits: everything above is local, neither SQL file has run on a real local Supabase stack
(`supabase db reset`), and **until the migration is applied none of it protects the hosted project**.
The compensation, the pool predicates and the trigger must be checked by reading the SQL, not
assumed from the running database, and real-Supabase isolation tests are still outstanding
(rule 35).
