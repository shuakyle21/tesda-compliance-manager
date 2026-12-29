---
type: architecture
title: Routing, Layout Gates and the Request Path
description: How a URL becomes a rendered screen in the App Router — proxy.ts stamping x-pathname without gating, the (dashboard) layout as the only authentication gate, the by-design routes outside it, the /t/[tenantCode] segment layout's four scope arms, the layout-does-not-re-run trap that puts the trainer refusal in the page path, and the unscoped registry screens.
tags: [routing, app-router, route-groups, auth-gate, tenant-scope, route-handlers, legacy-redirects, failure-modes]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-19T01:47:06.082Z
sources:
  - id: openwiki-source-8b8ccbee2926d1d4e2880059
    resource: repo://app/(dashboard)/activity-log/page.tsx
  - id: openwiki-source-4ddc2be5b2adc07e50368090
    resource: repo://app/(dashboard)/batch-cards/page.tsx
  - id: openwiki-source-d5b285e555b6625fe0efdaa2
    resource: repo://app/(dashboard)/dashboard/page.tsx
  - id: openwiki-source-656e3bcbb84f88e06d0adaf3
    resource: repo://app/(dashboard)/documents/page.tsx
  - id: openwiki-source-1f0a12ecb6e407c4e68e28d8
    resource: repo://app/(dashboard)/layout.tsx
  - id: openwiki-source-a8f82cfd8b3b550b92770944
    resource: repo://app/(dashboard)/legacy-redirect.tsx
  - id: openwiki-source-c6dae8084d42ad61957f6c24
    resource: repo://app/(dashboard)/overview/page.tsx
  - id: openwiki-source-1eaeb220c49c9c71658189ce
    resource: repo://app/(dashboard)/profile/page.tsx
  - id: openwiki-source-0555213af97e8aa00bf4b119
    resource: repo://app/(dashboard)/schools/new/actions.ts
  - id: openwiki-source-75140e138296a68cc258200e
    resource: repo://app/(dashboard)/schools/new/page.tsx
  - id: openwiki-source-f58ae64a916f7cb6fffb67c4
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/analytics/page.tsx
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-b2197972d3af51fefd258a4a
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/documents/page.tsx
  - id: openwiki-source-b6f11838a613d9a90141b89e
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/loading.tsx
  - id: openwiki-source-79e2020a0930b43798845956
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx
  - id: openwiki-source-377995b97e2edfb728fa1c9e
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/table-view/page.tsx
  - id: openwiki-source-ce194fb513f902915fafa99b
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/actions.ts
  - id: openwiki-source-fac1d0830b5bfbb903fdd40f
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/dashboard/page.tsx
  - id: openwiki-source-7ded6d9e4b97a5fd4dd6e34e
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/layout.tsx
  - id: openwiki-source-747647acacf4633e7407bf5a
    resource: repo://app/(dashboard)/t/loading.tsx
  - id: openwiki-source-34483bdeb5950b355468581b
    resource: repo://app/(dashboard)/tenant-access.ts
  - id: openwiki-source-20d1ca31256bf756f33f5462
    resource: repo://app/(dashboard)/tenant-scope.ts
  - id: openwiki-source-8f796c53c61a2ef746e1465c
    resource: repo://app/(dashboard)/trainer/classes/%5BbatchId%5D/attendance/page.tsx
  - id: openwiki-source-7b9543b4db3c051ca275357e
    resource: repo://app/(dashboard)/trainer/classes/%5BbatchId%5D/documents/page.tsx
  - id: openwiki-source-6dcf63b91d0ebde445efd272
    resource: repo://app/(dashboard)/trainer/classes/page.tsx
  - id: openwiki-source-6e6cc525e98e274ad6c10b29
    resource: repo://app/(dashboard)/users/new/actions.ts
  - id: openwiki-source-c03196c12ed34c5537bd329f
    resource: repo://app/(dashboard)/users/new/page.tsx
  - id: openwiki-source-10b3652cdf3b3671bcca6980
    resource: repo://app/api-docs/page.tsx
  - id: openwiki-source-68af3e3f642433e778207bb3
    resource: repo://app/api-docs/SwaggerUIViewer.tsx
  - id: openwiki-source-006d9f24c9449e896a1cf6cf
    resource: repo://app/api/debug/auth-check/route.ts
  - id: openwiki-source-cb8dbb28d49f672186ae4f68
    resource: repo://app/api/health/route.ts
  - id: openwiki-source-b7d17004edb699b9eb5177e1
    resource: repo://app/api/openapi.json/route.ts
  - id: openwiki-source-c0ad955c03733d7d70ef6ec6
    resource: repo://app/api/webhooks/clerk/route.ts
  - id: openwiki-source-850cd942fe1e04537aa0d1df
    resource: repo://app/layout.tsx
  - id: openwiki-source-f63ba5482783f8aa31cd7fbd
    resource: repo://app/page.tsx
  - id: openwiki-source-d9ee1df1a1fa6105c9c562bf
    resource: repo://app/sign-in/%5B%5B...sign-in%5D%5D/sign-in-page.tsx
  - id: openwiki-source-a2371d6362e5db4bc834ad03
    resource: repo://CLAUDE.md
  - id: openwiki-source-6c5e30490a0c4602d7931405
    resource: repo://docs/adr/ADR-001-billing-and-domain-model.md
  - id: openwiki-source-c06996997d123afe275c62d8
    resource: repo://docs/security/FINDINGS.md
  - id: openwiki-source-77b021311c7cb4c8d8432fb2
    resource: repo://e2e/auth.spec.ts
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-ef35f26971a6d0a70c82ba10
    resource: repo://modules/auth/data/auth.ts
  - id: openwiki-source-3da0446fc6c5da744a43e0a3
    resource: repo://modules/auth/data/role.ts
  - id: openwiki-source-d8c97a76fddda28591be8a4c
    resource: repo://modules/auth/domain/redirectUrl.ts
  - id: openwiki-source-8a957fbe8858dc98cb72f611
    resource: repo://modules/auth/domain/sessionExists.ts
  - id: openwiki-source-29c6cd7beade9bbc9186ac24
    resource: repo://modules/auth/ui/SignOutButton.tsx
  - id: openwiki-source-128693abfd554d0f93b3a906
    resource: repo://modules/auth/ui/SignUpModal.tsx
  - id: openwiki-source-6d9a7943f1ca24910c3bbd3b
    resource: repo://modules/batches/ui/RqmCodeEditor.tsx
  - id: openwiki-source-7cb0b5f9c6ed9ed4128872a0
    resource: repo://modules/shell/ui/Sidebar.tsx
  - id: openwiki-source-a73ad3d1378cdffc9904678c
    resource: repo://modules/shell/ui/Topbar.tsx
  - id: openwiki-source-b5e9a80328ba1dcd462db5c3
    resource: repo://modules/tenancy/domain/scope.ts
  - id: openwiki-source-028e25cdf562361e238fc406
    resource: repo://modules/tenancy/ui/CreateSchoolForm.tsx
  - id: openwiki-source-8e7d5d9b6492b85170c2d1cd
    resource: repo://modules/tenancy/ui/CreateUserForm.tsx
  - id: openwiki-source-50a18d054b596a7ed0eeffb0
    resource: repo://next.config.ts
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-e942cb2f2c6b2538f046eef6
    resource: repo://proxy.ts
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-03656dd9cbbc89345a506c19
    resource: repo://supabase/migrations/20260528160300_create_tenant_scoped_schema.sql
  - id: openwiki-source-e1c58fb209c8aac5e0abb15d
    resource: repo://tests/unit/display-role.test.ts
  - id: openwiki-source-34d1790c8509224339ebf77e
    resource: repo://tests/unit/redirect-url.test.ts
  - id: openwiki-source-e251531b107f39bce86744e7
    resource: repo://tests/unit/rqm-action.test.ts
  - id: openwiki-source-14ec284a27da0fe167f9a1ef
    resource: repo://tests/unit/session-exists.test.ts
  - id: openwiki-source-0fd3605db2590862922583b6
    resource: repo://tests/unit/tenant-access.test.ts
  - id: openwiki-source-15e8a5a27099d775d1c019e1
    resource: repo://tests/unit/tenant-scope.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-29T04:29:52.691Z" }
