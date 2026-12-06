---
type: integration-boundary
title: External Integrations — Clerk, Supabase and Browser-Side Libraries
description: The trust model of every external boundary TVI-CAMS crosses — Clerk as identity plus its signature-verified webhook, the anon-key request path versus the service-role bypass, Supabase Storage, and the browser-side libraries that never leave the device.
tags: [integrations, trust-boundary, clerk, supabase, service-role, webhook, rls, client-libraries]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
---

# External Integrations

Three external systems exist, and each crosses the boundary in one direction only. Getting the
direction and the credential wrong is the whole class of bug this page exists to prevent. The
architecture and the request path themselves are on [Architecture Overview](../architecture/overview.md);
this page stops at each boundary and describes who initiates, with what credential, and what the
trust model is.

## The integration map

| Integration | Who initiates | Credential | Trust model | Direction |
| --- | --- | --- | --- | --- |
| Clerk SDK, server (`auth()`, `currentUser()`, `clerkClient()`) | App server | `CLERK_SECRET_KEY` | Server-only. `clerkClient()` is Backend-API authority | App → Clerk |
| Clerk SDK, browser (`useAuth()`, `<ClerkProvider>`) | The signed-in person's browser | Publishable key | Public by definition; mints a session token, grants nothing itself | Browser → Clerk |
| Clerk webhook, `POST /api/webhooks/clerk` | Clerk | HMAC body signature, verified against `CLERK_WEBHOOK_SIGNING_SECRET` | **Unauthenticated route**; the signature is the authentication | Clerk → App → Supabase |
| Supabase REST/PostgREST, anon key | Server Component or module `data/` under a session | `NEXT_PUBLIC_SUPABASE_ANON_KEY` + Clerk session JWT | RLS decides every row; the key grants nothing | App ↔ Supabase |
| Supabase REST/PostgREST, service role | `modules/auth/data/provisioning.ts` only | `SUPABASE_SERVICE_ROLE_KEY` | Bypasses RLS; the client's own `where` clauses are the only narrowing | App → Supabase |
| Supabase Storage, `compliance-evidence` bucket | `modules/documents/data/evidence.ts` | Anon key + session JWT | Private bucket; RLS on `storage.objects`, reads only through a 300 s signed URL | App ↔ Supabase |
| TESDA SIS / T2MIS / BSRS | Nobody, programmatically | — | Downstream authorities; this app formats files for them and never submits | App → file → human |
| `pdfjs-dist`, `d3-*`, `swagger-ui-react` | The visitor's browser | none | Vendored code, no network identity; not an external service at runtime | Bundle → browser |

Nothing is fetched over `fetch()` from application code — no webhook client, no TESDA endpoint, no
metadata service. Every remote call is made by an SDK inside the list above.

## Clerk is identity, never authorization

