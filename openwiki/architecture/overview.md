---
type: architecture
title: Architecture Overview — Stack, Auth Chain, Request Path and Module Catalog
description: The map of TVI-CAMS — what it is and is not, the stack, the Clerk → proxy.ts → requireAuthenticatedUser() → anon-key client → RLS auth chain and its two sanctioned exceptions, the lint-enforced app → modules → shared → lib/supabase import model, a one-line-per-module catalog, and the ADR-first docs precedence chain.
tags: [architecture, overview, nextjs, supabase, clerk, rls, module-boundaries, adr]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-26T02:42:10.288Z
---

# Architecture Overview

TVI-CAMS is an internal multi-tenant compliance working layer for TVI schools running TESDA scholarship batches (TWSP/CFSP): batch lifecycle, documents, LAMR evidence, attendance, and TESDA billing documents generated from populated `.docx` templates. **TESDA SIS/T2MIS/BSRS remain authoritative and this tool never holds official standing** — no UI copy may imply official approval or submission ([`RULES.md`](../../RULES.md) rule 27, locked by [`ADR-001`](../../docs/adr/ADR-001-billing-and-domain-model.md)).

This page is the map: stack, auth chain, import model, module catalog, docs precedence. Every depth topic is a link, not a re-explanation.

## What the system is, and is not

- **One Next.js app talking directly to one hosted Supabase project.** No separate backend — a Node/TypeScript Express backend is documented as future-only in [`CLAUDE.md`](../../CLAUDE.md), so do not build it or treat it as present.
- **No staging environment.** One hosted project, which is why rule 36 is a `[deny]`: nothing runs against live data — read-only `select`s included — without explicit permission (procedure on [Live Supabase and Migrations](../operations/live-supabase-and-migrations.md)).
- **Not a TESDA portal.** Nothing here submits or approves; the copy boundary is rule 27.
- **Not a place for business logic in `app/`.** Routes fetch through a module's `data/` and compose module `ui/` (rule 11); new code goes inside its owning module, not a new top-level folder (rule 12) — [Module Boundaries and the Data Layer Pattern](module-boundaries-and-data-pattern.md).
- **Ported design directories are not app code.** `assets/`, `preview/`, `screenshots/`, `ui_kits/`, `uploads/` are verbatim from the design bundle, lint-ignored and edit-blocked by a hook (rule 28); `diagrams/` and `.design-sync/` are review-level artifacts (rule 29).
- **UI constraints are [`RULES.md` §4](../../RULES.md), rules 21–26**: no emoji, IBM Plex, semantic tokens only, status by text + icon, six mandatory states on every data screen, Server Components by default.

## Stack

| Concern | Choice | Why it matters here |
| --- | --- | --- |
| Framework | Next.js 16 App Router (`next ^16.4.6`), React `19.2.4`, TypeScript strict | Server Components by default (rule 26); the layout gate works because a layout is an RSC that renders per request |
| Build | `next dev --webpack`; `next build` | dev pins webpack while [`next.config.ts`](../../next.config.ts) sets a Turbopack `root` and `experimental.agentUpgrade: "security"` |
| Identity | Clerk `@clerk/nextjs ^7.4.1` | `ClerkProvider` in the root layout; Clerk is identity only, never role authority |
| Data | hosted Supabase (Postgres + Storage) | RLS on that database is the security boundary (rule 1) |
| Tests | Vitest 4 over `tests/unit/` and Playwright over `e2e/` | two harnesses; [`playwright.config.ts`](../../playwright.config.ts) boots its own dev server |
| Runtime | pnpm `9.15.4`, Node ≥ 22 | Vitest 4's rolldown throws `ERR_INVALID_ARG_VALUE` on Node 21 before any test loads |

Supabase is configured by `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, checked by `isSupabaseConfigured()` before any client is built. Feature work is one module per PRD FR inside `modules/`, not one folder per file type (DDD-influenced, TES-68).

## The auth chain

**Identity is established by a layout; the database decides everything after that.**

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant P as proxy.ts
    participant L as dashboard layout
    participant C as supabase server client
    participant DB as Postgres and RLS
    B->>P: GET /t/akb/billing
    P->>P: stamp x-pathname, no gate and no redirect
    P->>L: forward
    L->>L: requireAuthenticatedUser redirects to /sign-in if no userId
    L->>C: Promise.all of profile snapshot and platform-admin check
    C->>C: accessToken callback throws NO_CLERK_TOKEN_MESSAGE if no token
    C->>DB: query with the Clerk session token on an anon-key client
    DB-->>C: RLS decides every row
    L-->>B: shell and children
```