---

# Routing, Layout Gates and the Request Path

RLS decides every row, but it decides nothing until a request carries an identity and a tenant id to
query with. That is this page's whole subject, and the work is split four ways on purpose: `proxy.ts`
stamps one header and gates nothing, the `(dashboard)` layout performs the only authentication
check, the `/t/[tenantCode]` segment layout renders the only scope state, and each page resolves its
own scope and refuses trainers. Which layer applies is decided by *where a file sits* in `app/` — the
tree is the authorization map, not decoration. The boundary underneath is on
[Tenant Isolation at Runtime](tenant-isolation-and-rls.md); identity helpers and provisioning on
[Auth and Provisioning](../modules/auth-and-provisioning.md); the end-to-end scoping/role workflow
and the `?state=`/`?role=` overrides on
[Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md).

## The request path, stamp to policy

```mermaid
flowchart TD
    Req["Browser request"] --> Proxy["proxy.ts: clerkMiddleware<br/>stamps x-pathname, returns next()"]
    Proxy --> Where{"where does the route live?"}

    Where -->|"/api/*"| Api["per-route machine gate:<br/>401, signature, or open probe"]
    Where -->|"/api-docs"| Docs["requireAuthenticatedUser()<br/>in the page itself"]
    Where -->|"/sign-in, /sign-up"| Open["open by necessity"]

    Where -->|"inside (dashboard)"| Gate["(dashboard)/layout.tsx<br/>requireAuthenticatedUser()"]
    Gate -->|no session| SignIn["redirect /sign-in"]
    Gate -->|"session + x-pathname"| Shell["shell header decides isTrainerRoute;<br/>one cached profile read"]
    Shell --> Screen{"which screen?"}

    Screen -->|"/, /dashboard"| Dispatch["role dispatch:<br/>trainer → /trainer,<br/>admin → /overview,<br/>else default-school redirect"]

    Screen -->|"/t/[tenantCode]/…"| Seg["t/[tenantCode]/layout.tsx:<br/>resolveRouteScope(code)"]
    Seg -->|"non-ok arm"| Arm["layout renders: no access /<br/>could not verify / not available"]
    Seg -->|"ok (children)"| Page["page: requireScope(params)<br/>cached, same scope"]
    Page -->|"trainer"| Tr["redirect /trainer"]
    Page -->|"null"| State["layout already rendered the arm;<br/>page returns null"]
    Page -->|"scope + profile"| Fetch["fetch: anon client,<br/>token via accessToken callback"]
    Fetch --> RLS["RLS decides rows"]

    Screen -->|"unscoped office screen<br/>(/overview, /profile,<br/>/users/new, /schools/new)"| Scoped["its own gate:<br/>admin, platform-admin or open read"]
    Screen -->|"legacy stub"| Legacy["/batch-cards, /documents, …<br/>redirect to default school"]

    Fetch -.-> Action["Server Action POST:<br/>re-resolve code, resolveTrustedRole"]
    Scoped -.-> Action
```

