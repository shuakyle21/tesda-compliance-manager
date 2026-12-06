---
type: operations-runbook
title: Infrastructure and Backups — One Hosted Project, No Staging, and What a Mistake Costs
description: The deployment and recovery reality behind every workflow — a single hosted Supabase project with no staging, the environment-variable split between browser-visible NEXT_PUBLIC_* and the server-only service-role key, the private compliance-evidence bucket and its 50 MiB limit, and which state a migration can reproduce from the repo versus which only exists in the live database.
tags: ["operations", "infrastructure", "supabase-storage", "environment-variables", "backups", "recovery", "no-staging"]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
---

# Infrastructure and Backups — One Hosted Project, No Staging, and What a Mistake Costs

This page is the *shape* of the environment, not the procedure for changing it. The gate in front of the database, the migration ledger and the step-by-step sequence for a landed change are on [Live Supabase, the Migration Ledger and Applying a Change](live-supabase-and-migrations.md); the schema and RLS the environment enforces are on [Data Model and RLS](../architecture/data-model-and-rls.md). Read this page first if you are deciding *whether* something is safe, and that page when you have decided it is.

## What the deployment actually is

TVI-CAMS is one Next.js App Router application that talks **directly** to one hosted Supabase project — Postgres and Storage, no separate backend, no ORM or pooling layer in between. Identity is Clerk's and the deployment target named in the README is Vercel. `next.config.ts` carries no deployment wiring beyond a Turbopack root and an `experimental.agentUpgrade` flag, so nothing in the build changes the topology.

The important structural fact is what is *missing*: **there is no staging environment.** There is a Supabase CLI project for local development (`supabase start`, local port 54321 for the API and 54322 for Postgres, `supabase/config.toml`), and then there is `azywaivpyphhsblxjgtn` — the one hosted project, holding real school compliance records. No environment sits between them.

```mermaid
flowchart LR
  L["Local dev<br/>supabase start · 54321/54322"] -->|"db push / apply_migration<br/>(rule 36: ask first)"| H["Hosted project<br/>azywaivpyphhsblxjgtn"]
  H --> P["Production app<br/>Vercel"]
  L --> D["Developer's app"]
  H --- S["Postgres + Storage<br/>private compliance-evidence bucket"]
  N["Staging"] -.->|absent| H
```

Two consequences follow, and they set the tone for the rest of this page.

**Every verified change is a production change.** A `tsc --noEmit` and a green test run prove the code compiles; they do not touch the database. The moment a migration is applied, the only rehearsal it ever had was local, against localhost data. That is why rule 36 of [`RULES.md`](../../RULES.md) is a `[deny]` and is drawn at the *tool* rather than the statement kind: even a read-only `select` costs an `execute_sql` ask.

**Local will diverge.** A local stack seeded by the canonical migration and, if you choose, the dev fixture, is not a copy of the live data — the fixture's `DEV-` batch codes exist nowhere in production and the production tenant rows exist nowhere locally. "It worked locally" is therefore a statement about the schema, never about the rows.

## Environment variables and the leak path

The app reads three Supabase variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`. The prefix is the whole story — `NEXT_PUBLIC_*` is inlined into the client bundle and served to any browser, which is fine for a URL and an anon key and catastrophic for the service-role key.

There are three client factories under `lib/supabase/` and the split between them is the contract:

| Factory | Key | RLS | Reachable from the browser |
| --- | --- | --- | --- |
| `createSupabaseServerClient()` (`server.ts`) | anon key + the caller's Clerk session token via the `accessToken` callback | enforced | no — server only |
| `useSupabaseClient()` (`client.ts`) | anon key + the same callback, re-fetched on expiry | enforced | yes, by design |
| `createSupabaseServiceClient()` (`service.ts`) | `SUPABASE_SERVICE_ROLE_KEY` | **bypassed** | no |

[`service.ts`](../../lib/supabase/service.ts#L1-L33) states the rule flatly: the service-role key "must never be prefixed `NEXT_PUBLIC_` and must never be read outside this file", and the factory throws at construction when either the URL or the key is missing rather than degrading. Since the client bypasses RLS, its own `.where` clauses are the only narrowing, so a query with no filter reads a whole cross-tenant table. The header confines it to "trusted server-to-server writes that have no Clerk session to scope them by" — the Clerk webhook provisioning a profile before the user has ever signed in.

That confinement is **review-enforced, not lint-enforced**: `eslint.config.mjs` has no zone for `lib/supabase/service.ts`, so a second importer compiles. The admin user-management layer states the exception in its own header, which is what a legitimate departure looks like ([`users.ts`](../../modules/tenancy/data/users.ts#L1-L13)):

> Every statement here goes through `createSupabaseServerClient()` … The service-role client is deliberately not used: it bypasses RLS and belongs only to the Clerk webhook, which has no session to scope by.

The other half of the split is the failure mode both session-bearing factories go out of their way to avoid. Returning a null token would build an `anon` client, and every policy is `to authenticated`, so Postgres answers with **zero rows and no error** — indistinguishable from "this user has no data". Both factories throw instead ([`server.ts`](../../lib/supabase/server.ts#L34-L66), [`client.ts`](../../lib/supabase/client.ts)). `isSupabaseConfigured()` in `server.ts` is a separate, narrower gate: it checks only the URL and anon key pair, so a checkout with those two set and no service-role key serves RLS-scoped reads fine and fails only where the service client is constructed.

**`.env.example` does not document any of this.** In scope here, it lists four names and none of them is a Supabase variable: `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `E2E_CLERK_USER_EMAIL`, `E2E_CLERK_USER_PASSWORD`, with a `pk_test_*`/`sk_test_*`-only instruction for the Playwright suite. The consequence is concrete: the Supabase pair and the service-role key exist only in per-developer `.env.local` and in the Vercel project settings, and a fresh clone copies no Supabase name from the example at all. Note too that the example's unprefixed `CLERK_PUBLISHABLE_KEY` is a name the browser cannot read; the client-side Clerk provider needs `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, which appears in neither the example nor any of these files. Local secrets are git-ignored. `requests/http-client.private.env.json` and the other `.env` files are out of scope here.

