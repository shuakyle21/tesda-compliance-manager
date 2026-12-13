---
type: architecture
title: Architecture Overview — Stack, Auth Chain and Module Catalog
description: The map of TVI-CAMS — what the system is and is not, the locked-down stack, the Clerk → proxy.ts → requireAuthenticatedUser() → anon-key client → RLS auth chain with its two sanctioned exceptions, the ESLint-enforced app → modules → shared → lib/supabase import model, a one-line-per-module catalog including the three README-only stubs, the four-way scope verdict, and the ADR-first docs precedence chain.
tags: [architecture, overview, nextjs, supabase, clerk, rls, module-boundaries, adr]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T09:51:35.844Z
sources:
  - id: openwiki-source-10906e03e3f3530d2d51e5ab
    resource: repo://.claude/hooks/protect-static-dirs.sh
  - id: openwiki-source-5f5b95b3d6a215fa02ceb945
    resource: repo://.env.example
  - id: openwiki-source-164e2da859b5277df81c7d94
    resource: repo://.github/workflows/ci.yml
  - id: openwiki-source-4ddc2be5b2adc07e50368090
    resource: repo://app/(dashboard)/batch-cards/page.tsx
  - id: openwiki-source-e02f03b4e1a039dfc6c941b8
    resource: repo://app/(dashboard)/billing/page.tsx
  - id: openwiki-source-d5b285e555b6625fe0efdaa2
    resource: repo://app/(dashboard)/dashboard/page.tsx
  - id: openwiki-source-1f0a12ecb6e407c4e68e28d8
    resource: repo://app/(dashboard)/layout.tsx
  - id: openwiki-source-a8f82cfd8b3b550b92770944
    resource: repo://app/(dashboard)/legacy-redirect.tsx
  - id: openwiki-source-75140e138296a68cc258200e
    resource: repo://app/(dashboard)/schools/new/page.tsx
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-79e2020a0930b43798845956
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx
  - id: openwiki-source-7ded6d9e4b97a5fd4dd6e34e
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/layout.tsx
  - id: openwiki-source-7e8248d0bff7ccf70031bc79
    resource: repo://app/(dashboard)/table-view/page.tsx
  - id: openwiki-source-34483bdeb5950b355468581b
    resource: repo://app/(dashboard)/tenant-access.ts
  - id: openwiki-source-20d1ca31256bf756f33f5462
    resource: repo://app/(dashboard)/tenant-scope.ts
  - id: openwiki-source-c03196c12ed34c5537bd329f
    resource: repo://app/(dashboard)/users/new/page.tsx
  - id: openwiki-source-10b3652cdf3b3671bcca6980
    resource: repo://app/api-docs/page.tsx
  - id: openwiki-source-006d9f24c9449e896a1cf6cf
    resource: repo://app/api/debug/auth-check/route.ts
  - id: openwiki-source-cb8dbb28d49f672186ae4f68
    resource: repo://app/api/health/route.ts
  - id: openwiki-source-b7d17004edb699b9eb5177e1
    resource: repo://app/api/openapi.json/route.ts
  - id: openwiki-source-c0ad955c03733d7d70ef6ec6
    resource: repo://app/api/webhooks/clerk/route.ts
  - id: openwiki-source-a2371d6362e5db4bc834ad03
    resource: repo://CLAUDE.md
  - id: openwiki-source-39c3295efc089133e87a9c80
    resource: repo://CONTEXT.md
  - id: openwiki-source-6c5e30490a0c4602d7931405
    resource: repo://docs/adr/ADR-001-billing-and-domain-model.md
  - id: openwiki-source-aa73e0f7c001cde7c90e254e
    resource: repo://docs/adr/ADR-003-billing-packet-queue.md
  - id: openwiki-source-624c50c8276ea1f31b187ca3
    resource: repo://docs/adr/ADR-005-demo-account-tenant-scoping.md
  - id: openwiki-source-852d3a9765c4d719dcd1ae2c
    resource: repo://docs/adr/ADR-006-platform-admin-and-school-registry.md
  - id: openwiki-source-a201158b72d575d540d15779
    resource: repo://docs/adr/ADR-007-attendance-based-dropout-rule.md
  - id: openwiki-source-6274a82a4962ca0eff3e198d
    resource: repo://docs/adr/ADR-008-recorded-batch-billing-deadline.md
  - id: openwiki-source-21f12161cceca54c525ff4c7
    resource: repo://docs/adr/ADR-010-roster-csv-import-into-ntp-batches.md
  - id: openwiki-source-77b021311c7cb4c8d8432fb2
    resource: repo://e2e/auth.spec.ts
  - id: openwiki-source-2dca4e2a28dbda97e3884837
    resource: repo://e2e/global.setup.ts
  - id: openwiki-source-2fda883e9b76745f69f487f7
    resource: repo://eslint.config.mjs
  - id: openwiki-source-05f002e6c562443eaf0b089a
    resource: repo://lib/supabase/client.ts
  - id: openwiki-source-bac9ca9767a57004b7fbd175
    resource: repo://lib/supabase/database.types.ts
  - id: openwiki-source-e6f02f5d20be6272be761347
    resource: repo://lib/supabase/server.ts
  - id: openwiki-source-4afc6c67d0142492979e14f5
    resource: repo://lib/supabase/service.ts
  - id: openwiki-source-6bfb98fa8be1368970e571d9
    resource: repo://modules/activity/README.md
  - id: openwiki-source-203c5b1d1075c30ddbcc761a
    resource: repo://modules/attendance/README.md
  - id: openwiki-source-ef35f26971a6d0a70c82ba10
    resource: repo://modules/auth/data/auth.ts
  - id: openwiki-source-2aff630ed0688d80b1b707c8
    resource: repo://modules/auth/data/provisioning.ts
  - id: openwiki-source-3da0446fc6c5da744a43e0a3
    resource: repo://modules/auth/data/role.ts
  - id: openwiki-source-ad910b8b276ad30bfcde3f16
    resource: repo://modules/batches/data/learners.ts
  - id: openwiki-source-ab14a188e44d057adc83db62
    resource: repo://modules/batches/ui/dashboard/NeedsAttentionQueue.tsx
  - id: openwiki-source-2cad937ecfecf0d996572e65
    resource: repo://modules/batches/ui/KpiSummary.tsx
  - id: openwiki-source-1113b25ba491c89ac348207e
    resource: repo://modules/batches/ui/overview/SchoolsOverview.tsx
  - id: openwiki-source-1161a9414ac60ca86102fa6b
    resource: repo://modules/billing/README.md
  - id: openwiki-source-927476d5ce1369bdfbff408b
    resource: repo://modules/import-export/data/learnerImport.ts
  - id: openwiki-source-db11994fd3a6b99fac496ccf
    resource: repo://modules/import-export/domain/t2mis.ts
  - id: openwiki-source-58478215433a32dbc8ee2b3e
    resource: repo://modules/import-export/README.md
  - id: openwiki-source-96569cd493431d4555cdd1d9
    resource: repo://modules/import-export/ui/ImportCsvModal.tsx
  - id: openwiki-source-8a550cd131fccca9c56dc87b
    resource: repo://modules/lamr/README.md
  - id: openwiki-source-7af2656f640bd3970ebcbd6c
    resource: repo://modules/notifications/README.md
  - id: openwiki-source-b65321b43647f8e93e80e002
    resource: repo://modules/reports/README.md
  - id: openwiki-source-1b98d4470d88d5f67c6f9e45
    resource: repo://modules/reports/ui/exportXlsx.ts
  - id: openwiki-source-978845925045f9be68119339
    resource: repo://modules/reports/ui/ReportView.tsx
  - id: openwiki-source-7cb0b5f9c6ed9ed4128872a0
    resource: repo://modules/shell/ui/Sidebar.tsx
  - id: openwiki-source-3f1f3f4919f6d868d27df2e3
    resource: repo://modules/tenancy/data/platform.ts
  - id: openwiki-source-2e2d8e1af455c1b26b721663
    resource: repo://modules/tenancy/data/schools.ts
  - id: openwiki-source-5b30b77204ee0533570c731e
    resource: repo://modules/tenancy/data/users.ts
  - id: openwiki-source-4a6c5a1d0a57f700524b0a69
    resource: repo://modules/tenancy/domain/access.ts
  - id: openwiki-source-6a8e8eb585b473f51007f9ea
    resource: repo://modules/tenancy/domain/schoolDraft.ts
  - id: openwiki-source-b5e9a80328ba1dcd462db5c3
    resource: repo://modules/tenancy/domain/scope.ts
  - id: openwiki-source-d3e84a9ace1c1da681c2a858
    resource: repo://modules/tenancy/domain/userAccess.ts
  - id: openwiki-source-e0951a2b3560c90b2bd482f7
    resource: repo://modules/tenancy/README.md
  - id: openwiki-source-028e25cdf562361e238fc406
    resource: repo://modules/tenancy/ui/CreateSchoolForm.tsx
  - id: openwiki-source-8e7d5d9b6492b85170c2d1cd
    resource: repo://modules/tenancy/ui/CreateUserForm.tsx
  - id: openwiki-source-50a18d054b596a7ed0eeffb0
    resource: repo://next.config.ts
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-5e753d9d77984cb67aae1517
    resource: repo://playwright.config.ts
  - id: openwiki-source-e942cb2f2c6b2538f046eef6
    resource: repo://proxy.ts
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-bde01a456257d0b7caf19920
    resource: repo://supabase/migrations/20261024110000_add_dashboard_operational_fields.sql
  - id: openwiki-source-acb73c82b90d7c0325351e5f
    resource: repo://supabase/migrations/README.md
  - id: openwiki-source-a05cedbd998904c07b2c5395
    resource: repo://supabase/seeds/README.md
  - id: openwiki-source-e1c58fb209c8aac5e0abb15d
    resource: repo://tests/unit/display-role.test.ts
  - id: openwiki-source-763cabdcd60de0e5da8f9a60
    resource: repo://tests/unit/supabase-server.test.ts
  - id: openwiki-source-b58f839a189d87a7e1f37d39
    resource: repo://vitest.config.mts