The sections below walk this diagram in order and then cover what leaves the path entirely.

## `proxy.ts` gates nothing by design

The handler's entire body copies `request.nextUrl.pathname` into an `x-pathname` forwarded header
and returns `NextResponse.next()`: no session check, no redirect, no per-path matcher
([`proxy.ts`](../../proxy.ts)). Its `matcher` list does work of a different kind — besides excluding
`_next` and static extensions it *names* `/__clerk/(.*)` and `/(api|trpc)(.*)` so Clerk's inbound
webhook reaches the app through the middleware rather than being short-circuited.

The header is presentation plumbing with one server consumer, the `(dashboard)` layout, which
derives `isTrainerRoute` from it and hands that boolean to `Sidebar` and `Topbar`. `CLAUDE.md` states
the same model — the middleware "does **not** gate access" ([`CLAUDE.md`](../../CLAUDE.md)) — and
[`e2e/auth.spec.ts`](../../e2e/auth.spec.ts) says in its header that the redirect belongs to the
layout rather than `proxy.ts`, then asserts only the symptom (`/dashboard` → `/sign-in`). So the
convention is recorded, not enforced: nothing fails if a new route assumes the middleware.

**Failure modes.** `clerkMiddleware` sounds like route protection, so a route that "relies on the
middleware" protects nothing — and because the middleware never redirects, a request to `/api/*` or
any route outside the group arrives with no identity at all until the route itself asks for one. The
header consumer reads `headers().get('x-pathname') ?? ''`, so a blank value silently means "office
route" and the trainer-only nav omissions lapse, and any client that reaches the app without passing
through the middleware (a mocked render, a direct handler call) blanks it too. The shell is also
deliberately split about path source: the layout's server read feeds `isTrainerRoute`, while `Sidebar`
and `Topbar` call `usePathname()` for the current school, so the two views can disagree
mid-navigation. The header is a hint, never an authority.

## The only gate, and the routes outside it by design