## Storage: the private `compliance-evidence` bucket

Evidence files — scanned paperwork attached to a batch's document checklist — live in a single Storage bucket, `compliance-evidence`.

- **Private.** `public = false` in the canonical migration, so there is no public URL for any object. Every read is a time-limited signed URL, minted by `getSignedEvidenceUrl` with a 300-second default. Adding a public-URL path would be a change of guarantee, not a shortcut.
- **50 MiB per object.** Enforced twice, at the bucket (`file_size_limit` = `52428800` in the canonical migration's `insert into storage.buckets`) and in `supabase/config.toml` `[storage] file_size_limit = "50MiB"` for local. `EVIDENCE_MAX_BYTES` in [`evidencePath.ts`](../../modules/documents/domain/evidencePath.ts) is the same literal and is compared inclusively, so a file of exactly the limit is accepted — a client believing a larger limit produces uploads Storage silently refuses.
- **Tenant-scoped by the key's first segment.** Its select, insert and update policies all authorize with `app_private.can_access_tenant((storage.foldername(name))[1]::uuid)`, and the object key is built as `{tenant_id}/{batch_id}/{document_key}/{filename}`. `storage.objects` has no tenant column, so this prefix *is* the tenant check — see [Data Model and RLS](../architecture/data-model-and-rls.md#storage-the-compliance-evidence-bucket).
- **The bucket is created by a migration, not the dashboard.** The canonical migration's `insert … on conflict (id) do update set public, file_size_limit` makes the bucket, its visibility and its limit reproducible from the repo on a reset. Do not add a bucket by hand in the dashboard: it would not exist for anyone else, and the next `db reset` would not produce it.

### What a failed or repeated upload leaves behind

`uploadEvidence` validates the file and the path *before* any bytes are sent, so an invalid type or an oversize file costs no round trip and returns a `rejected` reason. Past that point the outcomes split, and the residue differs:

- **`rejected`** — nothing was sent. No object, no row.
- **`sync-failed`** — Storage refused or threw. The message is deliberately opaque to the UI and the real one is logged. Practically nothing partial lands: an upload is one object.
- **`ok`** — the object exists at the returned path, and the caller records that path on the document row.

The upload passes **`upsert: false`**, so re-submitting the same requirement creates a *new* object under a new filename instead of overwriting the old one. That is deliberate — a compliance archive must not silently replace the file an auditor may already have cited — but it defines the failure residue exactly: a duplicate or superseded upload is an **orphan object**, reachable only through the row that still names it. Nothing lists the bucket independently, so reconciling orphans means querying `storage.objects` directly, not browsing a folder. A failed attempt *after* the object lands but *before* the row is written (the two are separate requests, no transaction) leaves an object no row points at.

Deletion was originally impossible for anyone — the canonical migration shipped select, insert and update policies and no delete. [`20260910120000`](../../supabase/migrations/20260910120000_add_adr001_billing_domain.sql#L602-L623) added a delete policy gated on the tighter `can_manage_tenant`, so an admin or coordinator can now remove evidence and a trainer cannot. `evidence.ts`'s own header still says no DELETE exists and no `deleteEvidence` ships — **trust the migration over the comment**; a delete path still has to go through `storage.objects` or the Storage API directly. Correcting an upload is a re-upload, not an edit.

## What a mistake costs: reproducible versus irreplaceable

There is exactly one hosted project and nothing to restore it from at the application level. Before a migration, sort the state it touches into two columns.

**Reproducible from the repo.** A local `supabase db reset` rebuilds all of this from checked-in files: the schema, every table, enum, index, trigger and `app_private` RLS function; every policy; the seeded reference data (tenants, the TWSP/CFSP program rows, the eight-key document requirement catalog, billing rules and cost rows, and the tenancy settings defaults); and the storage bucket with its private flag and 50 MiB limit. All of it is inserted idempotently by the canonical migration. If you break any of it, the recovery is a reset.

**Irreplaceable — lives only in the live database.** Everything below exists nowhere in the repo:

| State | Why nothing rebuilds it |
| --- | --- |
| Tenant rows — batches, learners, `learner_details`, documents, attendance, LAMR, activity log | Real school records, entered through the app |
| Billing packets and `billing_records` | Generation history, append-only by policy — regeneration allocates a new version, it does not rewrite the old one |
| `profiles` and `profile_tenant_memberships` | Clerk-backed; a placeholder identity is one nobody can log in as |
| Uploaded evidence objects and their `storage_path` values | The bucket has no repo-side counterpart |
| Any object a hand-run SQL script created | Hand execution records nothing; see the ledger |
| Recorded-but-renamed or hand-applied drift | Half of the migration history does not reproduce at all (next section) |

The cascade shape sharpens the first row into a specific hazard: nearly every `tenant_id` foreign key is `on delete cascade`, so deleting one row from `public.tenants` silently takes its batches, learners, documents, attendance and billing rows with it — and leaves its evidence objects behind, because the cascade never reaches `storage.objects`. `tenants` has no delete policy in the canonical set, but a hand-run `delete` bypasses that entirely.

The cheap recovery for the reproducible column is always the same: reproduce from the migrations. That is also the reason the repo is treated as the artifact of record rather than a copy of the database.

## Where "just reproduce it" stops working

Three of the ten migration files carry a divergence that makes reproduction a partial answer:

- **[`20260910120000`](../../supabase/migrations/20260910120000_add_adr001_billing_domain.sql) is single-shot.** Its header declares so on purpose: Postgres has no `if not exists` for policies, and guarding half the file would give a false impression. A second run fails at its first `create type`. The saving grace is transactional application — the CLI and `apply_migration` each wrap the file, so a failure rolls the whole thing back; piping it into `psql` without an explicit `BEGIN` leaves half-applied objects to drop by hand.
- **[`20261111120000`](../../supabase/migrations/20261111120000_add_t2mis_terminal_report_fields.sql) does not reproduce from scratch either.** It was applied piecemeal, then its policies, trigger, grant and indexes were recreated by hand with an idempotent script. What remains in the file is not re-runnable: `create table`, its policies, and bare `add constraint` statements. Its unique index `learners_tenant_batch_uli_key` has no dedup behind it, so one duplicate `(tenant_id, batch_id, uli)` aborts the file and rolls back every statement.
- **`20261024110000` is applied as a column and unapplied as a file.** Its header still says `NOT APPLIED` while `batches.billing_deadline` is live. It is the one file that is safe to replay — both statements are `if not exists`-guarded — but the ledger still records it ❌, so a `db push` will try.

The general lesson for blast radius: **read the file header and the ledger row before running anything**, and treat the pair as the difference between "recoverable by reset" and "recoverable only by hand". A migration reachable by `db push` after a file was renamed is a replay of an applied file.

## Failure modes, ranked by cost

1. **A hand-run `delete` reaching `tenants` or `batches`.** Cascades through the whole subtree, leaves orphan evidence objects, and nothing rolls it back. The cheapest safety is a `select count(*)` of the affected subtree first.
2. **A destructive statement piped into `psql` without `BEGIN`.** Leaves partial objects that no transaction will roll back; you drop them by hand.
3. **A migration applied before it was verified locally.** The local rehearsal was the only one available, so verification is not optional paperwork.
4. **`SUPABASE_SERVICE_ROLE_KEY` leaking into a `NEXT_PUBLIC_*` name.** Every browser gains RLS bypass for every school, with no error and no symptom until someone exploits it.
5. **A bucket recreated or edited by hand in the dashboard.** The next reset produces a different bucket, and the divergence is invisible until it causes a policy failure.
6. **Treating a successful local run as proof about production.** The rows differ; only the schema is shared.

## What does not exist

- **No scheduled backup or dump.** Neither `pg_dump`, `db dump` nor a backup job appears in the repo; the hosted project's own platform-level backups (taken by Supabase under the project's plan) are not configured from this repository and their retention is not recorded here. Recovery is a platform feature you discover in the dashboard, plus whatever the repo reproduces.
- **No staging, no branch environment, no second project.** The counterpart fact is that the recovery path *is* the repo: schema, policies and reference data rebuild from migrations with no question asked, and everything above does not.
- **No deletion or archival path for evidence in code**, even though the policy now permits one.

## Related

- [Live Supabase, the Migration Ledger and Applying a Change](live-supabase-and-migrations.md) — the gate, the ledger, and the sequence.
- [Verification and Test Strategy](verification-and-test-strategy.md) — the local gate that stands in for the missing staging.
- [Data Model and RLS](../architecture/data-model-and-rls.md) — the schema, the policies, and the storage bucket in full.
- [External APIs and Integrations](../integrations/external-apis.md) — Clerk, Supabase and the webhook boundary.