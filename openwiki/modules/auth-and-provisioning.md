---
type: module
title: "Auth: Identity, the One Gate, and Service-Role Provisioning"
description: The auth module's contract — Clerk supplying identity only while profiles.role stays the sole authority, requireAuthenticatedUser as the one hard gate the dashboard layout actually runs, the soft id read everywhere else, the dev-only auth-check diagnoser, the sign-in card's state machine with redirect sanitization, and the signature-verified Clerk webhook that is the only service-role arrival, provisioning profiles as viewer and deactivating on delete.
tags: [auth, clerk, provisioning, webhook, gate, service-role, invitation, role-authority, sign-in]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T09:51:35.844Z
sources:
  - id: openwiki-source-1f0a12ecb6e407c4e68e28d8
    resource: repo://app/(dashboard)/layout.tsx
  - id: openwiki-source-c6dae8084d42ad61957f6c24
    resource: repo://app/(dashboard)/overview/page.tsx
  - id: openwiki-source-1eaeb220c49c9c71658189ce
    resource: repo://app/(dashboard)/profile/page.tsx
  - id: openwiki-source-0555213af97e8aa00bf4b119
    resource: repo://app/(dashboard)/schools/new/actions.ts
  - id: openwiki-source-75140e138296a68cc258200e
    resource: repo://app/(dashboard)/schools/new/page.tsx
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-79e2020a0930b43798845956
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx
  - id: openwiki-source-ce194fb513f902915fafa99b
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/actions.ts
  - id: openwiki-source-fac1d0830b5bfbb903fdd40f
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/dashboard/page.tsx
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
  - id: openwiki-source-006d9f24c9449e896a1cf6cf
    resource: repo://app/api/debug/auth-check/route.ts
  - id: openwiki-source-b7d17004edb699b9eb5177e1
    resource: repo://app/api/openapi.json/route.ts
  - id: openwiki-source-c0ad955c03733d7d70ef6ec6
    resource: repo://app/api/webhooks/clerk/route.ts
  - id: openwiki-source-f63ba5482783f8aa31cd7fbd
    resource: repo://app/page.tsx
  - id: openwiki-source-08782e1b7077ef07824427d4
    resource: repo://app/sign-in/%5B%5B...sign-in%5D%5D/layout.tsx
  - id: openwiki-source-d9ee1df1a1fa6105c9c562bf
    resource: repo://app/sign-in/%5B%5B...sign-in%5D%5D/sign-in-page.tsx
  - id: openwiki-source-6d7c67f575c1c25ce311b374
    resource: repo://app/sign-up/%5B%5B...sign-up%5D%5D/page.tsx
  - id: openwiki-source-624c50c8276ea1f31b187ca3
    resource: repo://docs/adr/ADR-005-demo-account-tenant-scoping.md
  - id: openwiki-source-c06996997d123afe275c62d8
    resource: repo://docs/security/FINDINGS.md
  - id: openwiki-source-77b021311c7cb4c8d8432fb2
    resource: repo://e2e/auth.spec.ts
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-e6f02f5d20be6272be761347
    resource: repo://lib/supabase/server.ts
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
  - id: openwiki-source-ea48dab7d1c137cf2f1308ae
    resource: repo://modules/auth/domain/invitationMetadata.ts
  - id: openwiki-source-fff5b0f28701e5c247650fab
    resource: repo://modules/auth/domain/oauthSignIn.ts
  - id: openwiki-source-d8c97a76fddda28591be8a4c
    resource: repo://modules/auth/domain/redirectUrl.ts
  - id: openwiki-source-8a957fbe8858dc98cb72f611
    resource: repo://modules/auth/domain/sessionExists.ts
  - id: openwiki-source-441c929f0fdee80447fbdaa9
    resource: repo://modules/auth/README.md
  - id: openwiki-source-586bf9fb3398070c925f5596
    resource: repo://modules/auth/ui/clerkAppearance.ts
  - id: openwiki-source-29c6cd7beade9bbc9186ac24
    resource: repo://modules/auth/ui/SignOutButton.tsx
  - id: openwiki-source-128693abfd554d0f93b3a906
    resource: repo://modules/auth/ui/SignUpModal.tsx
  - id: openwiki-source-e942cb2f2c6b2538f046eef6
    resource: repo://proxy.ts
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-03656dd9cbbc89345a506c19
    resource: repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql
  - id: openwiki-source-6d151b9adff3e78556c9a327
    resource: repo://supabase/migrations/20260904120000_add_user_admin_write_policies.sql
  - id: openwiki-source-13117a840913dd27670d0422
    resource: repo://supabase/migrations/20260906120000_ensure_invitation_membership_atomic.sql
  - id: openwiki-source-5daac74a025cc0c7c162bd20
    resource: repo://supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql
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
  - id: openwiki-source-5840c4db50eac7206a874ca9
    resource: repo://tests/unit/sign-in-verification.test.ts
  - id: openwiki-source-763cabdcd60de0e5da8f9a60
    resource: repo://tests/unit/supabase-server.test.ts
  - id: openwiki-source-fe5bad314b3fc436410eb4b1
    resource: repo://tests/unit/user-access.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-13T09:51:35.844Z" }
