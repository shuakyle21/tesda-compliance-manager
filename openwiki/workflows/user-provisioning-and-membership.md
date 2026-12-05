---
type: workflow
title: "Workflow: Provisioning a Person — Webhook Profile, One Atomic Membership, Deactivation"
description: How a Clerk identity becomes a profiles row as viewer (or with an invited grant), how the one membership insert is made safe against concurrent deliveries, why deactivation is a soft flag, and why the registry path that seats a school's first member is a separate screen.
tags: [workflow, provisioning, webhook, membership, clerk, deactivation, tenantless, atomicity]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-05T03:58:21.008Z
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
  - id: openwiki-source-fc8bca54fd802af39662de6c
    resource: repo://supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql
  - id: openwiki-source-13117a840913dd27670d0422
    resource: repo://supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql
  - id: openwiki-source-c25ad52388e27abc8c91b43f
    resource: repo://tests/unit/auth-provisioning.test.ts
  - id: openwiki-source-fe5bad314b3fc436410eb4b1
    resource: repo://tests/unit/user-access.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-05T03:58:21.008Z" }
---

# Workflow: Provisioning a Person

Provisioning is everything that happens between a Clerk account existing and a
`profile_tenant_memberships` row existing — and everything that happens when the account goes away.
The failure mode the flow is built against is not an error message: it is a signed-in person with a
`profiles` row and **no** membership. `app_private.can_access_tenant()` resolves purely from memberships
([canonical migration](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L379-L391)),
so every RLS-scoped read succeeds with an empty set, `withTenantAccess` folds the verdict to
`no-tenant-access`, and the screens tell them they belong to no school.

Three schema facts fix the shape before any code does. `profiles.clerk_user_id` is `not null unique`
([L72-L81](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L72-L81)), so no
profile row can exist before the Clerk account. There is no INSERT policy on `profiles` at all, so the
anon client cannot create one. And deactivation is a flag, never a delete, so nothing removes a profile
once created. What follows from all three is that **the only profile writer is
the service-role webhook**, and the only membership a provisioner writes is the first one.

## The path

```mermaid
sequenceDiagram
    participant Admin as Inviting admin
    participant Clerk
    participant Hook as webhook route (service role)
    participant Prov as auth data provisioning.ts
    participant DB as Postgres

    Admin->>Clerk: invitation with tvicamsRole / tvicamsTenantId
    Clerk->>Hook: user.created, signed body
    Hook->>Hook: verifyWebhook or 400
    Hook->>Prov: upsertProfileFromClerkUser(public_metadata)
    Prov->>DB: INSERT profiles, role = grant or viewer, is_active true
    Prov->>DB: ensure_profile_tenant_membership (lock, zero-gate, is_default true)
    Note over Hook: later delivery or user.updated<br/>reaches the repair branch instead
    Note over Hook: user.deleted sets is_active = false
```

## The webhook

[`POST /api/webhooks/clerk`](../../app/api/webhooks/clerk/route.ts) is unauthenticated by design: the
body is signed and verified against `CLERK_WEBHOOK_SIGNING_SECRET`, and a verification failure answers
`400`. The repo's middleware does not gate `/api/*` on a session, so no exclusion is needed for Clerk to
reach it. It is also the **only** application path that uses the service-role client — no Clerk session
exists at `user.created`, so RLS has nothing to scope by.

Only two outcomes matter operationally: finish, or fail loudly. Everything inside the handler is wrapped
so any thrown write error becomes a `500`, which is what makes Clerk redeliver. A `200` on a failed write
is terminal for that delivery.

## Grant, or no grant

