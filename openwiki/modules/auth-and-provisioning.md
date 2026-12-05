---
type: module
title: Auth Module — Identity, Trusted Role and Service-Role Provisioning
description: How the auth module treats Clerk as identity only — the four data helpers and requireAuthenticatedUser as the one hard gate, redirect sanitization and session_exists handling, resolveTrustedRole over profiles.role as the sole authority, and the signature-verified Clerk webhook that is the only service-role path, provisioning profiles as viewer and deactivating on delete.
tags: [auth, clerk, provisioning, webhook, gate, service-role, invitation]
sources:
  - id: openwiki-source-1f0a12ecb6e407c4e68e28d8
    resource: repo://app/(dashboard)/layout.tsx
  - id: openwiki-source-0555213af97e8aa00bf4b119
    resource: repo://app/(dashboard)/schools/new/actions.ts
  - id: openwiki-source-75140e138296a68cc258200e
    resource: repo://app/(dashboard)/schools/new/page.tsx
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-79e2020a0930b43798845956
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx
  - id: openwiki-source-34483bdeb5950b355468581b
    resource: repo://app/(dashboard)/tenant-access.ts
  - id: openwiki-source-20d1ca31256bf756f33f5462
    resource: repo://app/(dashboard)/tenant-scope.ts
  - id: openwiki-source-6e6cc525e98e274ad6c10b29
    resource: repo://app/(dashboard)/users/new/actions.ts
  - id: openwiki-source-c03196c12ed34c5537bd329f
    resource: repo://app/(dashboard)/users/new/page.tsx
  - id: openwiki-source-10b3652cdf3b3671bcca6980
    resource: repo://app/api-docs/page.tsx
  - id: openwiki-source-b7d17004edb699b9eb5177e1
    resource: repo://app/api/openapi.json/route.ts
  - id: openwiki-source-c0ad955c03733d7d70ef6ec6
    resource: repo://app/api/webhooks/clerk/route.ts
  - id: openwiki-source-08782e1b7077ef07824427d4
    resource: repo://app/sign-in/%5B%5B...sign-in%5D%5D/layout.tsx
  - id: openwiki-source-d9ee1df1a1fa6105c9c562bf
    resource: repo://app/sign-in/%5B%5B...sign-in%5D%5D/sign-in-page.tsx
  - id: openwiki-source-6d7c67f575c1c25ce311b374
    resource: repo://app/sign-up/%5B%5B...sign-up%5D%5D/page.tsx
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-4afc6c67d0142492979e14f5
    resource: repo://lib/supabase/service.ts
  - id: openwiki-source-ef35f26971a6d0a70c82ba10
    resource: repo://modules/auth/data/auth.ts
  - id: openwiki-source-485aa6e8f0db9dbe43144a50
    resource: repo://modules/auth/data/invitations.ts
  - id: openwiki-source-2aff630ed0688d80b1b707c8
    resource: repo://modules/auth/data/provisioning.ts
  - id: openwiki-source-3da0446fc6c5da744a43e0a3
    resource: repo://modules/auth/data/role.ts
  - id: openwiki-source-fff5b0f28701e5c247650fab
    resource: repo://modules/auth/domain/oauthSignIn.ts
  - id: openwiki-source-d8c97a76fddda28591be8a4c
    resource: repo://modules/auth/domain/redirectUrl.ts
  - id: openwiki-source-8a957fbe8858dc98cb72f611
    resource: repo://modules/auth/domain/sessionExists.ts
  - id: openwiki-source-128693abfd554d0f93b3a906
    resource: repo://modules/auth/ui/SignUpModal.tsx
  - id: openwiki-source-e942cb2f2c6b2538f046eef6
    resource: repo://proxy.ts
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-03656dd9cbbc89345a506c19
    resource: repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql
  - id: openwiki-source-13117a840913dd27670d0422
    resource: repo://supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql
  - id: openwiki-source-c25ad52388e27abc8c91b43f
    resource: repo://tests/unit/auth-provisioning.test.ts
  - id: openwiki-source-e1c58fb209c8aac5e0abb15d
    resource: repo://tests/unit/display-role.test.ts
  - id: openwiki-source-5bc4f9b38f499221e4ccd2ab
    resource: repo://tests/unit/oauth-sign-in.test.ts
  - id: openwiki-source-34d1790c8509224339ebf77e
    resource: repo://tests/unit/redirect-url.test.ts
  - id: openwiki-source-14ec284a27da0fe167f9a1ef
    resource: repo://tests/unit/session-exists.test.ts
