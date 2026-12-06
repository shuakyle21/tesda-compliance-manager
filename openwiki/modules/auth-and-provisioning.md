---
type: module
title: Auth Module — Identity Read, Trusted Role and Service-Role Provisioning
description: The auth module at code level — `getAuthUserId()` as the one identity entry point every caller narrows from, the sign-in/sign-up screens with OAuth verification and redirect sanitization, `role.ts` resolving the trusted role from `profiles.role`, and the signature-verified Clerk webhook whose service-role provisioning and invitation data layers are the only no-session writes.
tags: [auth, clerk, identity, gate, oauth-sign-in, provisioning, webhook, service-role, invitation, trusted-role]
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
  - id: openwiki-source-d9ee1df1a1fa6105c9c562bf
    resource: repo://app/sign-in/%5B%5B...sign-in%5D%5D/sign-in-page.tsx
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
  - id: openwiki-source-signin-verification
    resource: repo://tests/unit/sign-in-verification.test.ts
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
generated: { by: "openwiki/0.9.0", at: "2026-12-05T03:58:21.008Z" }
---
# Auth Module — Identity Read, Trusted Role and Service-Role Provisioning

**Clerk is identity, never authority.** The session yields a verified `userId` and nothing else;
authority is `profiles.role`, the column RLS reads. A signed-in user with no profile row therefore
has no role at all, and every caller narrows to read-only `viewer`. This module does exactly two
things: get a person from anonymous to a gate that passes, and get a profile row written behind
them. What that row then permits belongs to [Tenancy](tenancy.md) and
[Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md); the
admin-side flow is [User Provisioning and Membership](../workflows/user-provisioning-and-membership.md);
the route tree that hosts the gates is
[Next.js Routing and the Request Path](../architecture/nextjs-routing-and-request-path.md); Clerk
credentials, the webhook secret and signature verification are on
[External Integrations](../integrations/external-apis.md) and are not repeated here.

The odd combination is not an accident. The same module holds the *interactive* surface (sign-in,
`ui/SignUpModal.tsx`) and the *unauthenticated* surface (`api/webhooks/clerk`, `data/provisioning.ts`).
Sign-in runs before any session exists; provisioning also runs before any session exists. Both are
this module's business by construction.

## One identity entry point: `getAuthUserId`