*The request path from Clerk middleware to Postgres, ending in RLS — the layout, not the proxy, is the gate.*

1. **`proxy.ts` is context injection, not a gate.** It is `clerkMiddleware` whose only work is copying the pathname into an `x-pathname` header for Server Components; no session check, no redirect. Its matcher excludes static assets and re-adds `__clerk` and `api`/`trpc` so the Clerk webhook is not short-circuited.
2. **`app/(dashboard)/layout.tsx` is the only authentication gate.** Its first statement is `requireAuthenticatedUser()` — the four-line helper in [`modules/auth/data/auth.ts`](../../modules/auth/data/auth.ts) that redirects to `/sign-in` when the Clerk `userId` is missing. [`modules/auth/data/auth.ts`](../../modules/auth/data/auth.ts) exposes exactly `getCurrentUser`, `getAuthPayload`, `getAuthUserId`, `requireAuthenticatedUser`. **A route outside `(dashboard)` is unguarded until it calls the gate itself**: [`app/api-docs/page.tsx`](../../app/api-docs/page.tsx) does; `GET /api/health` returns a bare `{status: "ok"}` with no check. [`e2e/auth.spec.ts`](../../e2e/auth.spec.ts) is the standing proof that an anonymous `/dashboard` lands on `/sign-in` because of the layout.
3. **One identity read feeds the shell.** The layout runs `Promise.all([getProfileSnapshot, resolveIsPlatformAdmin])` and derives the admin-only nav row, name, tenant list and default school from that one snapshot, passing `isPlatformAdmin` as a *separate* boolean. A failed read yields `null` role and no tenants, so the shell renders a smaller menu — hiding, not denying, which is why the route and Server Action re-check. The KPI row is not in the layout: a root layout does not re-render on client-side navigation.