verified:
  - by: openwiki/0.9.0
    at: 2026-12-05T03:58:21.008Z
generated: { by: "openwiki/0.9.0", at: "2026-12-05T03:58:21.008Z" }
---
# Auth Module — Identity, Trusted Role and Service-Role Provisioning

**Clerk is identity, never authority.** It supplies a verified `userId` and nothing else; authority
is `profiles.role`, the column RLS reads. A signed-in user with no profile row therefore has no role
at all, and every caller narrows to read-only `viewer`. This module does exactly two things: get a
person from anonymous to a gate that passes, and get a profile row written behind them. What that
row then permits belongs to [Tenancy](tenancy.md) and
[Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md); the
admin-side flow is [User Provisioning and Membership](../workflows/user-provisioning-and-membership.md);
the route tree that hosts the gate is
[Next.js Routing and the Request Path](../architecture/nextjs-routing-and-request-path.md).

The odd combination in this page is not an accident. The same module holds the *interactive* surface
(`ui/`, sign-in) and the *unauthenticated* surface (`api/webhooks/clerk`, `data/provisioning.ts`).
Sign-in runs before any session exists; provisioning also runs before any session exists. Both are
this module's business by construction.

## The gate: `requireAuthenticatedUser`

[`modules/auth/data/auth.ts`](../../modules/auth/data/auth.ts#L1-L22) is four helpers over Clerk:
`getCurrentUser()` and `getAuthPayload()` (exposing `currentUser()` and `auth()`), `getAuthUserId()`
returning `auth().userId`, and `requireAuthenticatedUser()` — read the id, `redirect('/sign-in')`
when it is absent, otherwise return it as a non-nullable `string`.

**It is not the gate because it is called often — it is the gate because everything else is soft.**
Two callers hard-redirect through it: the first statement of `app/(dashboard)/layout.tsx` and
`app/api-docs/page.tsx`, which sits outside the route group. Every other consumer uses
`getAuthUserId()` and handles `null`: `tenant-scope.ts`, `tenant-access.ts`, `/schools/new` (page and
action), `/users/new` (page and action), the billing and report pages, and the sign-in layout.
`app/api/openapi.json/route.ts` also uses the soft read but answers `401` instead of redirecting,
because a redirect is meaningless to a machine.

The rule to keep: a Server Component that *renders* under a denial calls `requireAuthenticatedUser`;
a caller that converts identity into a status or snapshot calls `getAuthUserId`. Swapping the soft
read into a rendering page lets the tree render before the gate resolves.

Consequences worth internalising:

- Because a module's `data/` is private ([rule 8](../../RULES.md#L37-L43), `[lint]`) and only `app/`
  may fetch from any module's `data/`, **only `app/` can call the gate at all**. A
  `modules/x/ui/*Page.tsx` cannot protect itself; its `app/` route must.
- The gate returns an **id, not a profile**. The layout's next lines read the profile through
  `getProfileSnapshot` and `resolveTrustedRole`; a failed read yields `dbRole = null`, an honest
  menu, and nothing widened (rule 1: hiding is usability, RLS is the boundary).
- `createRouteMatcher` is deprecated in favour of this per-render shape, which is why
  [`proxy.ts`](../../proxy.ts) stamps `x-pathname` and gates nothing. A route outside `(dashboard)`
  is unguarded until it adds its own call.

```mermaid
flowchart TD
    Req["Request"] --> Where{"inside the (dashboard) group?"}
    Where -->|yes| Gate["layout.tsx line 1<br/>requireAuthenticatedUser()"]
    Gate -->|"no userId"| SI["redirect /sign-in"]
    Gate -->|userId| Shell["shell + profile snapshot + page"]
    Where -->|"no: /sign-in, /api/*, /api-docs"| Own["soft id read, or a gate the route adds"]
```

*One hard gate, one route group. Everything else is the caller's own responsibility.*

## Sign-in and sign-up

`SignInCard` in `app/sign-in/[[...sign-in]]/sign-in-page.tsx` is driven by Clerk's `useSignIn()`: the
UI is owned here, Clerk owns the auth. The layout above it is the mirror case — it reads
`getAuthUserId()` and `redirect('/')` when the visitor already holds a session. `/sign-up` owns no
screen: its `page.tsx` forwards to `/sign-in?sign_up=1`, which seeds the modal's open state.

`SignUpModal` deliberately does **not** call `setActive()` on completion; at `status === 'complete'`
it switches to a `done` step promising that an administrator will assign school and role. A fresh
self sign-up has neither, so activating a session into an empty dashboard would explain nothing.

### Redirect sanitization

`redirect_url` arrives in the query string, so it is attacker-controlled.
[`sanitizeRedirectUrl`](../../modules/auth/domain/redirectUrl.ts#L12-L24) is pure and returns `"/"`
unless the trimmed value is a genuine same-origin path: one leading slash, no `//`, no backslash, no
scheme after the first slash. That closes the open-redirect failure — the user authenticates against
the real app and is handed to an attacker's site wearing the app's credibility. Four traps, each of
which a browser resolves off-site:

| Input | Browser treats it as | Rejection |
| --- | --- | --- |
| `https://evil.com` | absolute URL | not a leading slash |
| `//evil.com` | protocol-relative origin | double slash |
| `/\evil.com` | normalizes to `//evil.com` | any backslash |
| `javascript:` / `data:` | executed / inline document | scheme in the remainder |

`evil.com` and `dashboard` also fall back to `/` — a scheme-less host is not a same-origin path.
[`tests/unit/redirect-url.test.ts`](../../tests/unit/redirect-url.test.ts) pins each trap, the
whitespace trim, and the pass-through of `/batches?tab=2`. The sanitized value is the single place to
get right: `SignInCard` uses it for both the signed-in `router.push` destination and the
`redirectUrl` handed to Clerk's OAuth start.

### `session_exists` is a forwarding case, not an error

A sign-in begun while the browser already holds a live session (another tab) comes back from Clerk as
a `400` with `errors[].code === 'session_exists'`, delivered either in the result object or thrown.
Showing it puts a red wall in front of a user who is in fact signed in.
[`isSessionExistsError`](../../modules/auth/domain/sessionExists.ts#L9-L12) scans `errors[]` and
returns `false` for a bare `Error`, `null` or an empty array
([test](../../tests/unit/session-exists.test.ts)). `SignInCard` checks it at six handlers — password,
MFA, device verification, Google SSO, account create, submit — and each calls `continueExistingSession()`
rather than setting the error string.

The Google path is orchestrated by [`startGoogleSignIn`](../../modules/auth/domain/oauthSignIn.ts#L26-L39)
with a fake-able client. Its load-bearing detail: a stale `status` from an abandoned attempt must be
**awaited**-cleared with `reset()` first, because `sso()` silently declines to start when it sees a
non-empty status and surfaces no error. [`tests/unit/oauth-sign-in.test.ts`](../../tests/unit/oauth-sign-in.test.ts)
models the mutable field rather than call order, so an un-awaited `reset()` fails as it did in
production.

## The webhook: unauthenticated by design, signed by Clerk

[`app/api/webhooks/clerk/route.ts`](../../app/api/webhooks/clerk/route.ts#L20-L26) has no session to
check — Clerk is calling. It verifies the body signature with `verifyWebhook()` against
`CLERK_WEBHOOK_SIGNING_SECRET` and answers `400` on failure. The middleware matcher already covers
`/api(.*)`, so no `proxy.ts` exclusion is needed. Signature verification is the whole authentication
story, which is why the route is safe without the gate.

| Event | Effect |
| --- | --- |
| `user.created` | insert a `profiles` row — `viewer` unless an invitation grant parses |
| `user.updated` | sync `full_name`/`email`, then repair a missing invitation membership |
| `user.deleted` | set `is_active = false` |

### Why this is the one service-role path

`user.created` arrives before the person has ever signed in, so there is no session to scope a query
by. [`lib/supabase/service.ts`](../../lib/supabase/service.ts#L16-L24) bypasses RLS entirely, and
`SUPABASE_SERVICE_ROLE_KEY` is read nowhere outside that file — unprefixed by `NEXT_PUBLIC_`, per
[rule 3](../../RULES.md#L28-L31), whose enforcement level is `[review]`: `eslint.config.mjs` encodes
no zone for it, so a second importer is a review obligation, not a lint failure.

The client throws when either variable is missing rather than degrading to `anon` — a silent anon
fallback would make the write fail on RLS with a far less obvious error than a boot-time throw.
Because `data/provisioning.ts` is the only consumer, the module owns the whole no-session surface:
whoever calls it runs with RLS bypassed, so the client's own `where` clauses are the only narrowing
left, and a caller outside the webhook is a security change, not a refactor.

### The provisioning rules

[`data/provisioning.ts`](../../modules/auth/data/provisioning.ts#L58-L106) reads the profile by
`clerk_user_id` first, then branches. The insert writes `role: grant?.role ?? 'viewer'` and
`is_active: true`.

- **Self sign-up grants nothing.** No grant means `viewer` and no membership row — correct by
  construction, since the sign-up copy promises an admin assignment, so self sign-up must never
  confer tenant access.
- **Update never re-grants role or `is_active`.** Neither is in the update's column list, so no Clerk
  profile edit — and no re-delivered `user.updated` — can change what a person may do.
- **Membership is written only when the profile holds none.** `ensureTenantMembership()` calls the
  `security invoker` `ensure_profile_tenant_membership` RPC
  ([migration](../../supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql#L1-L35)),
  which locks the profile row (`for update`), returns early if *any* membership exists, and inserts
  with `is_default: true`. One transaction, one serialization point per profile: an existing
  membership always wins, a grant can never add a second school or move a seated person, and the
  zero-membership gate is what makes `is_default: true` honest. A duplicate key (`23505`) is accepted
  because only a writer outside the helper can produce one against that lock; **any other error is
  logged and rethrown**. The RPC is executable by `service_role` alone, so RLS is never a question
  here ([test](../../tests/unit/auth-provisioning.test.ts#L57-L85)).
- **Delete deactivates, never hard-deletes.** A cascade or orphaned FK would destroy the compliance
  audit trail, and `current_profile_id()` already filters `is_active = true`, so access stops at the
  next request while history survives.
- **The rethrow is load-bearing.** A swallowed error would produce the worst state available: a
  signed-in Clerk user with no profile row, hence `null` role, failing predicates, an empty
  dashboard, and nobody able to say why. `500` hands the problem to Clerk's retry.

### Failure is visible because `user.updated` repairs it

The retry is only useful because the update path re-attempts the membership: fixed once, a membership
insert that failed on `user.created` used to be permanent — it logged, the route still answered
`200`, Clerk never retried, and every later delivery returned before reading the grant. That
narrowing is the exact statement of the never-re-grant invariant: a membership is written **only when
there is none**, so an admin can still seat a tenantless profile through Clerk's Backend API and still
cannot overwrite anything set here.

### Why invitation metadata can be trusted

`profiles.clerk_user_id` is `not null unique`, so no profile exists before a person signs up — an
admin inviting a stranger has nothing to write a role onto. `createUserAction` uses that split: when
nobody has signed up with the address it falls through to
[`inviteUser`](../../modules/auth/data/invitations.ts#L64-L83), which parks the grant on the Clerk
invitation's `publicMetadata`; Clerk copies it onto `User.publicMetadata` at sign-up.

It is trusted for one reason: `publicMetadata` is writable **from the Backend API alone**, never from
the client, so the signing-up person cannot author or tamper with what arrives. What the webhook
honours is the inviting admin's authority — the single exception to "provisioning never grants tenant
access", still an admin assignment, merely made before the account existed.
[`parseInvitationGrant`](../../modules/auth/domain/invitationMetadata.ts#L67-L78) is strict and
all-or-nothing under namespaced keys: a half-formed grant is `null`, costing one manual assignment,
where a partial apply could hand out access nobody authorised.

That reasoning holds only while the invitation path is admin-gated, and it is — but not by RLS:
`inviteUser` writes to *Clerk*, which never sees a Postgres policy. `authorizeAdminCaller` in
`users/new/actions.ts` therefore resolves the caller's profile and checks `resolveTrustedRole` against
`'admin'` *before* the invitation branch — never `resolveRouteRole`, whose `?role=` override would let
any signed-in user claim admin. A `not-found` snapshot is `denied` for the same reason: no row, no
role.

`inviteUser` also keeps `ignoreExisting` off, so a second invitation for one address is reported
(`duplicate`) rather than created: two live invitations carrying different grants would make *which
link is clicked* decide access.

## Applying an invitation, end to end

```mermaid
sequenceDiagram
    participant Admin
    participant Action as createUserAction
    participant Clerk
    participant Hook as Clerk webhook route
    participant Prov as provisioning.ts
    participant DB as Postgres
    Admin->>Action: name, email, role, school
    Action->>Action: authorizeAdminCaller (trusted role = admin)
    alt nobody signed up with that address
        Action->>Clerk: invitation with publicMetadata grant
        Clerk->>Hook: user.created, signed
    else profile exists
        Action->>DB: assign role + membership directly
    end
    Hook->>Hook: verifyWebhook
    Hook->>Prov: upsertProfileFromClerkUser with public_metadata
    Prov->>DB: insert profiles row, role from grant or viewer
    Prov->>DB: ensure_profile_tenant_membership only if no membership
```

*Invitation is the only path that arrives carrying a grant; everything else lands tenantless.*

## Failure modes worth knowing

- **No profile row yet.** `userId` real, `current_profile_id()` NULL, every predicate fails, reads
  return zero rows. Correct, and it looks like a broken dashboard — which is why `/users/new` exists.
- **Provisioning fails.** The rethrow keeps it visible; a swallowed one would be permanent.
- **Profile read fails in the layout.** `role` is `null` and the tenant list empty — the menu shrinks
  honestly.
- **Deactivated profile.** `auth().userId` still returns, so the layout and page render; only RLS
  denies. Deactivation is not a sign-out.
- **`session_exists` treated as an error.** The user is stuck on a red card while already signed in.
- **A redirect value passed to navigation unsanitized.** Open redirect.
- **A new route outside `(dashboard)` without its own gate.** Unauthenticated until someone adds the
  call; nothing in `proxy.ts` catches it.

## Where not to look for authority

`publicMetadata` is not role authority and neither is any token claim — that workflow owns the
detail. Read the shape once, though: `resolveTrustedRole(entity.role)` is the DB column only; the
Clerk fallback was removed because the dashboard read metadata while the sidebar read the DB, showing
one admin as `ADMIN` and `VIEWER` on the same screen (audit I5). `resolveRouteRole`,
`resolveDisplayRole` and `toOfficeRole` layer a `?role=` preview on top so any caller can preview
*up*; the least-privileged fallback is `viewer`, never a write-enabled variant
([test](../../tests/unit/display-role.test.ts#L15-L62)). **Redirects and writes gate on
`resolveTrustedRole`, never on the preview value.**
