---
type: architecture
title: Routing, Layout Gates and the Request Path
description: How the App Router tree itself is the authorization map — proxy.ts as a non-gating header stamper, the (dashboard) layout as the only authentication gate, the three by-design routes outside the gate and what each substitutes, the /t/[tenantCode] segment layout's four scope outcomes, why requireScope() answers null instead of throwing, and the layout-does-not-re-run trap that puts the trainer refusal in both the page path and the action.
tags: [routing, app-router, middleware, auth-gate, tenant-scope, server-actions, failure-modes]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-09T07:19:42.407Z
---

# Routing, Layout Gates and the Request Path

Three responsibilities are separated deliberately, and two of them are *not* the middleware.
`proxy.ts` stamps one header and gates nothing; the `(dashboard)` layout performs the only
authentication check; the `/t/[tenantCode]` segment layout renders the only scope state; pages fetch
through `requireScope()` and render no scope state themselves. Which of those applies is decided by
*where a file sits* in `app/`, so the tree is the authorization map, not decoration.

This page owns the route tree and the request path. The boundary under all of it is on
[Tenant Isolation](tenant-isolation-and-rls.md); the end-to-end scoping/role workflow and the
`?state=`/`?role=` overrides are on
[Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md); identity
helpers and provisioning are on [Auth and Provisioning](../modules/auth-and-provisioning.md).

## The gate-ownership mechanism

```mermaid
flowchart TD
    Req["Browser request"] --> Proxy["proxy.ts — clerkMiddleware<br/>stamps x-pathname, gates nothing"]
    Proxy --> Where{"where does the route live?"}

    Where -->|"/api/*"| Api["machine gate, per route:<br/>401, signature, or open probe"]
    Where -->|"/api-docs"| Docs["requireAuthenticatedUser()<br/>in the page itself"]
    Where -->|"/sign-in, /sign-up"| Open["open by necessity;<br/>redirect param sanitized"]
    Where -->|"inside (dashboard)"| Gate["(dashboard)/layout.tsx<br/>requireAuthenticatedUser()"]

    Gate -->|no session| SignIn["redirect /sign-in"]
    Gate -->|session| Seg{"path under /t/ ?"}

    Seg -->|yes| Scope["t/[tenantCode]/layout.tsx<br/>resolveRouteScope(code)"]
    Seg -->|no| Page["page, or Server Action POST"]

    Scope -->|ok| Scoped["page: requireScope()<br/>trainer → redirect /trainer"]
    Scoped -->|"scope + profile"| Page
    Scope -->|"not-a-member / no-tenant-access / unknown"| State["layout renders it;<br/>page returns null"]

    Page --> Action["action: re-resolve code,<br/>resolveTrustedRole, then write"]
```

*One authentication gate, one scope decision owned by the layout directly above the page, one
re-check inside the action — and no gate in the middleware.*

The gate is a layout, not the middleware, because Clerk deprecated `createRouteMatcher` in favour of
checking in the component that renders protected data. That choice carries the whole model: a route
is protected by the group it is *inside*, and no config file substitutes for the layout — `proxy.ts`
supplies a header, not a matcher. `CLAUDE.md` states the same chain ("it does **not** gate access")
and [`e2e/auth.spec.ts`](../../e2e/auth.spec.ts) records in its header that the redirect belongs to
the layout, not `proxy.ts`; its only assertion is that `/dashboard` lands on `/sign-in`.

## `proxy.ts` gates nothing by design

The handler's entire body copies `request.nextUrl.pathname` into an `x-pathname` forwarded header
and returns `NextResponse.next()`: no session check, no redirect, no per-path matcher. Its `matcher`
list does work of a different kind — besides excluding `_next` and static extensions it *names*
`/__clerk/(.*)` and `/(api|trpc)(.*)` so every API request does traverse the middleware that writes
the header.

The header is presentation plumbing whose only *server* consumer is the `(dashboard)` layout, which
reads it to derive `isTrainerRoute` and hands that boolean to `Sidebar` and `Topbar`; those two are
client islands that also run `usePathname()` themselves.