Clerk answers exactly one question: **who is this**. It does not decide what they may see.
`app_private.current_clerk_user_id()` reads only `auth.jwt() ->> 'sub'`, then looks role and tenant
up from `profiles` / `profile_tenant_memberships` inside Postgres — so no claim in the token can
widen access. That is why there is no JWT template anywhere (Clerk deprecated them 1 Apr 2025) and
why the token is attached through an `accessToken` callback, which is re-invoked on expiry, rather
than a hand-set `Authorization` header ([`server.ts`](../../lib/supabase/server.ts#L27-L40)).

Two credential scopes must not blur:

- The **publishable key** is browser-safe and arrives through `<ClerkProvider>` in the root layout.
- `CLERK_SECRET_KEY` is read only by server code. All server-side Clerk calls are collected in
  `modules/auth/data/` by convention ([`invitations.ts`](../../modules/auth/data/invitations.ts#L1-L19)),
  which is also what keeps `clerkClient()` out of Client Components.

`.env.example` still ships the unprefixed `CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` pair and two
`E2E_CLERK_USER_*` values for Playwright, and covers **none** of the Supabase variables
([`.env.example`](../../.env.example#L1-L9)) — a fresh clone is half-configured with no visible
cause. Environment management is on
[Infrastructure and Backups](../operations/infrastructure-and-backups.md).

### The webhook is unauthenticated on purpose

`POST /api/webhooks/clerk` carries no session because there is no user to carry one: on
`user.created` the person may never have opened the app, and on `user.deleted` the account is gone.
Clerk instead signs the request body, and `verifyWebhook(req)` checks it against
`CLERK_WEBHOOK_SIGNING_SECRET` before any row is touched ([`route.ts`](../../app/api/webhooks/clerk/route.ts#L18-L36)).
`proxy.ts` does not gate `/api/*`, so no middleware exclusion is needed ([`proxy.ts`](../../proxy.ts#L1-L8)).

Failure modes, in the order they can happen:

| Condition | Response | Consequence |
| --- | --- | --- |
| Missing/forged body signature | `400` before any write | Nothing is written; Clerk does not retry a rejected delivery |
| Signature valid, event out of the handled set | `200 {received:true}` | Ignored silently |
| Signature valid, write throws | `500` | **Clerk retries** — so every handler must be tolerant of re-delivery |
| Duplicate `profiles` insert (concurrent delivery, `23505`) | `200` | Accepted, not an error ([`provisioning.ts`](../../modules/auth/data/provisioning.ts#L21-L22)) |

Retry tolerance is deliberate, and it is why the `user.updated` path repairs a tenant membership
that failed on `user.created` instead of stepping over it. A route that answered `200` after a
failed insert would make the gap permanent, because Clerk would never come back. The event set and
the provisioning rules are on
[User Provisioning and Membership](../workflows/user-provisioning-and-membership.md).

`public_metadata` is the one thing the webhook trusts from outside the database, and only because
Clerk's Backend API is its sole writer: a person signing up cannot forge the role/school grant an
inviting admin parked there. The parser is strict and all-or-nothing, and its fallback is the safe
one — `viewer` with no tenant ([`invitationMetadata.ts`](../../modules/auth/domain/invitationMetadata.ts#L60-L78)).

## Supabase: anon key versus service role

### The normal path

`createSupabaseServerClient()` builds an **anon-key** client carrying the caller's Clerk session
token. Anon is a low-privilege role by design; every authorization decision is a policy
([`server.ts`](../../lib/supabase/server.ts#L20-L68)). A missing token **throws** rather than
degrading to `anon`, because an unauthenticated client makes RLS answer zero rows with no error —
indistinguishable from "this user has no batches". The exported `NO_CLERK_TOKEN_MESSAGE` sentinel
lets callers tell "not signed in" apart from "Supabase rejected the token", and both surface as
`sync-failed` under rule 19 ([`auth-check/route.ts`](../../app/api/debug/auth-check/route.ts#L40-L55)).
This is the rule 3 contract [review].

`useSupabaseClient()` in [`client.ts`](../../lib/supabase/client.ts#L20-L50) mirrors it for browser
islands and carries the same throw. It has no production consumers: the app is
Server-Component-first and reads go through module `data/`, so reaching for it is a design choice,
not a default.

`isSupabaseConfigured()` gates only on the URL and anon key; the service role is not part of that
check. A checkout with the public pair and no service-role key serves RLS-scoped reads normally and
fails only at the service client's own throw.

### The service role is the sharpest edge

`createSupabaseServiceClient()` bypasses RLS **entirely** — no policy evaluates, so the client's own
`where` clauses are the only thing narrowing rows ([`service.ts`](../../lib/supabase/service.ts#L4-L33)).
It is legitimate in exactly one place, and the condition is precise: **trusted server-to-server
writes where no Clerk session exists to scope them.** That is the Clerk webhook and nothing else.
`createSupabaseServiceClient` has one production importer,
[`modules/auth/data/provisioning.ts`](../../modules/auth/data/provisioning.ts#L18-L18), reachable
only through the webhook route.

The consequences follow directly:

- **It must never reach client code.** The key is unprefixed by `NEXT_PUBLIC_` and read outside
  `service.ts` nowhere. Shipping it to the browser turns every client into a superuser.
- **It must not creep into normal reads.** The moment a screen's read is "conveniently" service-role,
  that screen silently stops being gated. `modules/tenancy/data/users.ts` states in its header why it
  stays on the anon client ([`users.ts`](../../modules/tenancy/data/users.ts#L10-L12)), and that
  comment is the shape a legitimate exception should look like.
- **The two clients disagree about what an empty result means.** Under RLS an empty membership list
  says "none this admin can see"; under service role it says "none", full stop. So
  `ensureTenantMembership` may act on its count and set `is_default`, while its RLS-scoped
  counterpart must write `false` ([`provisioning.ts`](../../modules/auth/data/provisioning.ts#L120-L131)).
- **Platform admin is not a service-role escape.** ADR-006 gives the operator reach over the school
  registry only and keeps every statement inside `public.create_school` on `security invoker` so RLS
  still evaluates ([ADR-006](../../docs/adr/ADR-006-platform-admin-and-school-registry.md)). Adding
  `is_platform_admin()` to a compliance table is a boundary change needing its own ADR (rule 30).
- **ESLint encodes no such rule.** `import/no-restricted-paths` covers the database type import and
  the module-direction zones, but nothing stops a second `service.ts` importer
  ([`eslint.config.mjs`](../../eslint.config.mjs#L28-L44)). A new caller is a review obligation.

### Storage

Evidence files go to the private `compliance-evidence` bucket over the **anon client**, not the
service client: the bucket's policies scope every operation by tenant folder, so RLS covers storage
too. Reads are only ever time-limited signed URLs — there is no public-URL path and one must not be
added — and a 300 s default lifetime keeps a preview from doubling as a share link
([`evidence.ts`](../../modules/documents/data/evidence.ts#L14-L51)). Uploads use `upsert: false` so
resubmitted evidence never overwrites the copy an auditor may already cite.

## Systems this app formats for and never calls

TESDA **SIS**, **T2MIS** and **BSRS** are authoritative and are not integrated. The app produces a
46-column T2MIS terminal-report workbook in the visitor's browser
([`exportXlsx.ts`](../../modules/reports/ui/exportXlsx.ts#L1-L5)); a human opens it in Excel and
keys the data into T2MIS. No upload endpoint, no API credential, no acknowledgment round-trip.
Rule 27 [review] therefore governs copy as much as code: nothing may imply official submission or
approval. The sheet layout belongs to
[Reports and T2MIS Export](../modules/reports-and-t2mis-export.md), not here.

A document row may also carry an `external_url` instead of a `storage_path`, labelled "External
link". That is a plain browser navigation to whatever the uploader pasted — the app neither proxies
nor validates the host, so an external link is exactly as trustworthy as its source.

## Browser-side libraries and what they cost

Three dependency groups ship to the browser, and each enters by a deliberate route:

- **`pdfjs-dist`** is dynamically imported inside `readPdfText`, so it stays out of every page's
  first-load JS until someone drops an NTP PDF on the RQM editor. The worker URL is set separately,
  and the file never leaves the device — text extraction happens locally
  ([`ntpPdfText.ts`](../../modules/batches/ui/ntpPdfText.ts#L1-L24)).
- **`d3-*`**, one sub-package per concern rather than the `d3` umbrella, is statically imported by
  the two dashboard charts.
- **`swagger-ui-react`** is loaded through `next/dynamic` with `ssr: false`
  ([`SwaggerUIViewer.tsx`](../../app/api-docs/SwaggerUIViewer.tsx#L1-L10)) and is the heaviest
  client dependency by a wide margin.

`pdfjs-dist` and the chart components are *browser-only* by design; `FilePreviewModal` is in
`shared/ui/` and renders a simulated paper page with no library at all — it shows metadata and a
status stamp, not a rendered PDF
([`FilePreviewModal.tsx`](../../shared/ui/FilePreviewModal.tsx#L72-L108)).

The `.xlsx` writer is the counter-example to all of this: `modules/reports/domain/xlsx.ts` builds a
zip-store OOXML workbook by hand, with no dependency, so exports ship nothing extra to the client
([`xlsx.ts`](../../modules/reports/domain/xlsx.ts#L1-L8)). Prefer that shape — a pure `domain/`
writer — over pulling in a library for a format Excel can be handed directly.

## What must never cross the boundary

- The service-role key, into anything the browser can read.
- Raw Supabase/Postgres error text, table names or internal IDs, into UI copy (rule 6 [review]).
- Fabricated rows in place of an `unconfigured` or `sync-failed` result (rule 19 [review]).
- The Clerk session JWT, into a log or a URL. The debug route returns verdicts only.