[`upsertProfileFromClerkUser`](../../modules/auth/data/provisioning.ts#L58-L106) inserts with
`role: grant?.role ?? 'viewer'` and `is_active: true`, and calls the membership helper **only when a
grant parsed**. A self sign-up gets `viewer` and no membership: the sign-up copy already promises that
an administrator will assign school and role, so self sign-up must never confer tenant access.

The grant travels on the invitation's `publicMetadata` and is read back here. Trusting it rests on one
property — `publicMetadata` is settable only through Clerk's Backend API, so the person signing up
cannot author what arrives with them — and the parser is all-or-nothing, so a half-formed grant costs an
admin one manual assignment instead of handing out access nobody authorised
([`invitationMetadata.ts` L18-L78](../../modules/auth/domain/invitationMetadata.ts#L18-L78)). The
invitation-side mechanics belong to the [auth module](../modules/auth-and-provisioning.md); what
matters here is that the webhook honours the *inviting admin's* authority and is the single exception to
"provisioning never grants tenant access".

On the existing-profile branch only `full_name`/`email` are written. Role and `is_active` are absent from
that column list, so no Clerk profile edit and no re-delivered `user.updated` can silently re-grant
authority. The grant is parsed before the branch because the update path needs it as a **repair** input,
not as a new decision.

## The membership insert has to be one statement

[`ensure_profile_tenant_membership`](../../supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql#L4-L29)
locks the profile row `for update`, returns if any membership exists, and otherwise inserts with
`is_default: true`. The lock is the point: it gives every call for one profile a single serialization
point, *including calls proposing different tenants*, and it makes `true` correct by construction — true
is right exactly when there are none.

The state it replaced was a check-then-insert over two round trips, where two deliveries could both
observe an empty set and write two defaults, leaving the person landing in whichever order Postgres
returned. The RPC is `security invoker` but granted to `service_role` alone
([L31-L35](../../supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql#L31-L35)),
so RLS never evaluates inside it — safe only because nothing else can reach it. `public.create_school`
is the deliberate mirror: also invoker, but granted to `authenticated` so policies do fire inside it, and
it buys atomicity without moving the boundary ([ADR-006 P6](../../docs/adr/ADR-006-platform-admin-and-school-registry.md)).

A `23505` is accepted rather than treated as failure, because a writer outside this helper may have
inserted the same membership without the lock. Any other error is logged and rethrown, so the route
answers `500` and Clerk retries ([L123-L146](../../modules/auth/data/provisioning.ts#L123-L146); pinned
by [`auth-provisioning.test.ts`](../../tests/unit/auth-provisioning.test.ts)).

## Repair, and what it deliberately cannot do

A `user.created` that inserts the profile and then fails at the membership is recoverable only because
the retry lands on the existing-profile branch, where a parsed grant runs the helper again. The repair
therefore hangs off that branch, not the insert one.

State the narrowing exactly: the helper writes a membership only when the profile holds **none**, so a
grant can never add a second school or move someone an admin already placed. What it does allow is an
admin authoring a grant onto an existing tenantless user through Clerk's Backend API and having it
applied — the same actor, the same intent, outside the app
([provisioning.ts L44-L56](../../modules/auth/data/provisioning.ts#L44-L56)).

## The bootstrap problem: a school with no members

Every membership-scoped write needs a membership to scope by. `tenants` has no INSERT policy and its
SELECT policy is membership-scoped, so a school that has just been created cannot even be read back by
the person who created it — creation genuinely needs an actor outside the tenant boundary. ADR-006
supplies that actor as a separate axis: a **platform admin**, a row in `platform_admins`, which is
deliberately not a fifth `profile_role` ([P2/P3](../../docs/adr/ADR-006-platform-admin-and-school-registry.md)).
The role is deny-all by RLS-with-no-policies, so it can never be self-granted through the application;
conferring it is a statement run against the project (rule 36).

Seating then needs its own INSERT policy, because the admin policy requires `can_access_tenant()` and a
platform admin belongs to no tenant. [The first-member policy](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql#L311-L352)
carries two predicates and both stay load-bearing: `profile_id <> current_profile_id()` — the operator
seats others, never itself, or one INSERT would hand them everything `can_access_tenant()` gates — and
`not exists (… memberships for that tenant)`. The second is racy; that is tolerable only because the
first holds anyway and the worst case is two seated members. Its subquery is itself RLS-filtered, so
narrowing the sibling "Platform admins can read tenant memberships" SELECT policy silently weakens the
INSERT policy.

Two consequences follow, and both are the design rather than gaps:

- **There is no enabled path from "school created" to "school seated".** `create_school` writes
  `tenants` and `tenant_qualifications` only. The operator then opens `/users/new` **in their own
  session**, which resolves their *tenant* role through `getProfileSnapshot`; a platform admin with no
  membership reads `not-found` there and is turned away as `denied`. The seat happens when they insert
  the membership row directly — nothing in the UI issues it. The first-member policy is therefore live
  and load-bearing, but unexercised by application code.
- **Platform admin is not a shortcut past the person gate.** Holding it grants nothing on `/users/new`;
  holding `admin` at some school grants nothing on `/schools/new`
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
  ([`schools/new/page.tsx`](../../app/(dashboard)/schools/new/page.tsx)). The sidebar keeps the two
  rows in separate lists for the same reason ([`Sidebar.tsx`](../../modules/shell/ui/Sidebar.tsx#L105-L124)).

There is also no DELETE counterpart: revoking is the school admin's operation (policy 4), and the
operator seats the first admin and steps back out. Read the policy set in
[Tenant Isolation and RLS](../architecture/tenant-isolation-and-rls.md) before touching either.

## Deactivation

`user.deleted` sets `is_active = false` and never deletes
([`deactivateProfileFromClerkUser`](../../modules/auth/data/provisioning.ts#L148-L167)). A hard delete
would cascade or orphan every FK pointing at `profiles.id` — batches, documents, activity log — and
destroy the compliance trail. `current_profile_id()` already filters `is_active = true`, so the profile
immediately loses all tenancy: every role check, `can_access_tenant` and `is_platform_admin` reads
through it, and the platform role is revoked silently too.

Two things survive. The row and its role stay, so the person still *looks* seated, and **the membership
rows are left in place**. A lookup therefore still lists schools a deactivated person belongs to while
`can_access_tenant` is false for them. Revoking a membership is separate and admin-driven; deleting the
Clerk account does not do it. There is no reactivation path either — a second `user.created` cannot
happen, and the update branch never touches `is_active`, so flipping it back is a manual write.

## Failure modes

- **Profile written, membership not.** A tenantless member, invisible to same-tenant reads and folded to
  `no-tenant-access`. Recovered by the next delivery carrying a grant; permanent only if nothing
  delivers one.
- **Non-idempotent replay.** Replaying `user.created` for an existing profile is safe by construction —
  the insert branch is unreachable, role and `is_active` are untouched, and the helper is idempotent. The
  residual risk is the mirror image: a replay carrying a grant *upgrades* a self sign-up into the invited
  school.
- **`200` on a write error.** Terminal for that delivery, because it is the `500` that makes Clerk
  deliver the repair.
- **Malformed grant.** Parsed to `null`, so the person lands as `viewer` with no school — recoverable,
  never partial.
- **Seating through the webhook instead of by hand.** Nothing records the role in `platform_admins`, so a
  grant can only ever create a tenant membership; it cannot make anyone the operator.
- **Deactivated person read as a member.** The membership list is still populated; only the `is_active`
  predicates save it.

## Tests and their limits

[`auth-provisioning.test.ts`](../../tests/unit/auth-provisioning.test.ts) pins the RPC name and its
arguments, the accepted `23505`, and the logged-then-rethrown other error — all against a mocked service
client. [`user-access.test.ts`](../../tests/unit/user-access.test.ts) pins the all-or-nothing grant parse
and the `ILIKE` escaping.

**Nothing exercises the webhook route or the seating path against a database**, so the compensation and
the first-member predicates must be checked by reading the SQL. Real-Supabase isolation tests are
outstanding (rule 35).