**Failure modes.** `clerkMiddleware` sounds like route protection, so a route "relying on the
middleware" protects nothing. The layout reads `headers().get('x-pathname') ?? ''`, and a blank value
silently means "office route", so the trainer-only nav omissions lapse. The layout renders no KPI row
on purpose — a root layout does not re-run on client navigation, so a row placed there kept the
previous school's numbers after a switch; only `t/[tenantCode]/dashboard` and `/trainer` render one,
each from its own page. The same non-re-run fact makes the shell's two path sources able to disagree
mid-navigation. The header is a hint, never an authority.

## The only gate, and the three routes outside it by design

`(dashboard)` never appears in the URL; it exists to hang one layout over every office screen. Its
signature is `DashboardLayout({ children, modal })` — Next 16's parallel-route modal slot, which the
layout mounts alongside `children`. Its first statement is `requireAuthenticatedUser()`, which
redirects `/sign-in` when [`auth().userId`](../../modules/auth/data/auth.ts) is absent and otherwise
returns the id as a non-nullable `string`, so no caller can continue with `null`. It then reads the
profile snapshot and the platform-admin check in one `Promise.all` and resolves the *trusted* role
(`resolveTrustedRole`, never `resolveRouteRole`, whose `?role=` preview would let a caller conjure
the admin-only row) to decide which nav rows exist. That is usability; the route and the action
re-check, and RLS sits under both.

The root [`app/layout.tsx`](../../app/layout.tsx) mounts `ClerkProvider` and nothing else — no route
is protected by being in `app/`. Everything outside `(dashboard)` is unguarded until the route adds
its own gate, and the three exemptions below sit outside the session gate *on purpose* because a
redirect is the wrong answer for their caller:

- **`/sign-in`, `/sign-up`** — open by necessity, which makes their inputs attacker-controlled; the
  flow sanitizes the redirect target through
  [`sanitizeRedirectUrl`](../../modules/auth/domain/redirectUrl.ts), pinned by
  [`tests/unit/redirect-url.test.ts`](../../tests/unit/redirect-url.test.ts) against absolute URLs,
  protocol-relative origins and the `/\evil.com` backslash trick.
- **`/api/webhooks/clerk`** — Clerk posts to it before any session exists, so a redirect would strand
  the sender. `verifyWebhook` on the `CLERK_WEBHOOK_SIGNING_SECRET` signature *is* the check that
  substitutes for the session; a failed verification is `400` and the body is never parsed. Because
  `proxy.ts` gates nothing, the route needs no middleware exclusion to be reachable.
- **`/api/debug/auth-check`** — the manual proof-of-chain for Clerk → Supabase → RLS. It is `404`
  under `NODE_ENV=production`, and in non-production it reports *why* the chain failed
  (`unconfigured`, `no-clerk-session`, `token-rejected`, `authenticated-but-no-profile`) rather than
  the leak-free UI message. It selects `profiles.id` and nothing else, so it is not a data surface;
  its verdicts are operational detail and must not be relaxed into production.

Nothing else gets a free pass: [`/api-docs`](../../app/api-docs/page.tsx) calls
`requireAuthenticatedUser()` itself before mounting the Swagger viewer, and `/api/*` gates
per route by machine semantics — `/api/openapi.json` answers `401` when `getAuthUserId()` is `null`
(a redirect would be invisible to `fetch`), while `/api/health` is open for probes.

## A page gate cannot cover a Server Action

An action is a separate POST target into the same route segment — nothing about the rendering
request is replayed there, so it inherits neither the layout gate nor the page's `requireScope`.
[`t/[tenantCode]/actions.ts`](../../app/(dashboard)/t/%5BtenantCode%5D/actions.ts) therefore re-runs
its own authority chain per request: the school is re-resolved from the URL code carried in the
`FormData` (never a tenant id from the form), the role is read through `resolveTrustedRole` (never
the `?role=` preview), and anything but admin/coordinator is `denied` — before a single write. An
`unknown` scope returns an *error*, not `denied`, so "could not check" is never reported as a
refusal.