**Failure modes.** [`lib/supabase/server.ts`](../../lib/supabase/server.ts) builds an **anon-key** client (Clerk's native third-party auth, not a JWT template — the schema needs no claim beyond `sub`) whose `accessToken` callback returns the session token. A missing token **throws `NO_CLERK_TOKEN_MESSAGE` rather than degrading to an `anon` client**: anon answers zero rows with no error, indistinguishable from "this user has no batches". The throw is lazy — it fires inside the callback when the query runs — so each caller's `catch` maps it to `sync-failed`. Separately, `isSupabaseConfigured()` yields `unconfigured` when env vars are absent, and neither state may substitute mock data; `sync-failed` must keep its banner (rule 19). The browser mirror in [`lib/supabase/client.ts`](../../lib/supabase/client.ts) has no callers — reads go through module `data/`.

**Two sanctioned exceptions sit outside the gate.** `GET /api/openapi.json` checks `getAuthUserId()` itself and answers `401`; `POST /api/webhooks/clerk` is unauthenticated because it verifies Clerk's body signature with `verifyWebhook`. That webhook is the **only `service_role` path** — route → [`modules/auth/data/provisioning.ts`](../../modules/auth/data/provisioning.ts), which creates profiles as `viewer` and flips `is_active = false` on delete — because the service role bypasses RLS entirely and no other path lacks a `sub` to scope by (rule 3). `SUPABASE_SERVICE_ROLE_KEY` is never `NEXT_PUBLIC_`-prefixed and never read outside [`lib/supabase/service.ts`](../../lib/supabase/service.ts); see [Auth and Provisioning](../modules/auth-and-provisioning.md).

**Scoped routing.** Tenant context lives in the URL path segment; `/t/<school>/<section>` is a **selection, not an authorization** (rule 2). [`resolveRouteScope`](../../app/%28dashboard%29/tenant-scope.ts) is four-way — `ok`, `no-tenant-access`, `unknown`, `not-a-member` — and the segment layout renders every non-`ok` arm. Legacy unscoped paths are built by [`legacyRoute()`](../../app/%28dashboard%29/legacy-redirect.tsx) and land on the caller's default school. Route arms, the `requireScope()` `null` contract and the trainer refusal are on [Routing, Layout Gates and the Request Path](nextjs-routing-and-request-path.md).

**Role: authority vs. presentation.** Authority is `profiles.role` — the column RLS reads — via `resolveTrustedRole`; every redirect and write decision goes through it, so a `?role=` override can only choose a presentation variant. Platform admin is a **second, independent authority axis** (ADR-006) resolved through a `security definer` RPC (`current_user_is_platform_admin()`, because `public.platform_admins` is granted to nobody) whose reach is the school registry only: holding `admin` at a school grants nothing on `/schools/new`, and being the operator makes you an admin nowhere. End to end on [Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md); the policy side on [Tenant Isolation and RLS](tenant-isolation-and-rls.md) and [Supabase Data Model and RLS Policies](data-model-and-rls.md).

## The import model

| Layer | May import | Never |
| --- | --- | --- |
| `app/` | any module's `data/`, `domain/`, `ui/`; `shared/`; `lib/supabase` | business logic of its own (rule 11) |
| `modules/<d>/data/` | its own `domain/`, `shared/types.ts`, `lib/supabase/*` | another module's `data/` (rule 8) |
| `modules/<d>/domain/` | `shared/types.ts` | `database.types.ts` (rule 10), I/O (rule 14) |
| `modules/<d>/ui/` | `domain/`, `shared/ui/*`, `shared/types.ts` | `database.types.ts` (rule 10) |
| `shared/` | `lib/supabase` only | `modules/`, `app/` (rule 9) |
| `lib/supabase/` | — | anything above it |

The direction is enforced by `import/no-restricted-paths` zones in [`eslint.config.mjs`](../../eslint.config.mjs), including one zone per module generated from its hard-coded `domains` array making each `data/**` private. **A lint failure here is an architecture violation, not a style nit** — the usual fix is to fetch in `app/` instead of reaching sideways. No index barrels (rule 13). The fetch → map → derive contract, snapshot union and enum bridge are on [Module Boundaries and the Data Layer Pattern](module-boundaries-and-data-pattern.md).

## Module catalog

One module per PRD FR plus `shell` — 14 modules, the same set as the ESLint `domains` array, which is the authoritative list. One line each; per-module pages start at [Modules](../modules/index.md).

| Module | FR | One line |
| --- | --- | --- |
| `auth` | FR-01 | Clerk access, the `requireAuthenticatedUser` gate, trusted-role resolution, invitation metadata, service-role provisioning — [page](../modules/auth-and-provisioning.md) |
| `tenancy` | FR-02 | profile/membership reads and tenant-access folding, member administration, and the ADR-006 school registry — [page](../modules/tenancy.md) |
| `batches` | FR-03/04/05 | the domain module: lifecycle, urgency, alerts, metrics, cross-school overview, dashboard widgets — [page](../modules/batches-and-lifecycle.md) |
| `documents` | FR-06 | requirement catalog, per-batch records, evidence upload and signed URLs — [page](../modules/documents-and-evidence.md) |
| `attendance` | FR-07 | **README only** — plans `data/attendance.ts` and ADR-007's `domain/eligibility.ts`; the trainer pages are self-contained placeholders with no module imports |
| `lamr` | FR-08 | **README only** — plans LAMR fetch/map and evidence UI |
| `billing` | FR-09 | statement engine, rates, tracks, readiness gate and the ADR-003 packet queue; `.docx` population still planned — [page](../modules/billing.md) |
| `import-export` | FR-10 | RFC 4180 parser, ULI reconciliation and the T2MIS sheet layout; the modal is a placeholder not wired to the write path, and ADR-010 reshapes the pipeline — [page](../modules/import-export.md) |
| `analytics` | FR-11 | `ui/AnalyticsView.tsx` only (Tremor) — no `data/`/`domain/`; the page fetches the batches snapshot itself — [page](../modules/analytics-activity-settings-and-shell.md) |
| `activity` | FR-12 | `data/activity.ts` snapshot plus `ui/RecentActivityPanel.tsx`, feeding the dashboard panel and log feed — same page as `analytics` |
| `notifications` | FR-13 | **README only** — alerts are derived on read from the batches a page already loaded; no cron, no email |
| `settings` | FR-14 | `ui/SettingsModal.tsx` only — a design-sync overlay whose toggles are session-local (no `tenant_settings` table yet) |
| `reports` | FR-15 | EGACE/employment domain helpers and the XLSX export, `{domain,ui}` only — [page](../modules/reports-and-t2mis-export.md) |
| `shell` | (none) | app chrome (`Sidebar`, `Topbar`, `MetricsRow`) — a module, not `shared/`, because it carries tenant and data context |

`modules/reports` has no `data/` layer deliberately: the report page borrows `modules/batches/data/*` for both batches and roster rather than duplicating a fetch.

**Three modules carry a `README.md` and nothing else**: `attendance`, `lamr`, `notifications`. Glob `modules/<name>/*` before trusting any "planned" claim about a fourth. Nothing in `notifications` runs — alerts live in `modules/batches/domain/attention.ts` — and attendance eligibility is documented on [Attendance and Dropout Eligibility](../workflows/attendance-and-dropout-eligibility.md).

**`import-export` under ADR-010.** The domain parser, validator and T2MIS layout are unit-tested, and `importLearnersCsv` is typechecked but has never run against a live database; `ui/ImportCsvModal.tsx` states that importing is unavailable yet and holds no file input. Reconciliation is application-side because `learners` has no unique index on `uli`. [ADR-010](../../docs/adr/ADR-010-roster-csv-import-into-ntp-batches.md) is **Accepted and not yet built**: the roster import attaches to a batch the coordinator chose (the file has no RQM column), warns but does not block on slot overflow, skips existing ULIs, and must save in one transaction — none of which the current code does.

## Docs precedence and the ADR chain

[`RULES.md`](../../RULES.md) is the checklist of non-negotiable *what*, each rule tagged with its enforcement level; [`CLAUDE.md`](../../CLAUDE.md) explains the *why*. **Where they disagree, `RULES.md` wins** and the drift gets fixed — rule 34 still claims no test runner exists while `tests/unit/` is substantial.

Below the rules the order is fixed and each layer outranks the one beneath. **The ADRs are read first and override the rest** (rule 31), and must be read before touching schema or billing math (rule 30):

```
docs/adr/  >  docs/MASTER_PRD_SRS.md  >  docs/TRD.md  >  docs/IMPLEMENTATION_PLAN.md
```

Nine ADRs live in [`docs/adr/`](../../docs/adr/), all Accepted — ADR-001 through ADR-008 plus ADR-010. Trust each file's own status line, and note that rule 30's enumeration is incomplete: ADR-009 (NTP batch creation) is cited by ADR-010 and is absent from the repository. The load-bearing ones for a newcomer: [ADR-001](../../docs/adr/ADR-001-billing-and-domain-model.md) makes billing a document-generating engine and supersedes any "preparation signal only" wording; [ADR-003](../../docs/adr/ADR-003-billing-packet-queue.md) adds the packet queue; [ADR-006](../../docs/adr/ADR-006-platform-admin-and-school-registry.md) exists-but-registry-only platform admin (widening it needs its own ADR); [ADR-007](../../docs/adr/ADR-007-attendance-based-dropout-rule.md) replaced the fixed ≥5-absence rule with 20%-or-3-consecutive; [ADR-008](../../docs/adr/ADR-008-recorded-batch-billing-deadline.md) adds nullable recorded `batches.billing_deadline`, whose migration is missing from the ledger so `db push` must not run; [ADR-010](../../docs/adr/ADR-010-roster-csv-import-into-ntp-batches.md) is accepted and unbuilt. `CONTEXT.md` holds the shared vocabulary; `docs/security/` holds the audit record.

## Verification

| Command | What it does | In CI |
| --- | --- | --- |
| `pnpm lint` | flat ESLint config, including the import zones | yes |
| `pnpm exec tsc --noEmit` | strict typecheck | yes |
| `pnpm test` | Vitest over `tests/unit/` (Node 22+) | yes |
| `pnpm test:e2e` | Playwright over `e2e/`, dev server on `:3000` | **no** |

[`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) runs lint, typecheck and unit tests on every pull request and push to `main` with no secrets, so an import-zone breach or an unhandled enum cannot merge. `pnpm test:e2e` stays a local gate because it drives a real dev server and needs Clerk's testing token. Real-Supabase RLS tests are still outstanding (rule 35) and sit behind rule 36's permission gate. The loop and its traps are on [Verification and Test Strategy](../operations/verification-and-test-strategy.md); schema state and the migration ledger on [Live Supabase and Migrations](../operations/live-supabase-and-migrations.md); commands and the invariant index on [Quickstart](../quickstart.md).

## Related pages

- [Routing, Layout Gates and the Request Path](nextjs-routing-and-request-path.md) — the route tree, the scope arms, the trainer refusal
- [Tenant Isolation and RLS](tenant-isolation-and-rls.md) — the runtime boundary once signed in
- [Supabase Data Model and RLS Policies](data-model-and-rls.md) — tables, enums, `app_private.*`, migration ledger
- [Module Boundaries and the Data Layer Pattern](module-boundaries-and-data-pattern.md) — fetch → map → derive, snapshots, enum bridge
- [Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md) — role authority end to end