---

# Auth: Identity, the One Gate, and Service-Role Provisioning

**Clerk is identity, never authority.** It supplies a verified `userId` and nothing else; authority
is `profiles.role`, the column RLS reads through `app_private.current_profile_id()` —
`clerk_user_id` joined to `is_active = true`, so a deactivated person's id resolves to no profile at
all ([migration](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql#L353-L364)).
A signed-in user with no profile row therefore has no role, and every caller narrows to read-only
`viewer`. This module does exactly two things: get a person from anonymous to a gate that passes, and
get a profile row written behind them. What that row then permits belongs to [Tenancy](tenancy.md)
and [Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md); the
admin-side flow is [User Provisioning and Membership](../workflows/user-provisioning-and-membership.md).

The invariant to hold onto while reading any of it: **the role a screen renders must come from the
same row RLS reads.** `resolveTrustedRole` takes `dbRole` — the caller's `profiles.role`, fetched by
the `app/` route through `getProfileSnapshot` — and does no Clerk lookup of its own
([`role.ts`](../../modules/auth/data/role.ts#L45-L64)). The Clerk `publicMetadata` fallback was
removed because the dashboard read metadata while the sidebar read the database, showing one admin as
`ADMIN` and `VIEWER` on the same screen (audit I5). Any drift back toward a token claim or metadata
`role` re-opens exactly that split.

The odd combination is not an accident. The same module holds the *interactive* surface (`ui/`,
sign-in) and the *unauthenticated* surface (`app/api/webhooks/clerk`, `data/provisioning.ts`).
Sign-in runs before any session exists; provisioning also runs before any session exists.

## The gate: `requireAuthenticatedUser`

[`modules/auth/data/auth.ts`](../../modules/auth/data/auth.ts#L1-L22) is four helpers over Clerk:
`getCurrentUser()` and `getAuthPayload()` (wrapping `currentUser()` and `auth()`), `getAuthUserId()`
returning the `userId` of `auth()`, and `requireAuthenticatedUser()` — read the id,
`redirect('/sign-in')` when it is absent, otherwise return it as a non-nullable `string`.

**It is the gate because `app/(dashboard)/layout.tsx` runs it as its first statement, not because it
is called often.** Everything else is soft by design. A Server Component that *renders* under a
denial calls `requireAuthenticatedUser`; a caller that converts identity into a status or a snapshot
calls `getAuthUserId` and handles `null` itself. Swapping the soft read into a rendering page lets
the tree render before the gate resolves.

Exactly two callers hard-redirect through it — the layout, and `app/api-docs/page.tsx`, which sits
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
outside the route group ([layout](../../app/(dashboard)/layout.tsx#L12-L19),
[api-docs](../../app/api-docs/page.tsx#L4-L6)). The soft read has nine: `tenant-scope.ts` and
`tenant-access.ts` (both `.catch(() => null)` and map the result onto an explicit state),
`/schools/new` page and action, `/users/new` page and action, the billing and report pages, and
`app/api/openapi.json/route.ts` — which answers `401` because a redirect is meaningless to a machine
([route](../../app/api/openapi.json/route.ts#L5-L10)). `getCurrentUser()` has a single caller, the
`/profile` page, which needs names and email addresses and not just the id and repeats the gate by
hand (`if (!clerkUser) redirect('/sign-in')`) rather than calling it
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
([page](../../app/(dashboard)/profile/page.tsx#L208-L210)); `getAuthPayload()` has none.

Consequences worth internalising:

- Because a module's `data/` is private ([rule 8](../../RULES.md#L37-L43), `[lint]` in
  `eslint.config.mjs` `import/no-restricted-paths`) and only `app/` may fetch from any module's
  `data/`, **only `app/` can call the gate at all**. A `modules/x/ui/*Page.tsx` cannot protect
  itself; its `app/` route must.
- The gate returns an **id, not a profile**. The layout's next lines read the profile through
  `getProfileSnapshot` and derive `isAdmin` from `resolveTrustedRole`; a failed read yields
  `dbRole = null`, an honest menu, and nothing widened (rule 1: hiding is usability, RLS is the
  boundary).
- `createRouteMatcher` is deprecated in favour of this per-render shape, which is why
  [`proxy.ts`](../../proxy.ts#L1-L16) only stamps `x-pathname` and gates nothing. Its matcher
  nevertheless includes `/(api|trpc)(.*)`, which is how the webhook route receives unauthenticated
  POSTs without an exclusion list. A route outside `(dashboard)` is unguarded until it adds its own
  call — which `/api-docs`, `/api/openapi.json` and `/api/debug/auth-check` all do, in their own
  way. The redirect itself is pinned end-to-end by [`e2e/auth.spec.ts`](../../e2e/auth.spec.ts),
  which asserts `/dashboard` lands on `/sign-in`. Route mechanics and the full handler table are on
  [Next.js Routing and the Request Path](../architecture/nextjs-routing-and-request-path.md).

```mermaid
flowchart TD
    Req["Request"] --> Where{"inside the (dashboard) group?"}
    Where -->|yes| Gate["layout.tsx line 1<br/>requireAuthenticatedUser()"]
    Gate -->|"no userId"| SI["redirect /sign-in"]
    Gate -->|userId| Shell["shell + profile snapshot + resolveTrustedRole"]
    Where -->|"no: /sign-in, /api/*, /api-docs"| Own["soft id read, or a gate the route adds"]
```

*One hard gate, one route group. Everything else is the caller's own responsibility.*

### `/api/debug/auth-check` is a diagnoser, not a gate

[`app/api/debug/auth-check/route.ts`](../../app/api/debug/auth-check/route.ts) is the manual
proof-of-chain for Clerk → Supabase → RLS, and it proves it by *reporting which of two token
verdicts* the request got. It answers `404` in production before reading anything
([L23-L26](../../app/api/debug/auth-check/route.ts#L23-L26)) and sets `dynamic = 'force-dynamic'`.

It then makes one `profiles.select('id').limit(1).maybeSingle()` read — nothing else, so the answer
is "did the token validate and does a row exist", never tenant data — and discriminates four ways:
an error whose message contains the exported `NO_CLERK_TOKEN_MESSAGE` sentinel is `no-clerk-session`;
any other error is `token-rejected`, carrying the Postgres code and message because the third-party
auth integration is the thing to fix; a `null` row is `authenticated-but-no-profile` (the token
validated and RLS ran — a *working* chain that simply matched nothing); a row is `ok`
([L37-L84](../../app/api/debug/auth-check/route.ts#L37-L84)). Without the sentinel every signed-out
request would read as a dashboard misconfiguration, because `createSupabaseServerClient()` defers
its missing-token throw into the `accessToken` callback rather than the constructor
([`server.ts`](../../lib/supabase/server.ts#L36-L46), pinned by
[test](../../tests/unit/supabase-server.test.ts#L100-L124)).

The verdict bodies carry raw Postgres codes and messages, which is exactly what rule 6 keeps out of
ordinary UI and why the route is `NODE_ENV`-gated rather than merely hidden. It reads no identity of
its own — it is *about* identity — so it is not an example of a gated route.

## Sign-in and sign-up

The sign-in route is driven by Clerk's hooks: the UI is owned here, Clerk owns the auth. The
`[[...sign-in]]` catch-all exists so Clerk's own sub-paths (`/sign-in/sso-callback`, factor steps)
resolve to the same card instead of 404ing.

`SignInCard` is exported by name from `sign-in-page.tsx` in that folder, which has no default route
export visible to `grep` in this checkout — treat `app/sign-in/[[...sign-in]]/` as the folder to open
rather than searching for the symbol if you need the source.

**The layout above the route is the mirror case:** it calls `getAuthUserId()` and sends an
<!-- openwiki: broken internal link [../../app/sign-in/%5B%5B...sign-in%5D%5D/layout.tsx] file "../../app/sign-in/%5B%5B...sign-in%5D%5D/layout.tsx" does not exist. Fix the href or restore the target, then delete this comment. -->
already-signed-in visitor to `/` ([layout](../../app/sign-in/%5B%5B...sign-in%5D%5D/layout.tsx)). A
live session short-circuits the whole card, which is why `session_exists` below is rare enough in
practice to be worth forwarding instead of surfacing.

`/sign-up` owns no screen of its own. It forwards to the sign-in route with the `SignUpModal`'s open
flag, and the same sign-in route is where `inviteUser`'s `redirectUrl` sends an accepted invitation
(`${NEXT_PUBLIC_APP_URL}/sign-up`, and the parameter is omitted entirely when no app URL is
configured so Clerk falls back to the instance setting —
[invitations](../../modules/auth/data/invitations.ts#L46-L82)). An accepted invitation therefore
lands on the sign-in card with the sign-up modal already open: the grant rides on the Clerk user,
while the person still signs in normally.

`SignUpModal` is a modal, not a route: `open`/`onClose` are props owned by the sign-in card
([`SignUpModal.tsx`](../../modules/auth/ui/SignUpModal.tsx#L390-L393)), the card owns the
`signUpOpen` state, and it is a three-step client flow (`form` → email `verify` → `done`) plus its
own Google branch ([L507-L521](../../modules/auth/ui/SignUpModal.tsx#L507-L521)).

`/` holds no session logic of its own; it answers a static `redirect('/dashboard')`
([root page](../../app/page.tsx#L32-L34)), so the gate above it is what decides whether a visitor
sees the shell or the sign-in screen.

### What the sign-in card actually does

The card is not only a password form. Its handlers are the whole authentication ladder, and each
step's failure mode is the one worth knowing:

- A password attempt first calls `signIn.reset()` **when a stale `status` exists**, then submits —
  order matters, and the suite asserts `reset` is called first by invocation order and is *not*
  called when no attempt is in flight ([test](../../tests/unit/sign-in-verification.test.ts#L268-L285)).
  Dropping the reset lets an abandoned client-trust attempt leak into the next sign-in.
- `needs_second_factor` moves to an MFA view, clearing the code and forcing the authenticator
  variant; `needs_client_trust` emails a device-trust code and only advances if the send succeeds —
  otherwise the code box would be shown for a code nobody received.
- Password reset has two extra landmines: `create({identifier})` runs before
  `resetPasswordEmailCode.sendCode()`, so an unknown address never shows a code form; and a second
  factor *after* `submitPassword` is the next step, not an error, because the password has already
  changed by then.
- Reaching `complete` calls `signIn.finalize()` and pushes **`decorateUrl(sanitized)`** — pushing
  the bare URL drops the handshake parameters and bounces the user back to sign-in.
  `?reason=auth-required` seeds the error slot with "Please sign in to continue." so a redirected
  visitor knows why they are here.

Errors are shaped by origin, per RULES.md rule 6: only text Clerk itself produced is shown (a
`longMessage` from `errors[]`, or a `clerkError`-flagged message), and everything else collapses to
"Something went wrong. Please try again." so an `ECONNREFUSED db.internal:5432` never reaches the
screen ([tests](../../tests/unit/sign-in-verification.test.ts#L445-L490)).

`SignUpModal` deliberately does **not** call `setActive()` when verification completes; at the
`done` status it reads "An administrator will assign your school and role. You can sign in now." and
a "Go to sign in" button calls `onClose()`
([`SignUpModal.tsx`](../../modules/auth/ui/SignUpModal.tsx#L12-L22),
[L381-L382](../../modules/auth/ui/SignUpModal.tsx#L381-L382)). A fresh self sign-up has neither role
nor school, so activating a session into an empty dashboard would explain nothing — and the promise
is only honest while provisioning grants nothing on self sign-up. Google OTP on the modal instead
returns through `/sign-in/sso-callback` and lands signed in. An optional invite-code field behind
`NEXT_PUBLIC_REQUIRE_INVITE_CODE` is recorded as `unsafeMetadata`
([L481-L491](../../modules/auth/ui/SignUpModal.tsx#L481-L491)); it is a gate, not the invitation
grant.

Clerk's widgets are themed and localised through
[`clerkAppearance.ts`](../../modules/auth/ui/clerkAppearance.ts) and
[`clerkLocalization.ts`](../../modules/auth/ui/clerkLocalization.ts), and
[`SignOutButton.tsx`](../../modules/auth/ui/SignOutButton.tsx#L18-L22) is the one exit — it calls
`signOut({redirectUrl: '/sign-in'})` with no session-scoped cleanup of its own. Design-system rules
for any of these screens live in RULES.md §4; this page does not restate them.

### Redirect sanitization

`redirect_url` arrives in the query string, so it is attacker-controlled.
[`sanitizeRedirectUrl`](../../modules/auth/domain/redirectUrl.ts#L12-L24) is pure and returns `"/"`
unless the trimmed value is a genuine same-origin path: one leading slash, no `//`, no backslash, no
scheme after the first slash. That closes the open-redirect failure — the user authenticates against
the real app and is handed to an attacker's site wearing the app's credibility. Four traps, each of
which a browser resolves off-site:

| Input | Browser treats it as | Rejection |
| ---<|place_holder_mm_span_0442|> --- | --- | --- |
| `https://evil.com` | absolute URL | not a leading slash |
| `//evil.com` | protocol-relative origin | double slash |
| `/\evil.com` | normalizes to `//evil.com` | any backslash |
| `javascript:` / `data:` | executed / inline document | scheme in the remainder |

`evil.com` and `dashboard` also fall back to `/` — a scheme-less host is not a same-origin path.
[`tests/unit/redirect-url.test.ts`](../../tests/unit/redirect-url.test.ts) pins each trap, the
whitespace trim, and the pass-through of `/batches?tab=2`. The sanitized value is the single place to
get right: the sign-in card uses it for both the post-sign-in `finalize`/`router.push` destination and
the `redirectUrl` handed to Clerk's OAuth start, and
[`sign-in-verification.test.ts`](../../tests/unit/sign-in-verification.test.ts#L260-L267) asserts
that `?redirect_url=https://evil.com` ends in a push of `/?__decorated=1` rather than the attacker
host.

### `session_exists` is a forwarding case, not an error

A sign-in begun while the browser already holds a live session (another tab) comes back from Clerk as
a `400` with `errors[].code === 'session_exists'`, delivered either in the result object or thrown.
Showing it puts a red wall in front of a user who is in fact signed in.
[`isSessionExistsError`](../../modules/auth/domain/sessionExists.ts#L9-L12) scans `errors[]` and
returns `false` for a bare `Error`, `null`, `undefined` and an empty array
([test](../../tests/unit/session-exists.test.ts)). The card checks it across its handlers and
forwards to the existing session rather than setting the error string.

### The card is a state machine, and the tests pin the transitions

`SignInCard` owns a `view` slot whose steps the suite exercises by name: `signin` → `mfa` (Clerk
answered `needs_second_factor`), `signin` → `trust` (Clerk answered `needs_client_trust`, which first
emails a device-trust code), and `forgot` → `mfa`/`trust` when a password reset lands in either
challenge. Each transition carries one invariant the suite fails on:

- **A stale attempt is cleared first.** `reset()` is called before `password()`, and the assertion
  compares `invocationCallOrder` rather than mere presence
  ([test](../../tests/unit/sign-in-verification.test.ts#L268-L282)) — a leftover attempt state
  otherwise leaks into the next sign-in. Backing out of the `trust` step calls `reset()` too, because
  unlike the other back buttons that attempt is mid-verification.
- **A step is entered only when the thing it asks for has happened.** A failed device-trust email
  keeps the user on the sign-in view instead of showing a code box for a code never sent; an unknown
  address never advances to a reset code form; a verified code that still leaves the status
  incomplete reports an error instead of finalizing.
- **A `needs_*` answer after the reset already changed the password is not an error.** Leaving the
  reset flow on "Additional verification is required" would tell a user their (successful) reset
  failed, so the reset handler routes those statuses into the MFA/trust steps.
- **Only Clerk's own text reaches the screen.** A thrown non-Clerk error collapses to "Something went
  wrong. Please try again." so a driver error like `ECONNREFUSED db.internal:5432` never shows;
  `longMessage` from a Clerk error array (or a `clerkError`-flagged one) is shown as-is
  ([tests](../../tests/unit/sign-in-verification.test.ts#L441-L447)).
- **A forced re-entry explains itself.** `?reason=auth-required` seeds the error slot with "Please
  sign in to continue."

The same generic-vs-Clerk split runs the other way on the sign-up modal: a wrong code sets only the
code-field flag (`form_code_incorrect`), anything else the general error.

Password reset lives in the same card (`resetPasswordEmailCode.sendCode` /
`submitPassword`), which is why the `forgot` view needs the same status handling as `signin` rather
than a "done" flag. The `<sign-in>` catch-all also carries the `signUpOpen` slot that opens the
sign-up modal — the only reason the sign-in URL can host a sign-up screen at all.

The Google path is orchestrated by [`startGoogleSignIn`](../../modules/auth/domain/oauthSignIn.ts#L20-L39)
with a fake-able client. Its load-bearing detail: a stale `status` from an abandoned attempt must be
**awaited**-cleared with `reset()` first, because `sso()` silently declines to start when it sees a
non-empty status and surfaces no error. [`tests/unit/oauth-sign-in.test.ts`](../../tests/unit/oauth-sign-in.test.ts)
models the mutable field rather than call order, so an un-awaited `reset()` fails as it did in
production.

### The mocked boundary

Both component-level suites replace the client they talk to, so a green run proves the branch, not
the chain. `sign-in-verification.test.ts` mocks `@clerk/nextjs`, `next/navigation` and `react`'s
`useState`; `auth-provisioning.test.ts` mocks `@/lib/supabase/service` wholesale and hands back a
hand-written `from`/`rpc` shape. Nothing in either suite would catch a Clerk field rename, a
PostgREST builder whose method order changed, or an RPC signature drift — the RPC-name and
argument-shape assertion in `auth-provisioning.test.ts` is the only thing tying the unit tests to the
SQL.

The `SLOTS` table in `sign-in-verification.test.ts` is a coupling worth remembering for the card
specifically: it lists ten positional `useState` slots, including `signUpOpen`, and fails whenever a
hook is added, removed, or reordered.

## The webhook: unauthenticated by design, signed by Clerk

[`app/api/webhooks/clerk/route.ts`](../../app/api/webhooks/clerk/route.ts#L18-L26) has no session to
check — Clerk is calling. `verifyWebhook()` runs **before** any event is inspected and validates the
body signature against `CLERK_WEBHOOK_SIGNING_SECRET`, logging and answering `400` on failure
([L20-L26](../../app/api/webhooks/clerk/route.ts#L20-L26)); nothing downstream sees an unverified
payload. Signature verification is the whole authentication story, which is why the route is safe
without the gate: without it the endpoint would be a public "write me a profile" API.

| Event | Effect |
| --- | --- |
| `user.created` | insert a `profiles` row — `viewer` unless an invitation grant parses |
| `user.updated` | sync `full_name`/`email`, then repair a missing invitation membership |
| `user.deleted` | set `is_active = false` (skipped when the payload carries no id) |

`user.created` and `user.updated` share one handler; the route only extracts
`{id, email_addresses, first_name, last_name, public_metadata}`
([L28-L37](../../app/api/webhooks/clerk/route.ts#L28-L37)). Anything else is acknowledged with
`{received: true}`; a thrown provisioning error is logged and answered `500`.

### Why this is the one service-role arrival

`user.created` arrives before the person has ever signed in, so there is no session to scope a query
by. [`lib/supabase/service.ts`](../../lib/supabase/service.ts#L1-L33) bypasses RLS entirely, and
`SUPABASE_SERVICE_ROLE_KEY` is read nowhere outside that file — unprefixed by `NEXT_PUBLIC_`, per
[rule 3](../../RULES.md#L26-L33), whose enforcement level is `[review]`: `eslint.config.mjs` encodes
no zone for it, so a second importer is a review obligation, not a lint failure.

The client throws when either variable is missing rather than degrading to `anon` — a silent anon
fallback would make the write fail on RLS with a far less obvious error than a boot-time throw
([`service.ts`](../../lib/supabase/service.ts#L16-L24)).

Because `data/provisioning.ts` is the only consumer, the module owns the whole no-session surface:
whoever calls it runs with RLS bypassed, so the client's own `where` clauses are the only narrowing
left, and a caller outside the webhook is a security change, not a refactor. The webhook itself is
the only way in: there is no Postgres INSERT policy for `profiles` and no authenticated EXECUTE on
the membership RPC, so the anon-key client cannot reproduce these writes.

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
  logged and rethrown**. The RPC's execute grant is revoked from `public`/`anon`/`authenticated` and
  given to `service_role` alone, so RLS is never a question here
  ([test](../../tests/unit/auth-provisioning.test.ts#L57-L85)).
- **Delete deactivates, never hard-deletes.** A cascade or orphaned FK would destroy the compliance
  audit trail, and `current_profile_id()` already filters `is_active = true`, so access stops at the
  next request while history survives
  ([L146-L167](../../modules/auth/data/provisioning.ts#L146-L167)).
- **The rethrow is load-bearing.** A swallowed error would produce the worst state available: a
  signed-in Clerk user with no profile row, hence `null` role, failing predicates, an empty
  dashboard, and nobody able to say why. `500` hands the problem to Clerk's retry.

### Failure is visible because `user.updated` repairs it

That retry is only useful because the update path re-attempts the membership: fixed once, a
membership insert that failed on `user.created` used to be permanent — it logged, the route still
answered `200`, Clerk never retried, and every later delivery returned before reading the grant. The
repair narrows the never-re-grant invariant rather than breaking it: a membership is written **only
when there is none**, so an admin can still seat a tenantless profile through Clerk's Backend API and
still cannot overwrite anything set here.

### Interaction with the hardened profile policies

`20261117120000_harden_profile_and_membership_policies.sql` is **written and verified locally but
not applied**, so it changes today's live policy surface not at all — but it is the direction of
travel and it reshapes what this module may rely on
([status](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L11-L14)).
Three of its moves touch the provisioning path directly:

- It **revokes the table-wide INSERT/UPDATE/DELETE grant** and the `anon` grants on `public.profiles`
  and grants `update (role, is_active, full_name)` only
  ([L36-L40](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L36-L40),
  [grant](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L184)).
  A row-creating write therefore stays a `service_role` job by privilege rather than by convention
  alone, which *confirms* rather than challenges this design.
- Its `profiles_guard_identity_columns` trigger throws `42501` if `id`/`clerk_user_id` change
  outside `service_role`, a superuser, or the table owner — and it names `service_role` as the
  allowed caller precisely because this webhook is it
  ([trigger](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L340-L377)).
- Its `profile_tenant_memberships` policy and `after insert` serialization trigger are scoped to
  `authenticated` and deliberately stand aside for `service_role`
  ([L432](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L432)),
  where several memberships stay legitimate and the RPC's own lock is the arbiter. The
  one-default-per-profile unique index **does** apply to `service_role`, because it is a data rule
  and not a policy, which is another reason the helper only ever writes one `is_default: true` row
  per profile.

The provisioning code needs no change for any of it — service role bypasses both RLS and column
privileges — which is the point worth recording: the hardening inherits the module's existing
assumption instead of renegotiating it. Policy bodies and the per-table map are on
[Data Model and RLS](../architecture/data-model-and-rls.md); the runtime boundary is on
[Tenant Isolation and RLS](../architecture/tenant-isolation-and-rls.md).

### Why invitation metadata can be trusted

`profiles.clerk_user_id` is `not null unique`, so no profile exists before a person signs up — an
admin inviting a stranger has nothing to write a role onto.
[`data/invitations.ts`](../../modules/auth/data/invitations.ts#L46-L82) parks the grant on the Clerk
invitation's `publicMetadata`; Clerk copies it onto `User.publicMetadata` at sign-up.

It is trusted for one reason: `publicMetadata` is writable **from the Backend API alone**, never from
the client, so the signing-up person cannot author or tamper with what arrives. What the webhook
honours is the inviting admin's authority — the single exception to "provisioning never grants tenant
access", still an admin assignment, merely made before the account existed.
[`parseInvitationGrant`](../../modules/auth/domain/invitationMetadata.ts#L67-L78) is strict and
all-or-nothing under namespaced keys (`tvicamsRole`, `tvicamsTenantId`): a half-formed grant, an
out-of-enum role, or unrelated metadata is `null`, costing one manual assignment, where a partial
apply could hand out access nobody authorised
([tests](../../tests/unit/user-access.test.ts#L142-L190)).

That reasoning holds only while the invitation path is admin-gated, and it is — but not by RLS:
`inviteUser` writes to *Clerk*, which never sees a Postgres policy. `authorizeAdminCaller` in
`users/new/actions.ts` therefore resolves the caller's profile and checks `resolveTrustedRole`
against `'admin'` *before* the invitation branch
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
([action](../../app/(dashboard)/users/new/actions.ts#L56-L86)) — never *`resolveRouteRole`*, whose
`?role=` override would let any signed-in user claim admin. A `not-found` snapshot is `denied` for
the same reason: no row, no role.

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
    Hook->>Hook: verifyWebhook (400 on bad signature)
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
- **One of the soft-call consumers forgetting its own `.catch`/null branch.** These pages render a
  null role rather than redirecting, which the layout normally hides — unless the page is reached
  outside the group.
- **A gate that only *looks* like one.** `/api/debug/auth-check` is guarded by `NODE_ENV` alone and
  reads no identity; `/api-docs` and `/api/openapi.json` sit outside `(dashboard)` and each repeat
  the gate — the page with `requireAuthenticatedUser`, the JSON route with `401`
  ([debug](../../app/api/debug/auth-check/route.ts#L23-L26),
  [api-docs](../../app/api-docs/page.tsx#L4-L6),
  [route](../../app/api/openapi.json/route.ts#L5-L10)).
- **A signed but unexpected event type.** Acknowledged with `200` and no write; a new Clerk event that
  matters needs a branch, not a hope.
- **An incomplete payload is treated as absence.** `user.deleted` without an `id` is skipped; the
  address is `email_addresses[0]` only. Both are silent, so a Clerk payload change shows up as a
  missing name or a no-op deletion rather than an error.
- **Clerk accepts the profile write but the membership RPC does not.** The route answers `500` and
  is retried, because the profile row already exists: the retry takes the update path and reaches the
  repair only when a grant is present in `public_metadata`. Without one, nothing re-attempts.
- **A green unit suite read as proof.** The Clerk and Supabase clients are mocked on both sides of
  this module; only the e2e redirect test and a real deployment exercise the chain.

## Where not to look for authority

`publicMetadata` is not role authority and neither is any token claim — that workflow owns the
detail. Read the shape once, though: `resolveTrustedRole(entity.role)` is the DB column only, and the
least-privileged fallback is `viewer`, never a write-enabled variant, so a caller that has no role
still renders read-only.

The preview layer above it is presentation and must be labelled as such:

| Helper | Role | Live caller |
| --- | --- | --- |
| `resolveTrustedRole` | authority — redirects, writes, menu | `app/(dashboard)/layout.tsx` (`isAdmin` nav row, line 26); page gates in `overview` (redirect), `users/new` (denied state), `report` (trainer redirect), `documents` (`canVerify`); `t/[tenantCode]/actions.ts` (`admin`/`coordinator` check); `authorizeAdminCaller` |
| `resolveRouteRole` | `?role=` first, then the DB role | the `billing` page only |
| `toOfficeRole` | least-privilege narrowing: anything non-office → `viewer` | the `billing` preview — applied to the `resolveRouteRole` result, never to a query value it alone decided |
| `resolveDisplayRole` | `?role=` else the trusted role, synchronous | **available — no live caller**; only `tests/unit/display-role.test.ts` |

Only the billing screen honours `?role=`, and it narrows the result through `toOfficeRole` first, so
an override can never widen past an office variant — but it also means the preview is inconsistent
across the dashboard. Two related limits are worth stating plainly, because the hatching around this
helper is denser than the wiring:

- `resolveRouteRole` is not the only `?role=` reader — its exported sibling `firstParam(params.role)`
  is used elsewhere (the `?state=` previews), and the school dashboard `/t/[tenantCode]/dashboard`
  reads **no** role from the URL at all: it narrows `profile.role` through `toOfficeRole` and drives
  its `ROLE_NOTE`/guard states from that
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
  ([page](../../app/(dashboard)/t/%5BtenantCode%5D/dashboard/page.tsx#L76-L87)). The school dashboard
  therefore cannot be previewed into another role, while the billing queue can. Nothing is unsafe in
  either shape; they simply disagree.
- The billing page passes the *trusted* `dbRole` in and keeps its trainer redirect on the trusted
  role, so the override reaches only the `billingRole` handed to `BillingQueueView` — never the
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
  redirect ([billing](../../app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx#L51-L67)).

The invitation-draft screen extends the same rule: its page and its Server Action both gate on the
trusted role, so `?role=` cannot preview yourself into an admin screen, and the action's
`authorizeAdminCaller` re-checks on the server because the Clerk invitation branch has no RLS behind
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
it ([page](../../app/(dashboard)/users/new/page.tsx#L92-L100),
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
[action](../../app/(dashboard)/users/new/actions.ts#L54-L86)).

The override outranks the database role by design, which is why
[ADR-005](../../docs/adr/ADR-005-demo-account-tenant-scoping.md) keeps the viewer demo account
internal-only: "viewer" stops being enforced against anyone willing to edit the URL. **Redirects and
writes gate on `resolveTrustedRole`; a preview override is never a security signal.**

## Unbuilt / not yet wired

- The invite-code field in `SignUpModal` is **UI only** — and, per
  [`docs/security/FINDINGS.md`](../../docs/security/FINDINGS.md) (F-16, Low), only a check that it is
  non-empty rather than a comparison. It is never read back; the grant that actually provisions role
  and school is `publicMetadata`, written only by `inviteUser`. The direct risk is small precisely
  because self sign-up grants nothing.
- `resolveDisplayRole` (above) is written, tested and exported with no production caller.
- `resolveRouteRole` is wired on the `billing` page only; other office screens read the trusted role
  directly, so the `?role=` preview is inconsistent rather than universal.
- The hardening migration is unapplied, so the privilege-and-trigger scaffolding described above is
  checked-in intent until an owner approves it.
- There is **no test of the webhook route itself** and none of the profile INSERT path: the only
  cover for `data/provisioning.ts` is `auth-provisioning.test.ts`, whose mock always answers
  `maybeSingle` with an existing profile, so the insert branch, the `viewer` default and the
  `is_active: true` write are asserted by inspection only.