Note that the action uses `resolveRouteScope`, not `requireScope`: `requireScope` can `redirect()`
the trainer, but in an action the redirect would have to be replayed on the calling page, so the
role test is spelled out inline here instead.

The comment states the ceiling of these checks explicitly: they are defence in depth and usability,
and the boundary stays the `batches` UPDATE policy, which for anyone else matches zero rows and
surfaces as `conflict-or-denied` (RULES rule 2). `users/new/actions.ts` and `schools/new/actions.ts`
share the shape; the latter authenticates on the platform-admin snapshot instead of a role.

The gate order matters as much as the checks: cheap identity and role resolution run first, and the
file's index test ([`tests/unit/tenant-scope.test.ts`](../../tests/unit/tenant-scope.test.ts), which
pins `scopeForCode` membership and that `resolveTrustedRole` answers from `profiles.role` even with
admin in Clerk metadata) proves the rotation of the cheap checks, not the policy.

## The scoped segment: `/t/[tenantCode]`

Office screens take the school from the URL segment (ADR-001 K1: SSR-native, shareable, never
dropped). [`t/[tenantCode]/layout.tsx`](../../app/(dashboard)/t/%5BtenantCode%5D/layout.tsx) turns
that segment into a validated scope *before any page renders* and is the only place that renders a
non-`ok` arm:

| `resolveRouteScope` arm | Layout renders |
|---|---|
| `ok` | `children` |
| `no-tenant-access` | `NoTenantAccessState` subject `"this school"` |
| `unknown` | "Couldn't verify your school access" — usually temporary, "Try again" → `/dashboard` |
| `not-a-member` | "School not available" — links to `resolved.fallback` when a default school exists |

A foreign or unknown code never falls back to "all schools": `scopedPath(fallback.code, 'dashboard')`
sends the caller to a school they do belong to, so the URL ends up naming one.
[`modules/tenancy/domain/scope.ts`](../../modules/tenancy/domain/scope.ts) is the rule underneath — a
scope exists only for a school in `profile.tenants`, so it is *selection, not authorization*
(RULES rule 2); RLS still decides. `resolveRouteScope` itself lives in
[`tenant-scope.ts`](../../app/(dashboard)/tenant-scope.ts) in `app/`, not a module, because it joins
`modules/auth` identity to `modules/tenancy` profiles and a module may not import another module's
private `data/`.

`(sections)` is a group, not a URL segment, so eight scoped screens share one `loading.tsx` and gain
no path depth from it.

### Why `requireScope()` answers null instead of throwing

The constraint is structural: **a layout and its page render in parallel**, so a `notFound()` thrown
from the page races the layout's explanation of *which* of the four states applies and can win the
response. Returning `null` defers every render decision to the layout that already made it. Security
does not rest on the choice in either direction — with no scope there is no tenant id to query
with — which is exactly why the readable outcome beats a 404 that flattens three distinct situations
into one.

Two consequences follow for anything new under the segment:

- A page's only obligation on the non-`ok` arms is `if (!resolved) return null;` immediately after
  `await requireScope(params)`. A page that renders its own state duplicates the layout and drifts
  from it; a page that *forgets* the guard runs its fetch with an undefined tenant id.
- The layout, not any page, owns every non-`ok` arm. Adding a variant means editing the segment
  layout once.

`requireScope` and `resolveRouteScope` are `cache()`-wrapped, so the layout and the page share one
profile read per request — dedupe, not persistent caching.

**Loading placement.** [`t/loading.tsx`](../../app/(dashboard)/t/loading.tsx) sits *above*
`[tenantCode]/layout.tsx` because a loading file does not cover its own folder's layout, and that
layout awaits the scope; it therefore shows during a school switch, which is the one placement in the
tree that is load-bearing rather than cosmetic. Loading and state expectations are RULES rule 24.

## `/trainer`, unscoped by design — and the trap that dictates where the refusal lives

