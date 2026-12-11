---
type: Architecture
title: Architecture Overview
description: The map of TVI-CAMS — what the system is and is not, the stack and where it ends, the Clerk → proxy.ts → requireAuthenticatedUser() → anon-key client → RLS auth chain with its failure modes, the role-truth split, the ESLint-enforced app → modules → shared → lib/supabase import model, a one-line-per-module catalog including the three README-only stubs, and the docs precedence chain.
tags: [architecture, overview, nextjs, supabase, clerk, rls, module-boundaries, adr]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-10T10:57:46.489Z
---

# Architecture Overview

TVI-CAMS is an internal multi-tenant compliance working layer for TVI schools running TESDA scholarship batches (TWSP/CFSP): batch lifecycle, documents, LAMR evidence, attendance, and TESDA billing documents generated as populated `.docx` files. TESDA SIS/T2MIS/BSRS remain authoritative — this is an internal working layer only, and no UI copy may imply official approval or submission ([`RULES.md`](../../RULES.md) rule 27, locked by [ADR-001](../../docs/adr/ADR-001-billing-and-domain-model.md)).

This page is the map. Each section names the neighbour that owns its depth; none of them is re-explained here.

## What the system is, and is not

- **One Next.js app talking directly to one hosted Supabase project.** No separate backend and **no staging environment** — which is why rule 36 is a `[deny]`: nothing runs against the live project, read-only `select`s included, without explicit permission (procedure on [Live Supabase and Migrations](../operations/live-supabase-and-migrations.md)).
- **Not a TESDA portal.** Nothing here submits or approves; the copy boundary is rule 27.
- **Not an Express app.** A Node/TypeScript backend is documented as future-only in [`CLAUDE.md`](../../CLAUDE.md); do not build it or treat it as present.
- **Not a place for business logic in `app/`.** Routes fetch through a module's `data/` and compose module `ui/` (rule 11); other code goes inside its owning module (rule 12) — [Module Boundaries and the Data Layer Pattern](module-boundaries-and-data-pattern.md).
- **No design-system page.** UI rules are [`RULES.md` §4](../../RULES.md), rules 21–26; there is no `design-system.md` in this repo, so do not go looking for one.

## Stack

| Concern | Choice | Why it matters here |
| --- | --- | --- |
| Framework | Next.js 16 App Router (`next ^16.4.6`) | Server Components by default (rule 26) — and the layout gate only works because RSC renders per request |
| Dev / build | `next dev --webpack`; `next build` | Dev pins webpack while [`next.config.ts`](../../next.config.ts) sets a Turbopack `root`; the config also sets `experimental.agentUpgrade: "security"`, so a Next upgrade is a security-relevant change |
| UI / language | React `19.2.4`, TypeScript `strict` | checked by `pnpm exec tsc --noEmit`, which has no npm script |
| Identity | Clerk `@clerk/nextjs ^7.4.1` | `ClerkProvider` sits in the root [`app/layout.tsx`](../../app/layout.tsx); Clerk is identity only, never role authority |
| Data | hosted Supabase (Postgres + Storage) | RLS on that database is the security boundary (rule 1) |
| Tests | Vitest 4 (`tests/unit/`) and Playwright (`e2e/`) | two harnesses — [`vitest.config.mts`](../../vitest.config.mts) and [`playwright.config.ts`](../../playwright.config.ts), the latter booting its own dev server |
| Runtime | pnpm `9.15.4`, Node ≥ 22 | hard-required: Vitest 4's rolldown throws `ERR_INVALID_ARG_VALUE` on Node 21 before any test loads |

Feature work is organised as one module per PRD FR inside `modules/`, not by file type (DDD-influenced, TES-68).

## The auth chain