generated: { by: "openwiki/0.9.0", at: "2026-12-13T09:51:35.844Z" }
---

# Architecture Overview

TVI-CAMS is an internal multi-tenant compliance working layer for TVI schools running TESDA scholarship batches (TWSP/CFSP): batch lifecycle, documents, LAMR evidence, attendance, and TESDA billing documents generated from populated `.docx` templates. **TESDA SIS/T2MIS/BSRS remain authoritative and this tool never holds official standing**; no UI copy may imply official approval or submission ([`RULES.md`](../../RULES.md) rule 27, locked by [`ADR-001`](../../docs/adr/ADR-001-billing-and-domain-model.md)).

This page is the map. Each section names the neighbour that owns its depth; none of that depth is repeated here.

## What the system is, and is not

- **One Next.js app talking directly to one hosted Supabase project.** No separate backend and **no staging environment** — which is why rule 36 is a `[deny]`: nothing runs against the live project, read-only `select`s included, without explicit permission (procedure on [Live Supabase and Migrations](../operations/live-supabase-and-migrations.md)).
- **Not a TESDA portal.** Nothing here submits or approves; the copy boundary is rule 27.
- **Not an Express app.** A Node/TypeScript backend is documented as future-only in [`CLAUDE.md`](../../CLAUDE.md); do not build it or treat it as present.
- **Not a place for business logic in `app/`.** Routes fetch through a module's `data/` and compose module `ui/` (rule 11); other code goes inside its owning module (rule 12) — [Module Boundaries and the Data Layer Pattern](module-boundaries-and-data-pattern.md).
- **No separate design-system page.** UI constraints are [`RULES.md` §4](../../RULES.md), rules 21–26: no emoji, IBM Plex, semantic tokens only, status by text + icon, six mandatory states on every data screen, Server Components by default. Look in `RULES.md`, not in a wiki page.