`/trainer/**` is unscoped (ADR-001 K1-redirect): trainer routes address by batch, and the row carries
its own `tenant_id`, so a trainer never picks a school.
[`trainer/page.tsx`](../../app/(dashboard)/trainer/page.tsx) reads batches through
`getBatchesSnapshot()` with no tenant filter at all, because `can_read_batch` already limits the
rows, and strips billing figures in `deriveTrainerMetrics` rather than CSS.

**A trainer must never land inside the office tree** — those screens hand full batch DTOs (billing
deadline, BSRS) to client components, which RULES rule 5 forbids. So `requireScope` redirects
`/trainer` on the first `ok` arm, before the page fetches, and the `/dashboard` dispatch does the
same from `profile.role`.

The refusal is in `requireScope` and not in the segment layout precisely because **a layout does not
re-run on client-side navigation** — a check up there could be skipped between renders. That trap is
the general rule for this tree, and it also explains why a page that skips `requireScope` (or fetches
before calling it) silently loses the refusal;
[`(sections)/billing/page.tsx`](../../app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx)
shows the shape, repeating the redirect off `resolveTrustedRole` because it also needs the raw role
for presentation. `(dashboard)`'s own trainer bookkeeping — the admin-only nav rows, the platform
and activity chrome, the Topbar school switcher — is hidden the same way, never trusted.

## The legacy unscoped paths

`/batch-cards`, `/documents`, `/report`, `/table-view`, `/analytics`, `/activity-log`, `/billing`
survive for bookmarks as one-line stubs from `legacyRoute(section)` in
[`legacy-redirect.tsx`](../../app/(dashboard)/legacy-redirect.tsx) — each a real route file, because
`next.config.ts` declares no `redirects()`. `redirectToDefaultScope()` re-encodes every search param
— repeated keys included, through `URLSearchParams` — onto `/t/<default school>/<section>`, which is
what keeps `?batch=`/`?state=`/`?role=` intact across the hop; a bare-path redirect would silently
drop the caller's context. Only "no school" and "could not verify" render here, and the retry link
returns to the *unscoped* path so the forward runs again.

`/dashboard` runs the same machinery behind a dispatch from `profile.role` (trainers → `/trainer`,
admins → `/overview`, everyone else falling through to their default school), and `/` is a bare
`redirect('/dashboard')`.

## Next 16 / React 19 conventions that bite

- **`params` and `searchParams` are Promises** (`next ^16.4.6`, `react 19.2.4`). Every route here
  `await`s them; a synchronous read type-checks only if the type is wrong, then yields `undefined`
  at runtime — the failure mode is an undefined tenant id, not a crash. Server Actions are the
  exception: they take a `FormData` argument because a form post has no route context.
- **Server Components by default, client islands on demand** (RULES rule 26) — layouts and pages are
  server components, which is why the gate can run per request; `Sidebar`/`Topbar` are the
  `'use client'` islands inside.
- **Client islands bind actions with `useActionState`, not `useState` + `onSubmit`** — a hand-rolled
  handler loses pending state and the re-render after `revalidatePath`.
- **`next.config.ts` deliberately holds almost nothing** — no `redirects()`, `rewrites()` or
  `basePath`; a new screen is a directory rather than a config line.

## Extension rules

- A **new scoped screen** is a directory under `t/[tenantCode]/(sections)/` plus a `SCOPED_SECTIONS`
  entry; a **new unscoped office screen** goes under `(dashboard)/` and carries its own authority
  check unless everyone in the tenant may read it. Anything decided outside `(dashboard)` — a page,
  an API route, a Server Action — gates itself.
- The segment layout is the only place that renders a scope state; everything else returns `null`.
- A redirect target a caller can influence needs sanitizing, and a legacy stub carries params through
  `URLSearchParams` rather than splicing them.
- `proxy.ts` needs no change for a new route; only the header stamping applies.

The one case the gate order does *not* cover is a page that bypasses `requireScope`: nothing in
`app/` enforces the call, so re-checking the trainer refusal and the `null` guard is a review
obligation, not a type error.