[`modules/auth/data/auth.ts`](../../modules/auth/data/auth.ts#L1-L22) is the whole session surface:
`getCurrentUser()` and `getAuthPayload()` expose `currentUser()` and `auth()` unchanged,
`getAuthUserId()` returns `auth().userId`, and `requireAuthenticatedUser()` — see the next section —
is the same read plus a redirect. **Every other identity answer in the repo starts at
`getAuthUserId()`.** Ten call sites do exactly that and each narrows the `null` itself. Reaching for
`auth()` or `currentUser()` anywhere else is the smell to flag: it is how a second, subtly different
notion of "signed in" gets introduced, and it is what the gate exists to collapse.

`getAuthUserId()` also reads the id off the session without a Clerk Backend-API round-trip, which is
where the "ten call sites" stop being a nuisance and become a design: `tenant-access.ts` needs the
id and the profile snapshot, nothing that `getCurrentUser()` would fetch
([note at the call site](../../app/(dashboard)/tenant-access.ts#L23-L32)). Both
`tenant-access.ts` and `tenant-scope.ts` `.catch(() => null)` the call so a Clerk failure lands on
`unknown` — "we could not check" — rather than `none`, "you were never assigned a school".

### The hard gate is `requireAuthenticatedUser`

Read the id, `redirect('/sign-in')` when it is absent, otherwise return it as a non-nullable
`string`. It is not the gate because it is called often — it is called twice — it is the gate
because everything else is soft. Two callers use it: the first statement of
`app/(dashboard)/layout.tsx` and `app/api-docs/page.tsx`, which sits outside the route group. Every
other consumer uses `getAuthUserId()` and handles `null`: `tenant-scope.ts`, `tenant-access.ts`,
`/schools/new` (page and action), `/users/new` (page and action), the billing and report pages. A
machine route cannot afford a redirect, so `app/api/openapi.json/route.ts` takes the soft read and
answers `401`.

The rule to keep: a Server Component that *renders* under a denial calls `requireAuthenticatedUser`;
a caller that converts identity into a status or a snapshot calls `getAuthUserId`. Swapping the soft
read into a rendering page lets the tree render before the gate resolves.

Three consequences follow:

- A module's `data/` is private ([rule 8](../../RULES.md#L37-L43), `[lint]` via
  [`eslint.config.mjs`](../../eslint.config.mjs#L43-L48)) and only `app/` may fetch from any
  module's `data/`, so **only `app/` can call the gate at all**. A `modules/x/ui/*` component cannot
  protect itself; its `app/` route must.
- The gate returns an **id, not a profile**. The layout's next lines read the profile through
  `getProfileSnapshot` and resolve the role through `resolveTrustedRole`; a failed read yields
  `dbRole = null`, an honest menu, and nothing widened ([rule 1](../../RULES.md#L19-L21): hiding is
  usability, RLS is the boundary).
- `createRouteMatcher` is deprecated in favour of this per-render shape, which is why
  [`proxy.ts`](../../proxy.ts#L1-L9) only stamps `x-pathname` and gates nothing. A route outside
  `(dashboard)` is unguarded until it adds its own call.

```mermaid
flowchart TD
    Req["Request"] --> Where{"inside the (dashboard) group?"}
    Where -->|yes| Gate["layout.tsx line 1<br/>requireAuthenticatedUser()"]
    Gate -->|"no userId"| SI["redirect /sign-in"]
    Gate -->|userId| Shell["shell + profile snapshot + page"]
    Where -->|"no: /sign-in, /api/*, /api-docs"| Own["own getAuthUserId call,<br/>401, or nothing"]
```

*One hard gate, one route group. Everything else is the caller's own responsibility.*

## Sign-in and sign-up

`SignInCard` in `app/sign-in/[[...sign-in]]/sign-in-page.tsx` is driven by Clerk's `useSignIn()`:
the UI is owned here, Clerk owns the auth. The modal `SignUpModal` is the mirror image — the repo
owns the markup, `useSignUp()` owns the auth — and `/sign-up` forwards to `/sign-in?sign_up=1`, which
seeds the modal's open state. Both run before any session exists, so every input they read is
attacker-controlled and every failure they can produce is a UX failure before it is a security one.

`handleSignIn` awaits an optional `reset()` before `password()`, and only when a stale attempt is
already in flight; the [test](../../tests/unit/sign-in-verification.test.ts#L231-L253) pins the
call *order*, because resetting afterwards would leak the abandoned attempt into the new
verification. A `status` of `needs_second_factor` moves to the MFA step with a cleared code box and
the authenticator variant re-selected; `needs_client_trust` emails a device code and only then shows
the trust step — showing the code box for a mail that failed to send would strand the user.

`SignUpModal` deliberately does **not** call `setActive()` on completion; at `status === 'complete'`
it switches to a `done` step
([`SignUpModal.tsx`](../../modules/auth/ui/SignUpModal.tsx#L370-L382)) that says an administrator
will assign school and role. A fresh self sign-up has neither, so activating a session into an empty
dashboard would explain nothing. Its Google path
returns through the shared `/sign-in/sso-callback` handler and therefore *does* land on the
dashboard already signed in.

On completion the card calls `signIn.finalize()` with a navigate callback and pushes
`decorateUrl(target)`. Pushing the bare target would drop Clerk's handshake parameters and bounce the
user back to sign-in ([test](../../tests/unit/sign-in-verification.test.ts#L215-L229)).

### Redirect sanitization

`redirect_url` arrives in the query string.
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
whitespace trim, and the pass-through of `/batches?tab=2`; the card test drives a cross-origin value
through the whole flow and asserts the `/` fallback. The sanitized value is the single place to get
right: `SignInCard` uses it for the signed-in `router.push` destination and for the `redirectUrl`
then handed to Clerk's OAuth start.

### `session_exists` is a forwarding case, not an error

A sign-in begun while the browser already holds a live session (another tab) comes back from Clerk
as a `400` with `errors[].code === 'session_exists'`, delivered either in the result object or
thrown. Showing it puts a red wall in front of a user who is in fact signed in.
[`isSessionExistsError`](../../modules/auth/domain/sessionExists.ts#L9-L12) scans `errors[]` and
returns `false` for a bare `Error`, `null` or an empty array
([test](../../tests/unit/session-exists.test.ts)). `SignInCard` checks it wherever Clerk can answer
that way — password, MFA, device verification, Google SSO, account create, submit — and each calls
`continueExistingSession()` instead of setting the error string.

The Google path is orchestrated by [`startGoogleSignIn`](../../modules/auth/domain/oauthSignIn.ts#L26-L39)
against a fake-able client. Its load-bearing detail: a stale `status` from an abandoned attempt must
be **awaited**-cleared with `reset()` first, because `sso()` silently declines to start when it sees
a non-empty status and surfaces no error. [`tests/unit/oauth-sign-in.test.ts`](../../tests/unit/oauth-sign-in.test.ts)
models the mutable field rather than call order, so an un-awaited `reset()` fails as it did in
production. The same test pins the fixed `redirectCallbackUrl: '/sign-in/sso-callback'`, the
caller-supplied `redirectUrl` (already sanitized) and `oidcPrompt: 'select_account'`; an error
returned by `sso()` is propagated, never swallowed.

### Error text never comes from the runtime

`SignInCard` shows a message only when Clerk itself produced one — `errors[].longMessage`, then
`errors[].message`, then the flagged `longMessage` — and collapses everything else to
`Something went wrong. Please try again.` A rejected `Error('ECONNREFUSED db.internal:5432')`
therefore surfaces no host or port ([rule 6](../../RULES.md#L29-L30)). The `reason=auth-required`
param seeds the initial error with `Please sign in to continue.`, so a redirect out of the gate
explains itself. `SignUpModal` applies the same shape through `clerkError`/`splitClerkErrors`, which
additionally split field-level errors (`meta.paramName`) onto the matching input.

## `role.ts`: the trusted role, and the preview that is not one

[`modules/auth/data/role.ts`](../../modules/auth/data/role.ts#L55-L115) holds four resolvers, and the
distinction between the first and the rest is the whole point of the file.

- [`resolveTrustedRole(dbRole)`](../../modules/auth/data/role.ts#L57-L59) narrows the caller's
  `profiles.role` to `ResolvedRole` and defaults to `null`. It is **the DB column only**; the former
  Clerk-metadata fallback is gone because the dashboard read metadata while the sidebar read the DB,
  showing one admin as `ADMIN` and `VIEWER` on the same screen (audit I5). A signed-in user with no
  row gets `null`, and callers fall back to viewer.
- [`resolveDisplayRole(queryRole, trustedRole)`](../../modules/auth/data/role.ts#L77-L80) lets a
  `?role=` value pick the rendered variant, falling back through
  [`toOfficeRole`](../../modules/auth/data/role.ts#L88-L90) — which narrows trainer, `null` and any
  unrecognised string to read-only `viewer`, never a write-enabled variant
  ([test](../../tests/unit/display-role.test.ts#L15-L62)).
- [`resolveRouteRole(params, dbRole)`](../../modules/auth/data/role.ts#L100-L109) is the async
  convenience for presentation: `?role=` first, then `resolveTrustedRole`.
- `firstParam` lowercases a possibly-array search param for the two above.

**Redirects and writes gate on `resolveTrustedRole`, never on the preview value.** The comment on
`resolveTrustedRole` states the case exactly: a real trainer could skip an office-only redirect by
requesting `?role=admin`. `authorizeAdminCaller` in `users/new/actions.ts` obeys this and treats a
`not-found` snapshot as `denied` — no row, no role.

`role.ts` sits in `data/` rather than `domain/` for a structural reason, and it is easy to get wrong:
it is *pure* — no I/O, no import of Clerk or Supabase — but `app/(dashboard)/layout.tsx` imports
`resolveTrustedRole` directly, and a module's `data/` **is** importable from `app/`. The import
contract, not I/O, is what put it here; do not move it to `domain/` on purity grounds alone.

## The webhook: unauthenticated by design, signed by Clerk

The route has no session to check — Clerk is calling. It verifies the body with `verifyWebhook()`
before touching a row and answers `400` on failure; `proxy.ts` does not gate `/api/*`, so no
exclusion is needed. Signature verification is the whole authentication story, and the secrets
behind it are on [External Integrations](../integrations/external-apis.md).

| Event | Effect |
| --- | --- |
| `user.created`, `user.updated` | `upsertProfileFromClerkUser` — insert a profile, or sync name/email and repair a missing membership |
| `user.deleted` | `deactivateProfileFromClerkUser` — `is_active = false` |

Any throw is logged and answered `500` so Clerk retries; success is `200 {received: true}`, and an
event outside that set is ignored silently.

### Why this is the one service-role path

`user.created` arrives before the person has ever signed in, so there is no session to scope a query
by. [`lib/supabase/service.ts`](../../lib/supabase/service.ts#L16-L33) bypasses RLS entirely, throws
when either variable is missing rather than degrading to `anon`, and
`SUPABASE_SERVICE_ROLE_KEY` is read nowhere outside that file — no `NEXT_PUBLIC_` prefix, per
[rule 3](../../RULES.md#L29-L30), whose enforcement level is `[review]`: no lint zone guards it, so a
second importer is a review obligation. `data/provisioning.ts` is the only consumer, so whoever calls
it runs with RLS bypassed and the client's own `where` clauses are the only narrowing left.

## The provisioning layers

[`data/provisioning.ts`](../../modules/auth/data/provisioning.ts#L58-L106) reads the profile by
`clerk_user_id` first, then branches. The insert writes `role: grant?.role ?? 'viewer'` and
`is_active: true`.

- **Self sign-up grants nothing.** No grant means `viewer` and no membership row — correct by
  construction, since the sign-up copy promises an admin assignment, so self sign-up must never
  confer tenant access.
- **Update never re-grants role or `is_active`.** Neither is in the update's column list, so no
  Clerk profile edit — and no re-delivered `user.updated` — can change what a person may do.
- **Membership is written only when the profile holds none.** `ensureTenantMembership()` calls the
  `security invoker` [`ensure_profile_tenant_membership`](../../supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql#L1-L35)
  RPC, which locks the profile row (`for update`), returns early if *any* membership exists, and
  inserts with `is_default: true`. One transaction, one serialization point per profile: an existing
  membership always wins, a grant can never add a second school or move a seated person, and the
  zero-membership gate is what makes `is_default: true` honest. A duplicate key (`23505`) is accepted
  because only a writer outside the helper can produce one against that lock; **any other error is
  logged and rethrown**. Execute is granted to `service_role` alone and revoked from
  `public`/`anon`/`authenticated`, so RLS is never a question here. `auth-provisioning.test.ts`
  pins the RPC name and exact argument names, the `23505` acceptance and the logged rethrow
  ([test](../../tests/unit/auth-provisioning.test.ts#L57-L85)).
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
there is none**, so an admin can still seat a tenantless profile through Clerk's Backend API and
still cannot overwrite anything set here.

### The invitation layer, and why its metadata is trusted

`profiles.clerk_user_id` is `not null unique`, so no profile exists before a person signs up — an
admin inviting a stranger has nothing to write a role onto. `createUserAction` uses that split: when
`assignUserAccess` reports `not-registered`, it falls through to
[`inviteUser`](../../modules/auth/data/invitations.ts#L64-L83), which parks the grant on the Clerk
invitation's `publicMetadata`; Clerk copies it onto `User.publicMetadata` at sign-up and the webhook
reads it back through [`parseInvitationGrant`](../../modules/auth/domain/invitationMetadata.ts#L67-L78).

It is trusted for one reason: `publicMetadata` is writable **from the Backend API alone**, never from
the client, so the signing-up person cannot author or tamper with what arrives. What the webhook
honours is the inviting admin's authority — the single exception to "provisioning never grants tenant
access", still an admin assignment, merely made before the account existed. The parser is strict and
all-or-nothing under the namespaced keys `tvicamsRole` / `tvicamsTenantId`: a half-formed grant is
`null`, costing one manual assignment, where a partial apply could hand out access nobody authorised.

That reasoning holds only while the invitation path is admin-gated, and it is — but not by RLS:
`inviteUser` writes to *Clerk*, which never sees a Postgres policy. `authorizeAdminCaller` therefore
resolves the caller's profile and checks `resolveTrustedRole` against `'admin'` *before* the
invitation branch — never `resolveRouteRole`, whose `?role=` override would let any signed-in user
claim admin.

`inviteUser` keeps `ignoreExisting` off, so a second invitation for one address is reported
(`duplicate`) rather than created: two live invitations carrying different grants would make *which
link is clicked* decide access. Its `redirectUrl` is built from `NEXT_PUBLIC_APP_URL` and otherwise
omitted — a wrong host is worse than Clerk's instance default.

[An invitation applied end to end](../workflows/user-provisioning-and-membership.md) is the sequence
in full — here one frame is enough: invitation is the only path that arrives carrying a grant;
everything else lands tenantless.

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
- **A Clerk error's raw text shown.** Rule 6 leak; only Clerk-authored copy may reach the UI.
- **A new route outside `(dashboard)` without its own gate.** Unauthenticated until someone adds the
  call; nothing in `proxy.ts` catches it.
- **A second reader of `auth()`.** Two notions of "signed in" that will drift apart from
  `getAuthUserId()`.

**This module ends at the id and the profile row.** Whether `viewer` may write, whether a trainer
sees billing fields, and what a `?role=` preview must not unlock are
[Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md)'s. It is
worth restating only that `publicMetadata` — the one value this module does read from Clerk — carries
the invitation grant and never the current role, because a later admin edit in the app must not be
overwritten by stale metadata.