## Stack

| Concern | Choice | Why it matters here |
| --- | --- | --- |
| Framework | Next.js 16 App Router (`next ^16.4.6`) | Server Components by default (rule 26) — and the layout gate only works because a layout is an RSC that renders per request |
| Dev / build | `next dev --webpack`; `next build` | Dev pins webpack while [`next.config.ts`](../../next.config.ts) sets a Turbopack `root` and `experimental.agentUpgrade: "security"`, so a Next upgrade is a security-relevant change |
| UI / language | React `19.2.4`, TypeScript `strict` | checked by `pnpm exec tsc --noEmit`, which has no npm script |
| Identity | Clerk `@clerk/nextjs ^7.4.1` | `ClerkProvider` sits in the root [`app/layout.tsx`](../../app/layout.tsx); Clerk is identity only, never role authority |
| Data | hosted Supabase (Postgres + Storage) | RLS on that database is the security boundary (rule 1) |
| Tests | Vitest 4 (`tests/unit/`) and Playwright (`e2e/`) | two harnesses — [`vitest.config.mts`](../../vitest.config.mts), [`playwright.config.ts`](../../playwright.config.ts), the latter booting its own dev server |
| Runtime | pnpm `9.15.4`, Node ≥ 22 | hard-required: Vitest 4's rolldown throws `ERR_INVALID_ARG_VALUE` on Node 21 before any test loads |