The whole guard model is one sentence: **identity is established by a layout, the database decides everything after that.** [`proxy.ts`](../../proxy.ts) stamps `x-pathname` and gates nothing; every layer below narrows from there.

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant P as proxy.ts (clerkMiddleware)
    participant L as app/(dashboard)/layout.tsx
    participant C as lib/supabase/server.ts
    participant DB as Postgres + RLS
    B->>P: GET /t/akb/billing
    P->>P: stamp x-pathname (no gate, no redirect)
    P->>L: forward
    L->>L: requireAuthenticatedUser() → redirect('/sign-in') if no userId
    L->>C: Promise.all([getProfileSnapshot, resolveIsPlatformAdmin])
    C->>C: accessToken callback → throw NO_CLERK_TOKEN_MESSAGE if no token
    C->>DB: query with the Clerk session token (anon key + sub claim)
    DB-->>C: RLS decides every row
    L-->>B: shell + children
```

Routing depth — the tree, the scope arms, the `/trainer` exception, the legacy-redirect factory — is on [Routing, Layout Gates and the Request Path](nextjs-routing-and-request-path.md). Three facts a reader must not invert:

1. **`proxy.ts` is context injection, not a gate.** It is `clerkMiddleware` whose only work is copying the pathname into an `x-pathname` header; its matcher excludes static assets and *re-adds* `__clerk` and `api`/`trpc` so the Clerk webhook is not short-circuited. No session check, no redirect. Commenting out `requireAuthenticatedUser()` would leave the whole `(dashboard)` group open — that is exactly what [`e2e/auth.spec.ts`](../../e2e/auth.spec.ts) tests.
2. **`app/(dashboard)/layout.tsx` is the only authentication gate.** Its first statement is `requireAuthenticatedUser()` — the four-line function in [`modules/auth/data/auth.ts`](../../modules/auth/data/auth.ts) that redirects to `/sign-in` when the Clerk `userId` is missing. Clerk deprecated `createRouteMatcher` in favour of exactly this. **A route outside `(dashboard)` is unguarded until it calls the gate itself**: [`app/api-docs/page.tsx`](../../app/api-docs/page.tsx) does, and `GET /api/health` returns a bare `{status: "ok"}` with no check at all.
3. **One identity read feeds the shell.** The layout runs `Promise.all([getProfileSnapshot, resolveIsPlatformAdmin])` and derives the admin-only nav row, name, tenant list and default school from that one snapshot, passing `isPlatformAdmin` as a *separate* boolean. A failed read yields `null` role and no tenants, so the shell renders a smaller, honest menu — hiding, not denying, which is why the route and the Server Action re-check.

**Failure modes.** [`lib/supabase/server.ts`](../../lib/supabase/server.ts) builds an **anon-key** client (Clerk's native third-party auth, not a JWT template — the schema needs no claim beyond `sub`) whose `accessToken` callback returns the session token. A missing token **throws `NO_CLERK_TOKEN_MESSAGE` rather than degrading to an `anon` client**: anon answers zero rows with no error, indistinguishable from "this user has no batches", and for a compliance tool the silent outcome is the dangerous one. The throw is lazy — it fires inside the callback when the query runs — so each caller's `catch` maps it to `sync-failed`. Separately, `isSupabaseConfigured()` yields `unconfigured` when env vars are absent, and neither state may substitute mock data; `sync-failed` must keep its banner (rule 19). [`/api/debug/auth-check`](../../app/api/debug/auth-check/route.ts) tells the two token verdicts apart in dev (404 in production, rule 6). Browser mirror in [`lib/supabase/client.ts`](../../lib/supabase/client.ts) has no callers — reads go through module `data/`.

**Both layout helpers are navigation-only.** A failed platform-admin check hides "Add school" instead of linking into a denial; the snapshot behind it (a `security definer` RPC, because `public.platform_admins` is granted to nobody) is what [`schools/new/page.tsx`](../../app/%28dashboard%29/schools/new/page.tsx) uses to tell `denied` from `sync-failed`, which need different screens (rule 24).

**RLS makes every authorization decision** from that identity, and is read on two pages: policy-map and helper-chain mechanics on [Supabase Data Model and RLS Policies](data-model-and-rls.md), and the runtime boundary on [Tenant Isolation and RLS](tenant-isolation-and-rls.md).

Two routes sit outside the gate by design: `GET /api/openapi.json` checks `getAuthUserId()` itself and answers `401`, and `POST /api/webhooks/clerk` is unauthenticated because it verifies Clerk's body signature with `verifyWebhook`. That webhook is the only `service_role` path — route → [`modules/auth/data/provisioning.ts`](../../modules/auth/data/provisioning.ts), which creates profiles as `viewer` and flips `is_active = false` on delete. **The service role is confined there because it bypasses RLS entirely**; no other path lacks a `sub` to scope by (rule 3). `SUPABASE_SERVICE_ROLE_KEY` is never `NEXT_PUBLIC_`-prefixed and never read outside [`lib/supabase/service.ts`](../../lib/supabase/service.ts) — see [Auth and Provisioning](../modules/auth-and-provisioning.md).

**Scoped routing.** Tenant context lives in the URL path segment; `/t/<school>/<section>` is a **selection, not an authorization** (rule 2). `scopeForCode` builds a scope only from `profile.tenants`, and queries then add `tenant_id = scope.tenantId` on top of RLS. [`resolveRouteScope`](../../app/%28dashboard%29/tenant-scope.ts) is `cache()`-wrapped and four-way (`ok`, `no-tenant-access`, `unknown`, `not-a-member` with fallback); [`t/[tenantCode]/layout.tsx`](../../app/%28dashboard%29/t/%5BtenantCode%5D/layout.tsx) renders every non-`ok` arm. `requireScope()` returns `{scope, profile}` or `null` — deliberately not `notFound()`, because layout and page render in parallel and a thrown 404 could race the layout's friendlier arm — and past that a trainer is redirected to `/trainer`, inside the page path so every office screen inherits the refusal even though the layout does not re-run on client-side navigation. Legacy unscoped paths (`/batch-cards`, `/documents` …) are built by [`legacyRoute()`](../../app/%28dashboard%29/legacy-redirect.tsx) and land on the caller's default school with search params intact. The registry write path, `/schools/new`, is unscoped because a school with no members cannot satisfy a membership-scoped `tenants` policy; it gates on platform admin only, which is a separate axis from `profile_role` (ADR-006 P2/P3, rule 30).

## Role: authority vs. presentation

Authority is `profiles.role` — the column RLS reads — through `resolveTrustedRole` in [`modules/auth/data/role.ts`](../../modules/auth/data/role.ts). Clerk's `publicMetadata` was a fallback that once showed one admin as ADMIN and VIEWER on the same screen, so authority no longer consults it; a user with no profile row resolves `null` and callers narrow to read-only `viewer`. **Every redirect and write decision goes through it**, including the two role-gated screens (`/users/new` refuses non-admins; billing and report redirect trainers), so a `?role=` override can only ever choose a presentation variant.

`resolveDisplayRole(queryRole, trustedRole)` is pure and synchronous, and **nothing in `app/` calls it** — its only consumer is `tests/unit/display-role.test.ts`, so treat it as an available helper, not part of a live request path. `resolveRouteRole` has one live caller, the billing page, and its result goes through `toOfficeRole`; the trainer redirect on that page is decided earlier precisely so a real trainer cannot request `?role=admin` and skip it.

Admin and coordinator are paired by every policy, so the difference records who someone is, not what they may do. Trimming is server-side, never CSS (rule 5), Server Actions re-derive the role so a rendered form is never the authority, and viewer writes are server-denied (rule 4). End to end on [Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md).

## The import model, in one table

Nothing imports upward or sideways into a private surface.

| Layer | May import | Never |
| --- | --- | --- |
| `app/` | any module's `data/`, `domain/`, `ui/`; `shared/`; `lib/supabase` | business logic of its own (rule 11) |
| `modules/<d>/data/` | its own `domain/`, `shared/types.ts`, `lib/supabase/*` | another module's `data/` (rule 8) |
| `modules/<d>/domain/` | `shared/types.ts` | `database.types.ts` (rule 10), I/O (rule 14) |
| `modules/<d>/ui/` | `domain/`, `shared/ui/*`, `shared/types.ts` | `database.types.ts` (rule 10) |
| `shared/` | `lib/supabase` only | `modules/`, `app/` (rule 9) |
| `lib/supabase/` | — | anything above it |

The direction is enforced at lint time by `import/no-restricted-paths` zones in [`eslint.config.mjs`](../../eslint.config.mjs), including one generated zone per module making each `data/**` private (rule 7). **A lint failure here is an architecture violation, not a style nit** — the usual fix is to fetch in `app/` instead of reaching sideways. No index barrels (rule 13). The fetch → map → derive contract, the snapshot union's guard ordering and the enum bridge are on [Module Boundaries and the Data Layer Pattern](module-boundaries-and-data-pattern.md).

## Module catalog

One module per PRD FR plus `shell` — 14 modules, the same set as the ESLint `domains` array, which is the authoritative list. One line each; per-module pages start at [Modules](../modules/index.md).

| Module | FR | One line |
| --- | --- | --- |
| `auth` | FR-01 | Clerk access, the `requireAuthenticatedUser` gate, trusted-role resolution, invitation metadata, service-role provisioning — [page](../modules/auth-and-provisioning.md) |
| `tenancy` | FR-02 | profile/membership reads, tenant access and scope, user administration, the ADR-006 registry — [page](../modules/tenancy.md) |
| `batches` | FR-03/04/05 | the domain module: lifecycle, urgency, alerts, metrics, cross-school overview, dashboard widgets, T2MIS terminal fields — [page](../modules/batches-and-lifecycle.md) |
| `documents` | FR-06 | requirement catalog, per-batch records, evidence upload and signed URLs; ADR-004's untracked rule — [page](../modules/documents-and-evidence.md) |
| `attendance` | FR-07 | README only — plans `data/attendance.ts` and `domain/eligibility.ts` (ADR-007); trainer pages are still self-contained placeholders |
| `lamr` | FR-08 | README only — plans LAMR fetch/map and evidence UI |
| `billing` | FR-09 | document-generating engine (ADR-001): rates, tracks, statement engine, readiness gate, ADR-003 queue, statement preview; `.docx` population still planned — [page](../modules/billing.md) |
| `import-export` | FR-10 | RFC 4180 parser and ULI reconciliation plus the T2MIS layout the export builds from — the CSV write path is typechecked but unexecuted, and the modal is not wired — [page](../modules/import-export.md) |
| `analytics` | FR-11 | `ui/AnalyticsView.tsx` only — Tremor composition fed by the page's own batches fetch — [page](../modules/analytics-activity-settings-and-shell.md) |
| `activity` | FR-12 | `data/activity.ts` snapshot feeding the dashboard panel and log feed — same page as `analytics` |
| `notifications` | FR-13 | README only — alerts are computed on read (no cron, no email) and `AlertsPanel` still lives in `modules/batches/ui/dashboard/` |
| `settings` | FR-14 | `ui/SettingsModal.tsx` only — design-sync overlay; toggles are session-local — same page as `analytics` |
| `reports` | FR-15 | EGACE/employment domain helpers and the XLSX export, `{domain,ui}` only — [page](../modules/reports-and-t2mis-export.md) |
| `shell` | (none) | app chrome — a module, not `shared/`, because it carries tenant and data context |

`modules/reports` having no `data/` layer is deliberate, not drift: the report page borrows `modules/batches/data/*` (batches **and** roster) rather than duplicating a fetch. **`reports` is also where a new export unit goes** — `ui/exportXlsx.ts` is the first real-tooling export.

**Three modules carry a `README.md` and nothing else**: `attendance`, `lamr` and `notifications`. Glob `modules/<name>/*` before trusting any "planned" claim about a fourth. Their feature pages sit elsewhere until they are built — attendance eligibility on [Attendance and Dropout Eligibility](../workflows/attendance-and-dropout-eligibility.md).

## Docs priority and the ADR chain

[`RULES.md`](../../RULES.md) is the checklist of non-negotiable *what*, each rule tagged with its enforcement level (`hook`, `deny`, `lint`, `types`, `rls`, `review`); [`CLAUDE.md`](../../CLAUDE.md) explains the *why*. **Where they disagree, `RULES.md` wins** and the drift gets fixed — rule 34 still claims no test runner exists while `tests/unit/` is substantial.

Below the rules the order is fixed and each layer outranks the one beneath. **The ADRs are read first and override the rest** (rule 31), and must be read before touching schema or billing math (rule 30):

```
docs/adr/  >  docs/MASTER_PRD_SRS.md  >  docs/TRD.md  >  docs/IMPLEMENTATION_PLAN.md
```

Read the ADR files directly — each carries its own status line:

- [ADR-001](../../docs/adr/ADR-001-billing-and-domain-model.md) — supersedes *any* conflicting "billing = preparation signal only" wording; billing is a document-generating engine.
- [ADR-002](../../docs/adr/ADR-002-design-prototype-portrays-adr-001-target.md) — the ported prototype is not the target; ADR-001 is.
- [ADR-003](../../docs/adr/ADR-003-billing-packet-queue.md) — amends ADR-001 §4 with the packet queue while upholding NoLedger.
- [ADR-004](../../docs/adr/ADR-004-untracked-document-semantics.md) — fixes `untracked` as a third document state, never a `DocStatus` variant.
- [ADR-005](../../docs/adr/ADR-005-demo-account-tenant-scoping.md) — demo-account scoping; an `ok` snapshot stays authoritative even when empty.
- [ADR-006](../../docs/adr/ADR-006-platform-admin-and-school-registry.md) — supersedes FR-02's "Super Admin is not implemented".
- [ADR-007](../../docs/adr/ADR-007-attendance-based-dropout-rule.md) — **Accepted**; replaced the fixed ≥5-absence rule with the 20%-or-3-consecutive drop rule.
- [ADR-008](../../docs/adr/ADR-008-recorded-batch-billing-deadline.md) — still `Proposed`; do not code against it as settled.

Never quote the superseded PRD wording for eligibility or billing.

## Verification

| Command | What it does | In CI |
| --- | --- | --- |
| `pnpm lint` | flat ESLint config, including the import zones | yes |
| `pnpm exec tsc --noEmit` | strict typecheck | yes |
| `pnpm test` | Vitest over `tests/unit/` (Node 22+) | yes |
| `pnpm test:e2e` | Playwright over `e2e/`, dev server on `:3000` | **no** |

[`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) runs lint, typecheck and unit tests on every pull request and every push to `main` with no secrets — so an import-zone breach or an enum the mapper forgot cannot merge. `pnpm test:e2e` is the step CI still omits: it drives a real dev server and needs Clerk's testing token, so it stays a local gate.

`tests/unit/` pins mappers, domain rules and the route-scope/tenant-access folds, most with fixed as-of dates; `e2e/auth.spec.ts` proves an anonymous `/dashboard` lands on `/sign-in` — the standing proof that the layout, not the proxy, is the gate. Real-Supabase RLS tests are still outstanding (rule 35) and sit behind rule 36. The loop and its traps are on [Verification and Test Strategy](../operations/verification-and-test-strategy.md); schema state and the migration ledger on [Live Supabase and Migrations](../operations/live-supabase-and-migrations.md); [Quickstart](../quickstart.md) carries the commands and the invariant index.

## Related pages

- [Routing, Layout Gates and the Request Path](nextjs-routing-and-request-path.md) — the route tree in full, the scope arms, why `requireScope` returns `null`
- [Tenant Isolation and RLS](tenant-isolation-and-rls.md) — the runtime boundary once signed in
- [Supabase Data Model and RLS Policies](data-model-and-rls.md) — tables, enums, `app_private.*`, migration ledger
- [Module Boundaries and the Data Layer Pattern](module-boundaries-and-data-pattern.md) — fetch → map → derive, snapshots, enum bridge