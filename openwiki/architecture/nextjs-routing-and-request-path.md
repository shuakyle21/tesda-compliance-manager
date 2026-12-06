---
type: architecture
title: Routing and the Request Path
description: How a request reaches data — proxy.ts as a non-gating header stamper, the (dashboard) layout as the only authentication gate, the route groups outside it that must gate themselves, the /t/[tenantCode] segment layout's four scope outcomes and the non-throwing requireScope(), the trainer redirect in the page path, the legacy-redirect factory and the Next.js 16 / React 19 traps.
tags: [routing, app-router, middleware, auth-gate, tenant-scope, server-actions, failure-modes]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
---

# Routing and the Request Path

Which guard applies to a request is decided by *where a file sits* in `app/`. `proxy.ts` stamps a
header and gates nothing; the `(dashboard)` layout performs the only authentication check; the
`/t/[tenantCode]` segment layout renders the only scope state; pages fetch through `requireScope()`
and never render a scope state themselves. The tree is the authorization map, not decoration, and
the auth chain itself — proxy → layout gate → anon-key client with the Clerk token → RLS — is on
[the overview](overview.md#the-auth-chain) rather than restated here. This page is route mechanics.

The segment layout is not the only gate in the tree: `/overview`, `/schools/new` and `/users/new`
sit directly under `(dashboard)` (gated but unscoped) and each resolves its own authority
server-side. RLS underneath all of it is on [Tenant Isolation and RLS](tenant-isolation-and-rls.md);
the end-to-end role story is on
[Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md).

## The request path, in gate order

```mermaid
flowchart TD
    Req["Browser request"] --> Proxy["proxy.ts — clerkMiddleware<br/>stamps x-pathname, gates nothing"]
    Proxy --> Where{"where does the route live?"}

    Where -->|"/sign-in, /sign-up"| Open["open by necessity"]
    Where -->|"/api*, /api-docs"| Self["own gate, or open for machines"]
    Where -->|"inside (dashboard)"| Gate["(dashboard)/layout.tsx<br/>requireAuthenticatedUser()"]
    Where -->|"scoped office path"| Seg

    Gate -->|no session| SignIn["redirect /sign-in"]
    Gate -->|session| Seg{"path under /t/ ?"}
    Seg -->|yes| Scope["t/[tenantCode]/layout.tsx<br/>resolveRouteScope(code)"]
    Seg -->|no| Page["page, or Server Action POST"]

    Scope -->|ok| Scoped["page: requireScope()<br/>trainer → redirect /trainer"]
    Scope -->|"not-a-member / no-tenant-access / unknown"| State["layout renders it;<br/>page returns null"]
    Scoped --> Page

    Page --> Action["action: re-resolve code,<br/>resolveTrustedRole, then write"]
```

*One gate, one scope decision, one re-check inside the action — and no gate in the middleware.*

The gate is a layout because Clerk deprecated `createRouteMatcher` in favour of checking in the
component that renders protected data. That choice carries the whole guard model: a route is
protected by the group it is *inside*, and no config file substitutes for the layout.

## `proxy.ts` gates nothing by design

The handler copies `request.nextUrl.pathname` into an `x-pathname` forwarded header and returns
`NextResponse.next()`: no session check, no redirect, no per-path matcher. Its `matcher` list does
work of a different kind — besides excluding `_next` and static extensions it *names*
`/__clerk/(.*)` and `/(api|trpc)(.*)`, so Clerk's inbound webhook reaches the app through the
middleware rather than being short-circuited.

That header is presentation plumbing with exactly one server consumer: the `(dashboard)` layout
reads it to derive `isTrainerRoute` and hands that boolean to `Sidebar` and `Topbar`.

**Failure modes.** `clerkMiddleware` sounds like route protection, so anything "relying on the
middleware" protects nothing. The consumer reads `headers().get('x-pathname') ?? ''`; a blank value
silently means "office route", so the trainer-only nav omissions lapse. The shell is also
deliberately inconsistent about its path source: the layout's server read feeds `isTrainerRoute`,
while `Sidebar` and `Topbar` are `'use client'` islands that derive the *current school* from their
own `usePathname()`, so the two views of the path can disagree mid-navigation. The header is a hint,
never an authority.

## The `(dashboard)` gate and the groups outside it

`(dashboard)` does not appear in the URL; it exists to hang one layout over every office screen.
That layout's first statement is `requireAuthenticatedUser()`, which redirects `/sign-in` when
[`auth().userId`](../../modules/auth/data/auth.ts) is absent and otherwise returns the id as a
`string` (never nullable, so a caller cannot continue with `null`).
[`e2e/auth.spec.ts`](../../e2e/auth.spec.ts) asserts exactly this and records in its header that the
redirect belongs to the layout, not `proxy.ts`.

**Everything outside the group is unguarded until the route adds a gate, and each does it its own
way:**

- [`app/api-docs/page.tsx`](../../app/api-docs/page.tsx) calls `requireAuthenticatedUser()` itself.
- `/sign-in` and `/sign-up` stay open by necessity — which makes their inputs attacker-controlled;
  the flow sanitizes its redirect target through
  [`sanitizeRedirectUrl`](../../modules/auth/domain/redirectUrl.ts), pinned case by case in
  [`tests/unit/redirect-url.test.ts`](../../tests/unit/redirect-url.test.ts) (absolute schemes,
  `//evil.com`, `/\evil.com`, `javascript:`/`data:`).
- `app/api/*` is reached by machines, where a redirect is the wrong gate: `/api/openapi.json`
  checks `getAuthUserId()` and answers `401`, the Clerk webhook authenticates by `verifyWebhook`
  signature and is *unauthorized by design*, and `/api/health` is open for probes. A new `/api`
  route inherits nothing and must carry its own check.

A Server Action needs its own authority check for the same structural reason: it is a separate POST
target, so nothing about the rendering request is replayed. `t/[tenantCode]/actions.ts` re-resolves
the school from the URL code carried in the `FormData` (never a tenant id from the form), resolves
the role with `resolveTrustedRole`, rejects anything but admin/coordinator as `denied`, and states
that both checks are "defence in depth and usability; the boundary is the `batches` UPDATE policy" —
which for anyone else matches zero rows and surfaces as `conflict-or-denied`. It ends by
`revalidatePath('/t/[tenantCode]', 'layout')`. `users/new/actions.ts` and `schools/new/actions.ts`
share the shape, gated on `resolveTrustedRole` and the platform-admin snapshot respectively.

The layout itself resolves identity once and hands it down: one `Promise.all` of
`getProfileSnapshot()` and the platform-admin check supplies the admin row, user card and switcher.
A failed profile read yields `null` role and an empty tenant list, so the shell renders a smaller,
honest menu — hiding, not denying, which is why the route and the action re-check. `/schools/new`
and `/users/new` are unscoped but not ungated: each renders its own explanation state instead of the
form, from `isPlatformAdmin` and `resolveTrustedRole` respectively.

## The scoped segment: `/t/[tenantCode]`

Office screens take the school from the URL segment (ADR-001 K1, a locked domain fact), because
SSR, shareable links and "never dropped" were the point. The segment layout turns that into a
validated scope *before any page renders*, and renders the four `RouteScope` arms from
`app/(dashboard)/tenant-scope.ts` there:

| `resolveRouteScope` arm | Layout renders |
|---|---|
| `ok` | `children` |
| `no-tenant-access` | `NoTenantAccessState` subject `"this school"` |
| `unknown` | "Couldn't verify your school access" — usually temporary, "Try again" → `/dashboard` |
| `not-a-member` | "School not available" — links to `resolved.fallback` when a default school exists |

A foreign or unknown code never falls back to "all schools": `scopedPath(fallback.code, 'dashboard')`
sends the caller to a school they do belong to, so the URL always ends up naming one.
[`modules/tenancy/domain/scope.ts`](../../modules/tenancy/domain/scope.ts) owns the rule beneath
(a scope exists only for a school in `profile.tenants`) — selection, not authorization (RULES rule
2, `[review]`); RLS still decides. `tenant-scope.ts` itself only fetches and folds, and both its
`getSignedInProfile` and `resolveRouteScope` are `cache()`-wrapped so a layout and its page pay one
profile read. `unknown` is kept apart from `no-tenant-access` so a provisioned coordinator is never
told they were never assigned.

`(sections)` is a group, not a URL segment: the eight scoped screens share one `loading.tsx` and
gain no path depth from it.

### Why `requireScope()` returns `null` instead of throwing

The constraint is structural: **a layout and its page render in parallel**, so a `notFound()` thrown
from the page races the layout's explanation of *which* of the four states applies and can win the
response. Returning `null` defers every render decision to the layout that already made it. Security
does not rest on the choice either way — with no scope there is no tenant id to query with — which
is why the readable outcome beats a 404 that flattens four situations into one.

Two consequences follow for anything new under the segment:

- A page's only obligation for the non-`ok` arms is `if (!resolved) return null;` as the first
  statement after `await requireScope(params)`. A page that renders its own state for an arm
  duplicates the layout and drifts from it; a page that *forgets* the guard runs its fetch with an
  undefined tenant id.
- The layout, not any page, owns every non-`ok` arm. Adding a variant means editing
  `t/[tenantCode]/layout.tsx` once.

**The scope guard does not cover the trainer case.** `requireScope` only redirects
`/trainer` once the scope is `ok`, and billing and report re-derive the trusted role and redirect
again on their own, because these screens hand full batch DTOs (billing deadline, BSRS) to client
components that RULES rule 5 (`[review]`) forbids for a trainer. The check sits in the page path,
not the layout, because a layout does not re-run on every client-side navigation; the dashboard page
redirects straight off `profile.role` from the validated scope rather than taking a second read.

**Loading placement.** `t/loading.tsx` sits *above* `[tenantCode]/layout.tsx` because a loading file
does not cover its own folder's layout, and that layout awaits the scope. Moving it inside the
segment leaves a school switch blank; this is the one placement in the tree that is load-bearing
rather than cosmetic.

### The legacy unscoped paths

`/batch-cards`, `/documents`, `/report`, `/table-view`, `/analytics`, `/activity-log`, `/billing`
survive for bookmarks as one-line stubs from `legacyRoute(section)` in
`app/(dashboard)/legacy-redirect.tsx`. `redirectToDefaultScope()` re-encodes every search param —
repeated keys included, through `URLSearchParams` — onto `/t/<default school>/<section>`, which
keeps `?batch=`/`?state=`/`?role=` intact across the hop; a bare-path redirect would drop the
caller's context. Only "no school" and "could not verify" render. `/dashboard` is the same machinery
behind a dispatch from `profile.role` — trainers to `/trainer`, admins to `/overview`, everyone else
falling through — and `/` is a bare `redirect('/dashboard')`.

## `/trainer`, unscoped by design

`/trainer/**` is unscoped (ADR-001 K1-redirect): trainer routes address by batch and the assignment
row carries the tenant, so a trainer never picks a school, and those pages call no scope resolver at
all. The two lists are kept apart at the shell: `resolveOperations` matches `o.op === 'settings'` on
a trainer route, and the admin and platform operation lists carry explicit `!isTrainerRoute`
conditions so they cannot drift; `Topbar` hides the activity bell the same way.

A trainer must also never land *inside* the office tree, and the `/dashboard` dispatch plus
`requireScope` are the two places that send them back.

## `?state=` and `?role=`, and what they may not do

Two query overrides exist for previewing and both are display-only; neither may widen authority.

- **`?state=`** forces a guard state. Its correctness is ordering, not the parameter: `denied` is
  answered first, a real `sync-failed` with zero rows is checked *before* the empty state (RULES
  rule 19, `[review]`), and a forced `sync-failed` on a non-empty snapshot falls through to the
  inline banner instead of replacing the screen. Dashboard's `guardState` and billing's early
  returns are the two call sites.
- **`?role=`** lets `resolveRouteRole` win over the trusted role for choosing a *render variant*,
  through `toOfficeRole`. The pitfall is structural: because `resolveRouteRole` falls through to
  `resolveTrustedRole`, a build that gates redirects on it keeps looking correct and only breaks the
  day someone depends on the preview value. A real trainer typing `?role=admin` still leaves for
  `/trainer`, because the redirects read `profiles.role` only.

## Next 16 / React 19 conventions that bite

`next ^16.4.6`, `react 19.2.4`. `CLAUDE.md` carries a `next dev`-re-added block: "This is NOT the
Next.js you know" — read the bundled guide under `node_modules/next/dist/docs/` before writing
route code, not training data.

- **`params` and `searchParams` are Promises.** Every route here `await`s them; a synchronous read
  type-checks only if the type is wrong, then yields `undefined` at runtime — the failure mode is an
  undefined tenant id, not a crash. Server Actions are the exception: they take a `FormData`
  argument because a form post has no route context.
- **Server Components by default, client islands on demand** (RULES rule 26, `[review]`) — layouts
  and pages are server components, which is why the gate can run per request; `Sidebar`/`Topbar`
  are the `'use client'` islands inside. Nothing in the tree carries `export const dynamic` or
  `force-dynamic`, so the gate's per-request guarantee is the session read, not a route config.
- **`?state=` and `?role=` are read server-side** (`await searchParams`, `firstParam`). No component
  currently calls `useSearchParams()`. Adding one puts a hook read behind a Suspense/prerender
  boundary; a `null` `useSearchParams` outside one silently opts its subtree into client rendering,
  and a page that then assumed search params on the server stops matching what the island shows.
- **`cache()` is request-scoped dedupe, not persistent caching** — `resolveRouteScope`,
  `getSignedInProfile` and the profile snapshot rely on it so a layout and its page pay one read.
- **`next.config.ts` deliberately holds almost nothing** — `turbopack.root` and
  `experimental.agentUpgrade` only, with no `redirects()`, `rewrites()` or `basePath`. Every legacy
  path is a real route file, so a new screen is a directory rather than a config line. `pnpm dev`
  runs `next dev --webpack` while the build is Turbopack; check the build before blaming routing.
- **Client islands bind actions with `useActionState`, not `useState` + `onSubmit`.**
  `RqmCodeEditor`, `CreateUserForm` and `CreateSchoolForm` destructure `[state, formAction, pending]`
  and derive their state during render; a hand-rolled handler loses pending state and the re-render
  after `revalidatePath`.

## Extension rules

- A **new scoped screen** is a directory under `t/[tenantCode]/(sections)/` plus a
  `SCOPED_SECTIONS` entry (a directory without the constant is not a valid legacy target). A **new
  unscoped office screen** goes under `(dashboard)/` and carries its own authority check unless
  everyone in the tenant may read it. Anything decided outside `(dashboard)` — a page, an API route,
  a Server Action — gates itself, and a new `/api` route gets no upstream gate at all.
- The segment layout is the only place that renders a scope state; everything else returns `null`.
- A redirect target a caller can influence needs sanitizing, and a legacy stub carries params
  through `URLSearchParams` rather than splicing them.
- `proxy.ts` needs no change for a new route; only the header stamping applies.

## What the tests cover

[`tests/unit/tenant-scope.test.ts`](../../tests/unit/tenant-scope.test.ts) pins scope construction,
the `scopedPath`/`parseScopedPath` round trip, and — through a Clerk-metadata-bearing mock — that
`resolveTrustedRole` answers from `profiles.role`;
[`tests/unit/tenant-access.test.ts`](../../tests/unit/tenant-access.test.ts) pins `unknown`-is-not-`none`.
`tests/unit/rqm-action.test.ts` is the only direct test of the action re-check, and the assertions
are the failure semantics: a `not-a-member` scope and a `viewer` role both return `denied` with no
write, while an `unknown` profile returns an `error` so the caller can retry rather than being told
they lack access. Nothing it asserts reaches RLS — the write layer is mocked — so it proves the
cheap checks are ordered ahead of the write, not that the policy fires.

The e2e suite proves the gate and nothing behind it, so arm outcomes rest on the pure
`scopeForCode`/`defaultScope` cases; the segment arms, the `/trainer` redirect, the layout/page
parallelism argument and the legacy-preserving param re-encode have no direct coverage. The rest of
the loop is on [Verification and Test Strategy](../operations/verification-and-test-strategy.md).