**Environment.** Supabase is configured by `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`; [`lib/supabase/server.ts`](../../lib/supabase/server.ts) checks them through `isSupabaseConfigured()` and every data function turns their absence into an `unconfigured` snapshot before it ever builds a client. [`.env.example`](../../.env.example) is narrower — it ships only the Clerk E2E pair (`CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, which must be `pk_test_*`/`sk_test_*`) and the `E2E_CLERK_USER_*` credentials Playwright signs in with — so a fresh clone takes its local values from [Quickstart](../quickstart.md), not from the example file.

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
    P->>P: stamp x-pathname, no gate and no redirect
    P->>L: forward
    L->>L: requireAuthenticatedUser redirects to /sign-in if no userId
    L->>C: Promise.all of getProfileSnapshot and resolveIsPlatformAdmin
    C->>C: accessToken callback throws NO_CLERK_TOKEN_MESSAGE if no token
    C->>DB: query with the Clerk session token (anon key plus sub claim)
    DB-->>C: RLS decides every row
    L-->>B: shell and children
```

Routing depth — the tree, the scope arms, the trainer refusal, the legacy-redirect factory — is on [Routing, Layout Gates and the Request Path](nextjs-routing-and-request-path.md). Three facts a reader must not invert:

1. **`proxy.ts` is context injection, not a gate.** It is `clerkMiddleware` whose only work is copying the pathname into an `x-pathname` header; its matcher excludes static assets and *re-adds* `__clerk` and `api`/`trpc` so the Clerk webhook is not short-circuited. No session check, no redirect.
2. **`app/(dashboard)/layout.tsx` is the only authentication gate.** Its first statement is `requireAuthenticatedUser()` — the four-line function in [`modules/auth/data/auth.ts`](../../modules/auth/data/auth.ts) that redirects to `/sign-in` when the Clerk `userId` is missing. Clerk deprecated `createRouteMatcher` in favour of exactly this. **A route outside `(dashboard)` is unguarded until it calls the gate itself**: [`app/api-docs/page.tsx`](../../app/api-docs/page.tsx) does; `GET /api/health` returns a bare `{status: "ok"}` with no check at all. [`e2e/auth.spec.ts`](../../e2e/auth.spec.ts) is the standing proof — an anonymous `/dashboard` lands on `/sign-in` because of the layout, not the proxy.
3. **One identity read feeds the shell.** The layout runs `Promise.all([getProfileSnapshot, resolveIsPlatformAdmin])` and derives the admin-only nav row, name, tenant list and default school from that one snapshot, passing `isPlatformAdmin` as a *separate* boolean. A failed read yields `null` role and no tenants, so the shell renders a smaller, honest menu — hiding, not denying, which is why the route and the Server Action re-check.

**Failure modes.** [`lib/supabase/server.ts`](../../lib/supabase/server.ts) builds an **anon-key** client (Clerk's native third-party auth, not a JWT template — the schema needs no claim beyond `sub`) whose `accessToken` callback returns the session token. A missing token **throws `NO_CLERK_TOKEN_MESSAGE` rather than degrading to an `anon` client**: anon answers zero rows with no error, indistinguishable from "this user has no batches", and for a compliance tool the silent outcome is the dangerous one. The throw is lazy — it fires inside the callback when the query runs — so each caller's `catch` maps it to `sync-failed`. Separately, `isSupabaseConfigured()` yields `unconfigured` when env vars are absent, and neither state may substitute mock data; `sync-failed` must keep its banner (rule 19). [`/api/debug/auth-check`](../../app/api/debug/auth-check/route.ts) tells the two token verdicts apart in dev (404 in production, rule 6). The browser mirror in [`lib/supabase/client.ts`](../../lib/supabase/client.ts) has no callers — reads go through module `data/`.

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
**Both layout helpers are navigation-only.** A failed platform-admin check hides "Add school" instead of linking into a denial; the snapshot behind it (a `security definer` RPC — `current_user_is_platform_admin()`, cached per request — because `public.platform_admins` is granted to nobody) is what [`schools/new/page.tsx`](../../app/(dashboard)/schools/new/page.tsx) uses to tell `denied` from `sync-failed`, which need different screens (rule 24). The boolean-only `isPlatformAdmin` helper is for the layout; the route must not use it.

**RLS makes every authorization decision** from that identity. Policy-map and helper-chain mechanics are on [Supabase Data Model and RLS Policies](data-model-and-rls.md); the runtime boundary is on [Tenant Isolation and RLS](tenant-isolation-and-rls.md).

**Two sanctioned exceptions** sit outside the gate. `GET /api/openapi.json` checks `getAuthUserId()` itself and answers `401` — it serves an OpenAPI document, so it has no layout to inherit. `POST /api/webhooks/clerk` is unauthenticated because it verifies Clerk's body signature with `verifyWebhook`; there is no session to scope by. That webhook is the **only `service_role` path** — route → [`modules/auth/data/provisioning.ts`](../../modules/auth/data/provisioning.ts), which creates profiles as `viewer` and flips `is_active = false` on delete. **The service role is confined there because it bypasses RLS entirely**; no other path lacks a `sub` to scope by (rule 3). `SUPABASE_SERVICE_ROLE_KEY` is never `NEXT_PUBLIC_`-prefixed and never read outside [`lib/supabase/service.ts`](../../lib/supabase/service.ts) — see [Auth and Provisioning](../modules/auth-and-provisioning.md).

<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [../../app/(dashboard] file "../../app/(dashboard" does not exist. Fix the href or restore the target, then delete this comment. -->
**Scoped routing.** Tenant context lives in the URL path segment; `/t/<school>/<section>` is a **selection, not an authorization** (rule 2). [`resolveRouteScope`](../../app/(dashboard)/tenant-scope.ts) is `cache()`-wrapped and four-way — `ok`, `no-tenant-access`, `unknown`, and `not-a-member` with a fallback scope — and [`t/[tenantCode]/layout.tsx`](../../app/(dashboard)/t/%5BtenantCode%5D/layout.tsx) renders every non-`ok` arm. `requireScope()` returns `{scope, profile}` or `null`, and past that a trainer is redirected to `/trainer` inside the page path, so every office screen inherits the refusal even though the layout does not re-run on client-side navigation. Legacy unscoped paths (`/batch-cards`, `/documents` …) are built by [`legacyRoute()`](../../app/(dashboard)/legacy-redirect.tsx) and land on the caller's default school with search params intact. The registry write path, `/schools/new`, is unscoped because a school with no members cannot satisfy a membership-scoped `tenants` policy; it gates on platform admin only, which is a separate axis from `profiles.role` (ADR-006, rule 30). The arms, the `null` contract and the trainer refusal are on [Routing, Layout Gates and the Request Path](nextjs-routing-and-request-path.md).

## Role: authority vs. presentation

Authority is `profiles.role` — the column RLS reads — through `resolveTrustedRole` in [`modules/auth/data/role.ts`](../../modules/auth/data/role.ts). Clerk's `publicMetadata` was a fallback that once showed one admin as ADMIN and VIEWER on the same screen, so authority no longer consults it; a user with no profile row resolves `null` and callers narrow to read-only `viewer`. **Every redirect and write decision goes through it**, including the two role-gated screens (`/users/new` refuses non-admins; billing and report redirect trainers), so a `?role=` override can only ever choose a presentation variant. Platform admin is a **second, independent authority axis** (ADR-006): holding `admin` at a school grants nothing on `/schools/new`, and being the operator makes you an admin nowhere.

`resolveDisplayRole(queryRole, trustedRole)` is pure and synchronous, and **nothing in `app/` calls it** — its only consumer is [`tests/unit/display-role.test.ts`](../../tests/unit/display-role.test.ts), so treat it as an available helper, not part of a live request path. `resolveRouteRole` has one live caller, the billing page, and its result goes through `toOfficeRole`; the trainer redirect on that page is decided earlier, on `resolveTrustedRole`, precisely so a real trainer cannot request `?role=admin` and skip it.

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
| `tenancy` | FR-02 | profile/membership reads and tenant-access folding, member administration (`data/users.ts` with `domain/userAccess.ts` rules and `ui/CreateUserForm.tsx`), and the ADR-006 school registry (`data/schools.ts`, `domain/schoolDraft.ts`, `ui/CreateSchoolForm.tsx`) — [page](../modules/tenancy.md) |
| `batches` | FR-03/04/05 | the domain module: lifecycle, urgency, alerts, metrics, cross-school overview, dashboard widgets, T2MIS terminal fields — [page](../modules/batches-and-lifecycle.md) |
| `documents` | FR-06 | requirement catalog, per-batch records, evidence upload and signed URLs; ADR-004's untracked rule — [page](../modules/documents-and-evidence.md) |
| `attendance` | FR-07 | README only — plans `data/attendance.ts` and `domain/eligibility.ts` (ADR-007); the trainer pages are self-contained placeholders with no module imports |
| `lamr` | FR-08 | README only — plans LAMR fetch/map and evidence UI |
| `billing` | FR-09 | document-generating engine (ADR-001): rates, tracks, statement engine, readiness gate, ADR-003 queue, statement preview; `.docx` population still planned — [page](../modules/billing.md) |
| `import-export` | FR-10 | RFC 4180 parser and ULI reconciliation plus the T2MIS layout the export builds from — the CSV write path is typechecked but unexecuted, and the modal is not wired; ADR-010 changes the pipeline's shape (batch chosen up front, one transaction) — [page](../modules/import-export.md) |
| `analytics` | FR-11 | `ui/AnalyticsView.tsx` only — Tremor composition fed by the page's own batches fetch — [page](../modules/analytics-activity-settings-and-shell.md) |
| `activity` | FR-12 | `data/activity.ts` snapshot feeding the dashboard panel and log feed — same page as `analytics` |
| `notifications` | FR-13 | README only — alerts are derived on read from the batches a page already loaded |
| `settings` | FR-14 | `ui/SettingsModal.tsx` only — design-sync overlay; toggles are session-local — same page as `analytics` |
| `reports` | FR-15 | EGACE/employment domain helpers and the XLSX export, `{domain,ui}` only — [page](../modules/reports-and-t2mis-export.md) |
| `shell` | (none) | app chrome — a module, not `shared/`, because it carries tenant and data context |

`modules/reports` having no `data/` layer is deliberate, not drift: the report page borrows `modules/batches/data/*` (batches **and** roster) rather than duplicating a fetch, which is why `reports/ui/exportXlsx.ts` is where a new export unit belongs.

**Three modules carry a `README.md` and nothing else**: `attendance`, `lamr` and `notifications`. Glob `modules/<name>/*` before trusting any "planned" claim about a fourth. Their feature pages sit elsewhere until they are built — attendance eligibility on [Attendance and Dropout Eligibility](../workflows/attendance-and-dropout-eligibility.md). Nothing in `notifications` runs: alerts are derived on read from the batches a page already loaded, inside `modules/batches/domain/attention.ts` and rendered by `modules/batches/ui/dashboard/NeedsAttentionQueue.tsx`, with no cron and no email.

**Ported design directories are not app code.** `assets/`, `preview/`, `screenshots/`, `ui_kits/`, `uploads/` come verbatim from the design bundle — ignored by `globalIgnores` in the ESLint config and edit-blocked by the PreToolUse hook [`.claude/hooks/protect-static-dirs.sh`](../../.claude/hooks/protect-static-dirs.sh) (rule 28, `[hook]`, which explicitly carves out `public/assets/`, the app's real runtime static directory); `diagrams/` and `.design-sync/` are review-level artifacts (rule 29).

## Docs priority and the ADR chain

[`RULES.md`](../../RULES.md) is the checklist of non-negotiable *what*, each rule tagged with its enforcement level (`hook`, `deny`, `lint`, `types`, `rls`, `review`); [`CLAUDE.md`](../../CLAUDE.md) explains the *why*. **Where they disagree, `RULES.md` wins** and the drift gets fixed — rule 34 still claims no test runner exists while `tests/unit/` is substantial.

Below the rules the order is fixed and each layer outranks the one beneath. **The ADRs are read first and override the rest** (rule 31), and must be read before touching schema or billing math (rule 30):

```
docs/adr/  >  docs/MASTER_PRD_SRS.md  >  docs/TRD.md  >  docs/IMPLEMENTATION_PLAN.md
```

The binding set is **ADR-001, ADR-003, ADR-006, ADR-007 and ADR-008** — read them directly and trust each file's own status line:

- [ADR-001](../../docs/adr/ADR-001-billing-and-domain-model.md) — supersedes *any* conflicting "billing = preparation signal only" wording; billing is a document-generating engine.
- [ADR-002](../../docs/adr/ADR-002-design-prototype-portrays-adr-001-target.md) — the ported prototype is not the target; ADR-001 is.
- [ADR-003](../../docs/adr/ADR-003-billing-packet-queue.md) — amends ADR-001 §4 with the packet queue while upholding NoLedger.
- [ADR-004](../../docs/adr/ADR-004-untracked-document-semantics.md) — fixes `untracked` as a third document state, never a `DocStatus` variant.
- [ADR-005](../../docs/adr/ADR-005-demo-account-tenant-scoping.md) — demo-account scoping; an `ok` snapshot stays authoritative even when empty.
- [ADR-006](../../docs/adr/ADR-006-platform-admin-and-school-registry.md) — supersedes FR-02's "Super Admin is not implemented". Its boundary is load-bearing: the platform admin's reach is the school registry only, and granting it a compliance table — or letting it seat itself into a tenant — is a boundary change needing its own ADR.
- [ADR-007](../../docs/adr/ADR-007-attendance-based-dropout-rule.md) — **Accepted**; replaced the fixed ≥5-absence rule with the 20%-or-3-consecutive drop rule.
- [ADR-008](../../docs/adr/ADR-008-recorded-batch-billing-deadline.md) — **Accepted**. It adds a nullable, recorded `batches.billing_deadline` so urgency stops counting down from `end_date`; null means *not recorded*, never *no deadline*, and packet `due_date` stays derived. The column is live and already hand-carried in `database.types.ts`, but the migration that added it is missing from the ledger — the ADR's Applying section says do not `db push`.
- [ADR-010](../../docs/adr/ADR-010-roster-csv-import-into-ntp-batches.md) — **Accepted**; the roster import attaches to a batch the coordinator chose, all-or-nothing, existing ULIs skipped. The code has not caught up.

`CONTEXT.md` holds the vocabulary the ADRs and code agree on, and `docs/security/` holds the audit record. Rule 30's list is not complete: ADR-009 (NTP batch creation) is cited by ADR-010 and is not in the repository. Never quote the superseded PRD wording for eligibility or billing.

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
- [Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md) — role authority end to end