`(dashboard)` never appears in the URL; it exists to hang one layout over every office screen. The
gate is its **first statement** — `const clerkUserId = await requireAuthenticatedUser()` — before
any header read, any profile fetch, any JSX. `requireAuthenticatedUser()` redirects to `/sign-in`
when [`auth().userId`](../../modules/auth/data/auth.ts#L18-L22) is absent and otherwise returns the
id as a non-nullable `string`, so no later line can continue with `null`.

The root [`app/layout.tsx`](../../app/layout.tsx) mounts `ClerkProvider` and nothing else: no route is
protected by being in `app/`. Everything outside `(dashboard)` is unguarded until the route calls the
gate itself (RULES rule 26), and the exemptions sit outside it *on purpose* because a redirect is the
wrong answer for their caller:

- **`/sign-in`, `/sign-up`** — open by necessity, and the one attacker-controlled redirect input in
  the tree. The route files themselves are not in this checkout (see the note below), but the
  sanitizer they exist for is: [`sanitizeRedirectUrl`](../../modules/auth/domain/redirectUrl.ts) admits a same-origin path
  and returns `/` for everything else, pinned by
  [`tests/unit/redirect-url.test.ts`](../../tests/unit/redirect-url.test.ts) against absolute URLs,
  protocol-relative origins, the `/\evil.com` backslash trick and scheme-bearing targets. The
  account-side UI lives in [`SignUpModal.tsx`](../../modules/auth/ui/SignUpModal.tsx), which routes
  Google sign-up back through `/sign-in/sso-callback` and finishes at `/dashboard`;
  [`SignOutButton`](../../modules/auth/ui/SignOutButton.tsx) hands Clerk `redirectUrl: '/sign-in'`.
- **`/api/webhooks/clerk`** — Clerk posts before any session exists, so a redirect would strand the
  sender. `verifyWebhook` on the `CLERK_WEBHOOK_SIGNING_SECRET` signature *is* the substitute for the
  session; a failed verification is a `400` and no provisioning runs
  ([`route.ts`](../../app/api/webhooks/clerk/route.ts)). Because `proxy.ts` gates nothing, the route
  needs no middleware exclusion to stay reachable — and the route's own comment says so.

Nothing else gets a free pass: [`/api-docs`](../../app/api-docs/page.tsx) awaits
`requireAuthenticatedUser()` before mounting the Swagger viewer, and `/api/*` gates per route by
machine semantics — [`/api/openapi.json`](../../app/api/openapi.json/route.ts) answers `401` when
`getAuthUserId()` is `null` (a redirect would be invisible to `fetch`), while
[`/api/health`](../../app/api/health/route.ts) answers `{status:"ok"}` and
[`/api/debug/auth-check`](../../app/api/debug/auth-check/route.ts) is identity-probing by nature
(and `404`s in production).

> **A path caveat worth knowing.** `app/sign-in/[[...sign-in]]/sign-in-page.tsx` — the file the
> sanitizer's and the demo-credential findings name — is not present in the current checkout; `ls
> app/sign-in` is empty, and no import names it. The helper, its test and the modal that drives the
> flow are present. Grep by symbol, not by that path.

### The route-handler surface, in full

`app/api/` holds exactly four handlers, and each one picks its own gate because a machine caller
cannot follow a redirect:

| Route | Method | Gate | Answer outside it |
|---|---|---|---|
| [`/api/openapi.json`](../../app/api/openapi.json/route.ts) | `GET` | `getAuthUserId()` check | `401 {error:"Unauthorized"}` |
| [`/api/webhooks/clerk`](../../app/api/webhooks/clerk/route.ts) | `POST` | `verifyWebhook` signature | `400 "Verification failed"` |
| [`/api/health`](../../app/api/health/route.ts) | `GET` | none — a liveness probe | always `{status:"ok"}` |
| [`/api/debug/auth-check`](../../app/api/debug/auth-check/route.ts) | `GET` | none; `export const dynamic = 'force-dynamic'` | `404` under `NODE_ENV=production`, else a `verdict` diagnostic |

The debug handler is the only one that reports *why* the Clerk → Supabase chain failed — it separates
"Supabase unconfigured", "no Clerk session", "token rejected" and "authenticated but no profile row",
which is exactly the detail RULES rule 6 keeps out of ordinary UI. It deliberately selects `id` from
`profiles` and nothing else. Swagger reaches the spec through the same `401`-protected route
(`<SwaggerUI url="/api/openapi.json" />`), so a signed-out `/api-docs` visitor is redirected to
`/sign-in` by the page before the viewer is mounted.

## The guarded layout bootstraps the request

Past the gate the layout does the reads every descendant depends on, once: the `x-pathname` read for
the trainer nav, then `Promise.all([getProfileSnapshot, resolveIsPlatformAdmin])` on one snapshot for
the admin row (`isAdmin`, narrowed by `resolveTrustedRole` — not `resolveRouteRole`, whose `?role=`
preview would let a caller conjure the row), the name, the tenant list and the default school
<!-- openwiki: broken internal link [../../app/%28dashboard%29/layout.tsx] file "../../app/%28dashboard%29/layout.tsx" does not exist. Fix the href or restore the target, then delete this comment. -->
([`layout.tsx`](../../app/%28dashboard%29/layout.tsx)). `isPlatformAdmin` is a separate axis read from
`platform_admins` through a `security definer` RPC, never from `profiles.role`. All of it is
**hiding, not denying**: a failed profile read yields a `null` role and an empty list, and the route,
the action and RLS re-check. The KPI row is not here either — a root layout does not re-render on
client-side navigation, so a row placed in it kept the previous school's numbers after a switch.

The header read has two live consumers, not one: `Sidebar` uses `isTrainerRoute` to strip Import CSV
and both the admin and platform-operator lists ([`Sidebar.tsx`](../../modules/shell/ui/Sidebar.tsx)),
and `Topbar` uses it to drop the notification bell, which would otherwise link into an Activity Log a
trainer cannot open ([`Topbar.tsx`](../../modules/shell/ui/Topbar.tsx)). Both default the prop to
`false`, so a missed value shows the smaller menu rather than the larger one.

### The unscoped office screens each carry their own gate

Four routes sit inside `(dashboard)` — so they get the session gate and the shell — but outside
`t/`, and each picks its own authority check because none of them is about one school:

| Route | Gate (all trusted-role / platform axis, never `?role=`) | Outcome outside it |
|---|---|---|
<!-- openwiki: broken internal link [../../app/%28dashboard%29/overview/page.tsx] file "../../app/%28dashboard%29/overview/page.tsx" does not exist. Fix the href or restore the target, then delete this comment. -->
| [`/overview`](../../app/%28dashboard%29/overview/page.tsx) | `resolveTrustedRole(profile.role) === 'admin'` | redirect `/dashboard` (a retry link only on `unknown`) |
<!-- openwiki: broken internal link [../../app/%28dashboard%29/users/new/page.tsx] file "../../app/%28dashboard%29/users/new/page.tsx" does not exist. Fix the href or restore the target, then delete this comment. -->
| [`/users/new`](../../app/%28dashboard%29/users/new/page.tsx) | `resolveTrustedRole` is `admin` | `EmptyState` "Only admins can add users" |
<!-- openwiki: broken internal link [../../app/%28dashboard%29/schools/new/page.tsx] file "../../app/%28dashboard%29/schools/new/page.tsx" does not exist. Fix the href or restore the target, then delete this comment. -->
| [`/schools/new`](../../app/%28dashboard%29/schools/new/page.tsx) | `getPlatformAdminSnapshot().isPlatformAdmin` | `EmptyState` "Only the platform operator can add schools" |
<!-- openwiki: broken internal link [../../app/%28dashboard%29/profile/page.tsx] file "../../app/%28dashboard%29/profile/page.tsx" does not exist. Fix the href or restore the target, then delete this comment. -->
| [`/profile`](../../app/%28dashboard%29/profile/page.tsx) | none — it is the caller's own account | — |

`/overview` reads the caller through `getSignedInProfile` before its admin check, so the read's own
verdict escapes the redirect: an `unknown` read renders the try-again `EmptyState` with a retry link
back to `/overview`, while a `none` read or a non-admin is sent to `/dashboard`, and only past that
pair does the check end at a `NoTenantAccessState` for a caller with no memberships. `/overview` is
the one screen that legitimately spans schools: it reads every school the caller belongs to and
groups figures per school, so it must *not* call `requireScope`. `/schools/new` is the
inverse case — a school with no members cannot satisfy a membership-scoped `tenants` policy — which
is why the registry gate is platform admin, a different axis from `profile_role` (ADR-006).
`/users/new` and `/schools/new` also render *before* redirecting anyone: a signed-out hit gets a
"Sign in" `EmptyState` rather than a 307, precisely because their guards are their own.

## The scoped segment: `/t/[tenantCode]`

Office screens take the school from the URL segment (ADR-001 K1: SSR-native, shareable, never
<!-- openwiki: broken internal link [../../app/%28dashboard%29/t/%5BtenantCode%5D/layout.tsx] file "../../app/%28dashboard%29/t/%5BtenantCode%5D/layout.tsx" does not exist. Fix the href or restore the target, then delete this comment. -->
dropped). [`t/[tenantCode]/layout.tsx`](../../app/%28dashboard%29/t/%5BtenantCode%5D/layout.tsx) turns
that segment into a validated scope *before any page renders* and is the only place that renders a
non-`ok` arm of `resolveRouteScope`:

| `resolveRouteScope` arm | Layout renders |
|---|---|
| `ok` | `children` |
| `no-tenant-access` | `NoTenantAccessState` subject `"this school"` |
| `unknown` | "Couldn't verify your school access" — usually temporary, "Try again" → `/dashboard` |
| `not-a-member` | "School not available" — links to `scopedPath(resolved.fallback.code, 'dashboard')` when a default school exists |

A foreign or unknown code never falls back to "all schools": the caller is sent to a school they do
belong to, so the URL ends up naming one.
[`modules/tenancy/domain/scope.ts`](../../modules/tenancy/domain/scope.ts) is the rule underneath —
a scope exists only for a school in `profile.tenants`, so it is *selection, not authorization*
(RULES rule 2); RLS still decides.

`(sections)` is a group, not a URL segment, so the seven section screens under it share one
`loading.tsx`
<!-- openwiki: broken internal link [../../app/%28dashboard%29/t/%5BtenantCode%5D/(sections] file "../../app/%28dashboard%29/t/%5BtenantCode%5D/(sections" does not exist. Fix the href or restore the target, then delete this comment. -->
([`(sections)/loading.tsx`](../../app/%28dashboard%29/t/%5BtenantCode%5D/(sections)/loading.tsx)) and gain
no path depth from it. Their bottom bar is the same `cache()`d `resolveRouteScope` the layout already
awaited, so a settled page costs no second profile read; the first one, during a school switch, is the
only suspension, and `t/loading.tsx` (below) is what covers it.

Two payload boundaries live at this level and are worth knowing before adding a page. A screen that is
**not** in `SCOPED_SECTIONS` must not call `requireScope`: `/profile` and `/overview` are single pages
inside `(dashboard)` but outside `t/`, and `/overview` is *unscoped by design*. And every scoped screen
hands full batch DTOs to client components, which is why the trainer refusal below is structural
rather than a per-page courtesy.

### Why `requireScope()` renders nothing instead of throwing

The constraint is structural: **a layout and its page render in parallel**, so a `notFound()` thrown
from the page races the layout's explanation of *which* of the four states applies and can win the
response. Returning `null` defers every render decision to the layout that already made it. Security
does not rest on the choice in either direction — with no scope there is no tenant id to query with —
which is exactly why the readable outcome beats a 404 that flattens three distinct situations into
one.

Three consequences follow for anything new under the segment:

- A page's only obligation on the non-`ok` arms is `if (!resolved) return null;` immediately after
  `await requireScope(params)`. A page that renders its own state duplicates the layout and drifts
  from it; a page that *forgets* the guard runs its fetch with an undefined tenant id.
- The layout, not any page, owns every non-`ok` arm. Adding a variant means editing the segment
  layout once.
- The returned `profile` is the field that makes the page-side refusal and role narrowing free
  (`const { scope, profile } = resolved`), which is why screens that need authority take it from
  here rather than re-reading.

`requireScope` and `resolveRouteScope` are `cache()`-wrapped, so the layout and the page share one
profile read per request — dedupe, not persistent caching.

<!-- openwiki: broken internal link [../../app/%28dashboard%29/t/loading.tsx] file "../../app/%28dashboard%29/t/loading.tsx" does not exist. Fix the href or restore the target, then delete this comment. -->
**Loading placement.** [`t/loading.tsx`](../../app/%28dashboard%29/t/loading.tsx) sits *above*
`[tenantCode]/layout.tsx` because a loading file does not cover its own folder's layout, and that
layout awaits the scope; it therefore shows during a school switch, the one placement in the tree
that is load-bearing rather than cosmetic. Loading and state expectations are RULES rule 24.

## `/trainer`, unscoped by design — and the trap that dictates where the refusal lives

`/trainer/**` is unscoped (ADR-001 K1-redirect): trainer routes address by batch, `/trainer/classes`
and `/trainer/classes/[batchId]/…` carry a `batchId` in the path, and the row carries its own
<!-- openwiki: broken internal link [../../app/%28dashboard%29/trainer/page.tsx] file "../../app/%28dashboard%29/trainer/page.tsx" does not exist. Fix the href or restore the target, then delete this comment. -->
`tenant_id`, so a trainer never picks a school. [`trainer/page.tsx`](../../app/%28dashboard%29/trainer/page.tsx)
reads batches through `getBatchesSnapshot()` with no tenant filter at all, because `can_read_batch`
already limits the rows and `deriveTrainerMetrics` strips billing fields server-side. The leaf
screens are still placeholders — `classes`, `classes/[batchId]/attendance` and
`classes/[batchId]/documents` are synchronous components that never touch `params` and render an
EmptyState — so the `batchId` segment is currently structural only. Nothing sends someone *out* of
`/trainer` either: the redirect is one-way, and `Topbar`'s bell is dropped for the same reason.

**A trainer must never land inside the office tree** — those screens hand full batch DTOs (billing
deadline, BSRS) to client components, which RULES rule 5 forbids. So `requireScope` redirects to
`/trainer` on the first `ok` arm, before the page fetches, and the `/dashboard` dispatch does the
same from `profile.role`.

The refusal lives in `requireScope` and not in the segment layout precisely because **a layout does
not re-run on client-side navigation** — a check up there could be skipped between renders. That trap
is the general rule for this tree. The first drafts of `docs/security/FINDINGS.md` (F-08) record what
skipping it cost: the office pages under `/t/` had no trainer check at all and shipped full batch
objects, and the two pages that did redirect still let a trainer through whenever the profile lookup
failed. Today every one of the eight scoped pages calls `requireScope`, so the refusal is uniformly
on the path.

Two screens *repeat* it themselves rather than trusting the shared one:
<!-- openwiki: broken internal link [../../app/%28dashboard%29/t/%5BtenantCode%5D/(sections] file "../../app/%28dashboard%29/t/%5BtenantCode%5D/(sections" does not exist. Fix the href or restore the target, then delete this comment. -->
[`(sections)/billing/page.tsx`](../../app/%28dashboard%29/t/%5BtenantCode%5D/(sections)/billing/page.tsx)
<!-- openwiki: broken internal link [../../app/%28dashboard%29/t/%5BtenantCode%5D/(sections] file "../../app/%28dashboard%29/t/%5BtenantCode%5D/(sections" does not exist. Fix the href or restore the target, then delete this comment. -->
and [`(sections)/report/page.tsx`](../../app/%28dashboard%29/t/%5BtenantCode%5D/(sections)/report/page.tsx)
re-derive `resolveTrustedRole(dbRole)` from a fresh read and `redirect('/trainer')` before fetching —
the gate is on `profiles.role` only, because a real trainer requesting `?role=admin` must not skip it.
The school dashboard repeats the refusal too, but more cheaply: it re-checks the raw
`profile.role === 'trainer'` off the scope `requireScope` already returned
<!-- openwiki: broken internal link [../../app/%28dashboard%29/t/%5BtenantCode%5D/dashboard/page.tsx#L74-L78] file "../../app/%28dashboard%29/t/%5BtenantCode%5D/dashboard/page.tsx" does not exist. Fix the href or restore the target, then delete this comment. -->
([`dashboard/page.tsx`](../../app/%28dashboard%29/t/%5BtenantCode%5D/dashboard/page.tsx#L74-L78)).
The billing and report screens also derive their `tenantAccess` from that snapshot so the
`no-tenant-access` fold needs no extra fetch
<!-- openwiki: broken internal link [../../app/%28dashboard%29/tenant-access.ts] file "../../app/%28dashboard%29/tenant-access.ts" does not exist. Fix the href or restore the target, then delete this comment. -->
([`resolveTenantAccess`](../../app/%28dashboard%29/tenant-access.ts) still exists unimported, kept for
a route that wants the verdict without a profile). `batch-cards`, `documents` and `table-view` resolve
the trusted role too, but only to narrow what they render — the refusal is `requireScope`'s.

There is a second reason the check cannot live in a layout: the `/dashboard` dispatch has to read
`profile.role` to know *whether* to refuse, and a layout would pay that read on every office route.
The refusal is cheap only because it rides a scope resolution the page needed anyway.

## A page gate cannot cover a Server Action

An action is a separate POST target into the same route segment — nothing about the rendering request
is replayed, so it inherits neither the layout gate nor the page's `requireScope`.
<!-- openwiki: broken internal link [../../app/%28dashboard%29/t/%5BtenantCode%5D/actions.ts] file "../../app/%28dashboard%29/t/%5BtenantCode%5D/actions.ts" does not exist. Fix the href or restore the target, then delete this comment. -->
[`t/[tenantCode]/actions.ts`](../../app/%28dashboard%29/t/%5BtenantCode%5D/actions.ts) therefore re-runs
its own authority chain per request: the school is re-resolved from the URL code carried in the
`FormData` (never a tenant id from the form), the role is read through `resolveTrustedRole` (never the
`?role=` preview), and anything but admin/coordinator is `denied` — before a single write. An
`unknown` scope returns an *error*, not `denied`, so "could not check" is never reported as a refusal.
The file's own comment states the ceiling: the checks are defence in depth and usability, and the
boundary stays the `batches` UPDATE policy, which for anyone else matches zero rows and surfaces as
`conflict-or-denied`. `users/new/actions.ts` and `schools/new/actions.ts` share the shape
<!-- openwiki: broken internal link [../../app/%28dashboard%29/users/new/actions.ts] file "../../app/%28dashboard%29/users/new/actions.ts" does not exist. Fix the href or restore the target, then delete this comment. -->
([`authorizeAdminCaller`](../../app/%28dashboard%29/users/new/actions.ts),
<!-- openwiki: broken internal link [../../app/%28dashboard%29/schools/new/actions.ts] file "../../app/%28dashboard%29/schools/new/actions.ts" does not exist. Fix the href or restore the target, then delete this comment. -->
[`authorizePlatformAdmin`](../../app/%28dashboard%29/schools/new/actions.ts) — a different axis again);
the create-user one carries an un-RLS'd Clerk invitation that makes its admin check load-bearing,
unlike the rest.

Rule 4 (viewer server-denied on writes) is satisfied in exactly this place, not in a hidden button: a
viewer's action runs, is refused, and returns a form state. The gate order matters as much as the
checks — cheap identity and role resolution run first — and
[`tests/unit/tenant-scope.test.ts`](../../tests/unit/tenant-scope.test.ts) also pins the pieces that
order rests on (it mocks Clerk `publicMetadata.role` as admin and asserts `resolveTrustedRole` answers
from `profiles.role` regardless, and that a missing profile row resolves `null` rather than falling
back to Clerk) while proving nothing about the policy itself.
[`tests/unit/rqm-action.test.ts`](../../tests/unit/rqm-action.test.ts) mocks the write layer, so it
proves the cheap checks run ahead of the write and that a denied write leaves `setBatchRqmCode`
uncalled — a non-member and a viewer are both `denied`, an `unknown` scope is an error — but not that
the `batches` UPDATE policy itself fires.

**Page-level role narrowing is durability, not the boundary.** `batch-cards`, `documents`,
`table-view` and `dashboard` all resolve `resolveTrustedRole(profile.role)` (or `toOfficeRole` on the
raw role, for the dashboard's read-only note) to decide whether to pass an edit path at all, and
comment it as usability only. That is the shape to copy: a screen narrows what it renders, and the
action plus RLS still refuse.

## The legacy unscoped paths and the `/dashboard` dispatch

`/batch-cards`, `/documents`, `/report`, `/table-view`, `/analytics`, `/activity-log`, `/billing`
survive for bookmarks as three-line stubs built by `legacyRoute(section)` in
<!-- openwiki: broken internal link [../../app/%28dashboard%29/legacy-redirect.tsx] file "../../app/%28dashboard%29/legacy-redirect.tsx" does not exist. Fix the href or restore the target, then delete this comment. -->
[`legacy-redirect.tsx`](../../app/%28dashboard%29/legacy-redirect.tsx) — each a real route file, because
`next.config.ts` declares no `redirects()`. `redirectToDefaultScope()` re-encodes every search param —
repeated keys included, through `URLSearchParams` — onto `/t/<default school>/<section>`, which is
what keeps `?batch=`/`?state=`/`?role=` intact across the hop; a bare-path redirect would silently drop
the caller's context. Only "no school" and "could not verify" render here, and the "Try again" link
points back at the *legacy* path rather than at a school, because no school resolved.

The stubs are the only place `redirectToDefaultScope` is reached from; it lives in
<!-- openwiki: broken internal link [../../app/%28dashboard%29/tenant-scope.ts] file "../../app/%28dashboard%29/tenant-scope.ts" does not exist. Fix the href or restore the target, then delete this comment. -->
[`tenant-scope.ts`](../../app/%28dashboard%29/tenant-scope.ts) beside `requireScope` because it is the
mirror problem — a legacy path has no segment to resolve from, so the *default* school stands in.

`/dashboard` runs the same machinery behind a dispatch from `profile.role` (trainers → `/trainer`,
admins → `/overview`, everyone else falling through to `LegacyScopeRedirect` with
`section="dashboard"`), and `/` is a bare `redirect('/dashboard')` ([`app/page.tsx`](../../app/page.tsx)).
A `none`/`unknown` profile also falls through to the legacy redirect rather than to a role branch, so
"we could not read you" and "you have no profile row" share one honest outcome.

## Next 16 / React 19 conventions that bite

- **`params` and `searchParams` are Promises** (`next ^16.4.6`, `react 19.2.4`,
  [`package.json`](../../package.json)). Every route here `await`s them; a synchronous read
  type-checks only if the type is wrong, then yields `undefined` at runtime — the failure mode is an
  undefined tenant id, not a crash. Server Actions are the exception: they take a `FormData` argument
  because a form post has no route context.
- **Server Components by default, client islands on demand** (RULES rule 26) — layouts and pages are
  server components, which is why the gate can run per request; `Sidebar`/`Topbar` are the
  `'use client'` islands inside. `metadata` lives in the (server) [`app/layout.tsx`](../../app/layout.tsx)
  for the same reason.
- **Client islands bind actions with `useActionState`, not `useState` + `onSubmit`** — a hand-rolled
  handler loses pending state and the re-render after `revalidatePath`.
- **`next.config.ts` deliberately holds almost nothing** — no `redirects()`, `rewrites()` or
  `basePath`; only a Turbopack `root` and `experimental.agentUpgrade: "security"`. A new screen is a
  directory rather than a config line.

## Extension rules and the gap no check closes

- A **new scoped screen** is a directory under `t/[tenantCode]/(sections)/` plus a `SCOPED_SECTIONS`
  entry in [`scope.ts`](../../modules/tenancy/domain/scope.ts) — the constant is what makes a section a
  valid redirect target as well as a valid route. A **new unscoped office screen** goes under
  `(dashboard)/` and carries its own authority check unless everyone in the tenant may read it; a
  screen that legitimately spans schools (`/overview`) must *not* call `requireScope`. Anything
  decided outside `(dashboard)` — a page, an API route, a Server Action — gates itself (rule 26), and
  a machine caller gets a status, not a redirect.
- The segment layout is the only place that renders a scope state; everything else returns `null`.
- A redirect target a caller can influence needs sanitizing, and a legacy stub carries params through
  `URLSearchParams` rather than splicing them.
- `proxy.ts` needs no change for a new route; only the header stamping applies. A new route that needs
  Clerk's own machinery must still be named in the `matcher`, and a new server consumer of the path
  should read `x-pathname` rather than trusting a client `usePathname()` for anything but cosmetics.

The one case the gate order does *not* cover is a page that bypasses `requireScope` or fetches before
awaiting it: nothing in `app/` or `eslint.config.mjs` enforces the call (the lint zones only police
`app → modules → shared → lib/supabase` imports), so re-checking the trainer refusal and the `null`
guard is a review obligation, not a type error. A route that is unguarded for a different reason —
living outside `(dashboard)` without calling the gate — fails the same way, silently, and returns data
to an anonymous caller.
