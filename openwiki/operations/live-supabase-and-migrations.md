---
type: operations-runbook
title: Live Supabase, the Migration Ledger and Applying a Change
description: Operating the one hosted Supabase project with no staging — the rule 36 human-permission gate and how the refusal is wired, answering schema questions from checked-in files before asking, why the ledger and not a file header settles deployed state, the two repair-recorded entries that do not reproduce, and the canonical/additive/record/regenerate sequence for a landed change.
tags: ["operations", "supabase", "migrations", "rule-36", "migration-ledger", "schema-drift", "database-types", "seeds", "environment-config"]
sources:
  - id: openwiki-source-1fe463fcf07912e5cdbb5a91
    resource: repo://.claude/settings.json
  - id: openwiki-source-5f5b95b3d6a215fa02ceb945
    resource: repo://.env.example
  - id: openwiki-source-f5a489e5822d87c0b8fc66ef
    resource: repo://.mcp.json
  - id: openwiki-source-624c50c8276ea1f31b187ca3
    resource: repo://docs/adr/ADR-005-demo-account-tenant-scoping.md
  - id: openwiki-source-a201158b72d575d540d15779
    resource: repo://docs/adr/ADR-007-attendance-based-dropout-rule.md
  - id: openwiki-source-6274a82a4962ca0eff3e198d
    resource: repo://docs/adr/ADR-008-recorded-batch-billing-deadline.md
  - id: openwiki-source-13dd5d4bbac0d2d6ce41730f
    resource: repo://docs/agents/issue-tracker.md
  - id: openwiki-source-0d40866d6dce044e0547eef9
    resource: repo://docs/DATA_MODEL.md
  - id: openwiki-source-dc20addc30fb71fa529c13bd
    resource: repo://docs/IMPLEMENTATION_PLAN.md
  - id: openwiki-source-63337612428f912f93b7f94a
    resource: repo://docs/RECOVERY_AUDIT_2026-10-24.md
  - id: openwiki-source-c506b3f2997129bfa803e55f
    resource: repo://docs/SESSION_HANDOFF_2026-10-24.md
  - id: openwiki-source-05f002e6c562443eaf0b089a
    resource: repo://lib/supabase/client.ts
  - id: openwiki-source-bac9ca9767a57004b7fbd175
    resource: repo://lib/supabase/database.types.ts
  - id: openwiki-source-e6f02f5d20be6272be761347
    resource: repo://lib/supabase/server.ts
  - id: openwiki-source-4afc6c67d0142492979e14f5
    resource: repo://lib/supabase/service.ts
  - id: openwiki-source-2aff630ed0688d80b1b707c8
    resource: repo://modules/auth/data/provisioning.ts
  - id: openwiki-source-fa1460427741e716baf8631a
    resource: repo://modules/batches/data/batches.ts
  - id: openwiki-source-ad910b8b276ad30bfcde3f16
    resource: repo://modules/batches/data/learners.ts
  - id: openwiki-source-927476d5ce1369bdfbff408b
    resource: repo://modules/import-export/data/learnerImport.ts
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-d81538d8891efe37053aeccb
    resource: repo://supabase/config.toml
  - id: openwiki-source-fc8bca54fd802af39662de6c
    resource: repo://supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql
  - id: openwiki-source-9db8826ef803807be7854211
    resource: repo://supabase/migrations/20260910120000_add_adr001_billing_domain.sql
  - id: openwiki-source-79c2984b4ebc22667b81e541
    resource: repo://supabase/migrations/20261024071359_adr007_attendance_dropout_rule.sql
  - id: openwiki-source-bde01a456257d0b7caf19920
    resource: repo://supabase/migrations/20261024110000_add_dashboard_operational_fields.sql
  - id: openwiki-source-10f9f8c998debff047489862
    resource: repo://supabase/migrations/20261111120000_add_t2mis_terminal_report_fields.sql
  - id: openwiki-source-acb73c82b90d7c0325351e5f
    resource: repo://supabase/migrations/README.md
  - id: openwiki-source-4614a1f5d04b7b7127b1eefd
    resource: repo://supabase/seed.sql
  - id: openwiki-source-ab3c62d5452f5df905bfc01d
    resource: repo://supabase/seeds/dev_profile_memberships.sql
  - id: openwiki-source-a05cedbd998904c07b2c5395
    resource: repo://supabase/seeds/README.md
  - id: openwiki-source-ed8b9458b94ac5a0bce68fde
    resource: repo://supabase/seeds/verify_user_admin_setup.sql
  - id: openwiki-source-763cabdcd60de0e5da8f9a60
    resource: repo://tests/unit/supabase-server.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-07T03:53:19.438Z" }
verified:
  - by: openwiki/0.9.0
    at: 2026-12-11T03:35:17.637Z
---

# Live Supabase, the Migration Ledger and Applying a Change

This page is the *procedure* for touching the hosted project. The schema itself — which migration created what, and the RLS that decides access — is on [Data Model and RLS](../architecture/data-model-and-rls.md), and the access rules are on [Tenant Isolation and RLS](../architecture/tenant-isolation-and-rls.md); the local gate that must be green before any of this is worth doing is on [Verification and Test Strategy](verification-and-test-strategy.md). Read this page when you are about to run something, not to answer a schema question.

The database is shared and there is exactly one of it. Everything written there is a school's compliance record, and this app is an internal working layer — TESDA SIS/T2MIS/BSRS stay authoritative, so nothing here claims submission (rule 27).

## The gate: rule 36 is `[deny]`

`RULES.md` rule 36 is the whole reason this is a runbook and not a habit:

> **Never execute statements against the live Supabase project without explicit user permission, or an agreed plan that covers it.** Covers `execute_sql` (**including read-only `select`s** — the tool is denied, not the statement kind), `apply_migration`, branch create/merge/reset, and edge-function deploys, by any route: the MCP server, the CLI (`db push`, `db reset`, `migration up`), or `psql`. State exactly what will run and why, then wait. There is one hosted project and no staging, so an unreviewed statement lands on real tenant data. `[deny]`

Two things about the phrasing matter more than the list. The line is drawn at the **tool**, not the statement kind — a read-only introspection call sails through, a `select count(*)` through `execute_sql` does not. And the rule is permission-first: *stating* a plan is not a yes. Committing a reviewed migration changes nothing live; it stays a pending claim until a human answers.

### How the refusal is wired

The gate is `.claude/settings.json`'s `permissions.deny`, paired with the Supabase MCP server registration in [`.mcp.json`](../../.mcp.json) bound to the single hosted project `azywaivpyphhsblxjgtn`. The deny list names the eight MCP mutation tools **twice** — bare `mcp__supabase__*` and the instance-id-prefixed `mcp__bd43a5a2-…__*` — plus `db push`/`db reset`/`migration up` under both `supabase` and `npx supabase`, and `Bash(psql:*)`, which is the route no wrapper can sanity-check.

Because `permissions.deny` is session-wide, an agent cannot request an exception in-session; lifting a deny means editing the file first. Two unrelated destructive shell commands (`rm -rf`, `rm -fr`) and three work-discarding Git commands (`git reset --hard`, `git push --force`, `git push -f`) are denied in the same block, while `git checkout --`, `git restore`, `git clean` and `git stash` sit under `permissions.ask` — so the list protects uncommitted work generally and rule 36 is one section of it. Rule 37 leans on exactly that: reviewers keep `Bash` because these session-wide rules, not the reviewer, block the destructive commands.

[`docs/agents/issue-tracker.md`](../../docs/agents/issue-tracker.md) carries the obligation into task filing — a `research`-type Linear ticket that would need the live project has to say so in its body and wait for a go-ahead rather than auto-firing — and [ADR-008's "Applying" section](../../docs/adr/ADR-008-recorded-batch-billing-deadline.md) into the change itself: `apply_migration` only on a yes, then rename to the recorded version. [`20261024110000`](../../supabase/migrations/20261024110000_add_dashboard_operational_fields.sql) is the gate working as designed — written, reviewed under ADR-008, and committed with `NOT APPLIED — RULES.md rule 36 requires explicit permission` on line 5.

Stating a plan means naming the statements verbatim, the object and version they verify, and what you will do with the answer. Then wait.

## Answering before asking

Rule 36 names its own escape hatch, and the order matters: answer from the checked-in migrations and `lib/supabase/database.types.ts` **first**. Only then the read-only introspection tools (`list_tables`, `list_migrations`, `get_advisors`, `search_docs`) — and only for what those cannot answer. [`supabase/migrations/README.md`](../../supabase/migrations/README.md) shows the intended pre-push block: read the recorded versions, then the tables.

Both useful tools lie in ways that have already cost this repo time. Use them as indexes, never as evidence.

| Tool | Returns | Trap |
| --- | --- | --- |
| `list_tables` | tables with an `rls_enabled` flag, plus a row count that is a `reltuples` **planner estimate** | wrong here by whole orders of magnitude — a table reporting 0 held 16 rows. Never call a table empty on it; a real `count(*)` costs an `execute_sql` ask |
| `list_tables` | the table list | never authoritative for a **column**; read ADR-007's `excused`/`max_absence_percent` from the migration |
| `list_migrations` | recorded **version strings** | says nothing about objects. A hand-applied file has its objects and no row |
| `list_migrations` vs a directory listing | two orderings | neither is the deployed schema; comparing them turns a benign difference into an unanswerable question |

**Confirm by name, never by set.** To check that one migration landed, look for *its* objects — `pg_proc` for functions, `pg_policies` for policies. Several migrations add policies to the same tables, so a set comparison returns a superset and reads as a match no matter what is missing. Verifying an inventory is itself gated by rule 36 once it leaves the read-only tools.

### The type file is the second-best authority, and currently weaker than it reads

`lib/supabase/database.types.ts` is the checked-in answer to "what columns exist", so it has to be read with the same suspicion as the tools. Three defects make it disagree with the migrations:

- **The billing domain is absent.** `20260910120000` is recorded ✅ with its full object inventory verified live, but the table map names only 14 of its objects. `program_modules`, `scholarship_cost_schedule`, `learner_identities`, `attendance_records`, `batch_trainer_assignments`, `billing_records` and `tenant_settings` all exist in `Database['public']['Tables']`; `program_billing_rules` is not the table ADR-001 created.
- **Two recorded migrations' columns are missing.** No `excused`, no `max_absence_percent` (ADR-007, recorded ✅).
- **One unrecorded migration's column is present.** `batches.billing_deadline` is hand-carried ahead of `20261024110000`, exactly as ADR-008's consequences section says it is.

The file therefore answers confidently in both directions and is wrong in both. Its header names the migrations it was hand-written from — the school registry, the billing domain, the T2MIS fields — and stops short of any of that, which is the readable signal that the header is a provenance note and not a status.

## The ledger and the filename rule

[`supabase/migrations/README.md`](../../supabase/migrations/README.md) is the record, and it is mandatory: a file with no row is drift. It is a dated series of blocks (`State as of …`), one row per file, with Recorded / Objects present, plus the assertion table behind a verify. **The database wins over any row and the row wins over any file header** — so recording is the step that closes an apply, not optional bookkeeping.

One consequence reaches outside the migration directory: because the ledger is the source of deployed state, [`docs/DATA_MODEL.md`](../../docs/DATA_MODEL.md) carries its own per-version status column and must move in the same PR. It is also visibly behind — the header still says "these seven versions" and calls `20260906114735` merely `applied`, `20260904120000` "applied, not recorded" and `20260906120000` "genuinely missing" — while the ledger supersedes all three. Read the ledger, treat the data-model status column as a second place to update.

The precedence has a history, which is why the ledger reads the way it does. The 2026-10-24 block opens "Re-verified first-hand this time, not inherited", after a session handoff had listed the table as inherited and unverified. Two `Recorded ✅` verdicts it carries for `20260904120000`/`20260910120000` are **repair-records**: applied by hand without being recorded, then an operator verified the object inventories live and wrote the rows. The ledger's 2026-11-11 block adds the second direction of the same repair, for `20261111120000`.

Supabase keys its applied-migrations table on the **version string** — the numeric prefix of the filename — not on content. Everything awkward here follows from that:

- **Renaming a file makes it look unapplied.** The recorded version matches no filename, so `db push` re-runs it against a database that already has its objects. The standing fix is to **record first, then name the file for the version actually recorded**; both surviving renames (`20260906114735`, `20261024071359`) exist for exactly that reason.
- **`apply_migration` assigns its own version.** A file written with a guessed timestamp gets renamed by reality — check what it recorded and rename to match, or the next push replays the file — yes, rename the file; yes, only the file.
- **Hand-execution records nothing.** The objects exist and the table has no row; the database ends up *ahead* of its records and neither the directory nor the table can answer "what is deployed?". A `-- Active: <connection string>` header is the marker a SQL editor writes in that case — [`20260906114735`](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql) carries two, while `verify_user_admin_setup.sql` and the dev fixture in `seeds/` carry one each.

There is also an object policy in `public.tenants` that no file in the directory defines — `"Tenants selectable by Clerk user"` — and it omits the `is_active` check its reviewed counterpart enforces. It is the same lesson from the other side: an object is real because it exists, and unowned until someone traces it to a record.

## The two entries that do not reproduce

Repair-recording records only that the objects *match*. It does not record that the file reproduces them from scratch, and both repaired files show why. **A repaired row is not permission to re-run the file** — `list_migrations` plus the named objects is the only confirmation.

`20261111120000` says so in its own header: applied *piecemeal* through the SQL editor, then the policies, trigger, grant and indexes (re)created with an idempotent script and the version inserted into `supabase_migrations.schema_migrations` by hand. What is left in the file is not re-runnable — `create table public.learner_details`, its policies and trigger, and three bare `add constraint`s all fail on a second run. Worse, `learners_tenant_batch_uli_key` is a unique index with **no dedup**, so one duplicate `(tenant_id, batch_id, uli)` aborts the file and rolls back every statement. The file writes the duplicate-finding query next to the index for that reason; run it before applying, not after.

`20261024110000` is the one still open. The ledger's last block records it ❌ and only "partly checked": its `batches.billing_deadline` column is live, but the column comment and the partial index `batches_tenant_billing_deadline_idx` on `(tenant_id, billing_deadline)` in the same file were never checked — while its own header still says NOT APPLIED. A `db push` therefore tries to re-run it, and its header cannot settle the question. Verify the remaining objects by name and record it before any push. (That file *is* guarded — `add column if not exists`, `create index if not exists` — so a replay there costs a redundant run, not an abort; the refusal that matters is the record.)

Guarded statements are the second half of additive, and the files that skip the guard cannot be replayed.

## Additive, and why it survives an unanswered question

[`20260528160300_create_tenant_scoped_schema.sql`](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql) is canonical for schema and RLS. It is also **history**: recorded ✅ with objects ✅, so a body-only edit changes the repo and never the database. Everything since is a new file.

Migrations run in **filename order**, so a new file that only adds or alters objects an existing file created is correct whether that file ran before or runs for the first time in the same push. That is what makes the additive rule (rule 20) safe against an *unanswered* applied/unapplied question — and it is how ADR-007 was re-cut. It was first written as an in-place edit of `20260910120000`; when that file turned out to be recorded, the edit moved into `20261024071359_adr007_attendance_dropout_rule.sql`, because a recorded file re-runs for nobody and the repo would have claimed `max_absence_percent` while the live column stayed `max_absences`. `20261024071359` guards every statement (`add column if not exists`, `drop column if exists`), so re-running it is a no-op — belt and braces even against a replayed push.

`20260910120000` is the counter-example the repo keeps on purpose: it opens by declaring itself **single-shot**, explaining that Postgres has no `if not exists` for policies and guarding only some of the file would give a false impression — a second run fails at its first `create type`. Its own header still carries the 2026-09-10 `#230` note in which the registry was recorded under one version while its file was named another; the header is accurate about the day, and the schema it describes is not. The saving grace is transactional application: the CLI and `apply_migration` each wrap the file, so a failure rolls the whole thing back. Piping to `psql` without an explicit `BEGIN` leaves half-applied objects to drop by hand.

Data preconditions belong in the file as comments next to the statement they guard — that is the pattern `20261111120000` follows — because the whole file is one transaction and the comment is the only place a reader will meet the query before the failure.

## Seeds are not migrations

`supabase/seeds/` holds dev fixtures and verification scripts, and **nothing there runs automatically**. `supabase/config.toml` points `[db.seed]` at a placeholder [`../seed.sql`](../../supabase/seed.sql) rather than a glob, precisely because these files are not idempotent reference data — and that placeholder is two comment lines saying the initial schema migration does the seeding. Real reference data (tenants, programs, the document catalog, billing rules, the storage bucket) is inserted idempotently by the canonical migration, which is where it belongs.

The reason is identity, not tidiness ([ADR-005](../../docs/adr/ADR-005-demo-account-tenant-scoping.md)): the files hardcode Clerk user IDs, and a Clerk development instance and a production instance issue *different* IDs for the same person. A migration carrying them would insert dead identities into `public.profile_tenant_memberships`, the table RLS trusts most (rule 1). `dev_profile_memberships.sql` is marked DRAFT and asks for a human check for the same reason — and it carries a second warning that its delete is unconditional for all three managed accounts, so running it as written removes two real grants.

The cost of that split already landed: the dev fixture `20260831120000_seed_dev_operational_data.sql` sat in `migrations/` for a while, so `batches`, `learners` and `documents` hold fixture rows in the hosted project that no committed migration creates. Moving the file stopped a future push from re-doing it; it did not remove the rows (#230).

`verify_user_admin_setup.sql` shows the other seed shape: Part 1 restates the four policies of `20260904120000` made idempotent, Part 2 is a temporary role change with its revert, and both parts share one transaction so an uncommented `set local app.environment` aborts *everything*. It also documents the connection string reality — the session pooler on 5432 as `postgres.<ref>`, not the direct host, which publishes an AAAA record only.

## Environment and keys

Two environment variables enable every RLS-scoped path — `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` — and `isSupabaseConfigured()` gates on exactly that pair, returning an `unconfigured` snapshot instead of throwing. `.env.example` documents only the Clerk `pk_test_*`/`sk_test_*` pair and the Playwright user; it does not mention the Supabase pair at all, so a checkout that adds Supabase variables without the service-role key still serves RLS-scoped reads and fails only inside the service client.

`SUPABASE_SERVICE_ROLE_KEY` takes the other care: read only by `lib/supabase/service.ts`, never `NEXT_PUBLIC_`, and imported by exactly one caller (`modules/auth/data/provisioning.ts`, the Clerk webhook that must write a profile before the person has ever signed in), so every other path carries the Clerk session token on the anon key and leaves authorization to RLS. Both `client.ts` and `server.ts` throw from the `accessToken` callback when Clerk issues no token rather than degrading to `anon`, because zero rows and no error is the dangerous failure mode for a compliance tool; `tests/unit/supabase-server.test.ts` pins that decision by asserting an `accessToken` function and no static `Authorization` header.

`supabase/config.toml` is the local stack, and one setting there is not local-only: `[auth.third_party.clerk]` is enabled against the DEV Clerk instance and the comment says the hosted project is configured separately in the Supabase dashboard, which must be kept in step. A mismatch there is the failure where the token is issued but the live project does not trust it.

## Landing a change, in order

```mermaid
sequenceDiagram
    actor Dev as Author
    actor Human as Human (permission gate)
    participant Repo as Repo files
    participant MCP as Read-only tools
    participant DB as Hosted project
    participant Types as database.types.ts

    Dev->>Repo: write additive guarded file, ADR cited, header says PENDING
    Dev->>Repo: commit without applying (mergeable change)
    Dev->>MCP: list_migrations, then pg_proc / pg_policies checks
    MCP-->>Dev: recorded versions and named objects
    Dev->>Human: state statements, object, version, what the answer decides
    Human-->>Dev: explicit yes
    Dev->>DB: apply_migration (one transaction) — or let the CLI wrap db push
    DB-->>Dev: assigned version string
    Dev->>Repo: rename file to the assigned version
    Dev->>Repo: append ledger block (Recorded, Objects present, assertion table)
    Dev->>Repo: move the DATA_MODEL status row in the same PR
    Dev->>DB: verify the migration's objects by name
    Dev->>Types: regenerate, then fix affected mappers and domain types
    Types-->>Dev: compile errors where a bridge or column is now total
    Dev->>Repo: pnpm exec tsc --noEmit, then pnpm lint
```

1. **Write an additive, guarded file** named `<UTC timestamp>_<what_it_does>.sql`, citing its ADR. Never edit a recorded one (rule 20), canonical file included.
2. **Write the data preconditions as a comment** beside the statement they guard, with the query to check them.
3. **Commit without applying.** Say it is pending in the header. That is a complete, mergeable change.
4. **Read the record, then the objects by name.** `list_migrations` and the `pg_policies`/`pg_proc` checks. The question is which objects exist, not whether a dump looks familiar.
5. **Ask at the human-permission gate**, stating what will run and why. Wait for the yes, then — for `apply_migration` — read the version it assigned and **rename the file to that version**.
6. **Record it** as a new dated block in the ledger: file name, Recorded, Objects present, verification used. Creating that row is mandatory, and so is the matching [`docs/DATA_MODEL.md`](../../docs/DATA_MODEL.md) status row in the same PR.
7. **Regenerate `lib/supabase/database.types.ts`, then update the affected mappers and domain types** (rule 20), including any total enum bridge a new variant breaks (rule 18). Regeneration is the *first* code step and the only generator output — the mapper half is on [Module Boundaries and the Data Pattern](../architecture/module-boundaries-and-data-pattern.md).
8. **Verify locally**: `pnpm exec tsc --noEmit` then `pnpm lint` — see [Verification and Test Strategy](verification-and-test-strategy.md).

Three files in `lib/supabase/` import the `Database` type — `client.ts`, `server.ts`, `service.ts` — and every one of them does it in a `createClient<Database>(…)` call, so a regeneration replaces the table, enum and function shapes seen by all three at once. Regenerating is therefore safe only against a database already holding every object the file describes, and it is a whole-file replacement, not a patch.

### Why this step is outstanding, and what it costs

The regenerate step is written for a generated file, and `database.types.ts` is not one: it is hand-maintained, its header says so, and every `Relationships` is the `[]` stub. A regeneration replaces the lot, so it gains everything the file is missing (the billing tables, `excused`, `max_absence_percent`, real relationship metadata) — and loses anything hand-carried ahead of the database, which today is `batches.billing_deadline`. Start from a full inventory or the swap silently loses both directions. [`docs/RECOVERY_AUDIT_2026-10-24.md`](../../docs/RECOVERY_AUDIT_2026-10-24.md) records the interim practice that followed: a two-literal fix was hand-patched under rule 20 because the project was paused, and the real regeneration is a task of its own.

The `[]` stub is the structural cost. It is what makes supabase-js unable to infer embedded joins, so every join-shaped read is cast through `unknown` — six sites across `activity.ts`, `batches.ts`, `learners.ts` (twice), `tenancy.ts` and `users.ts`. The generator's real `Relationships` arrays would likely retire all six, and each cast has to be checked against its foreign key before it is trusted, because a double cast silences a genuine array-versus-object mismatch just as readily as a spurious one.

The casts also mean a hand-carried type in a typed row is nearly free, so a mismatch costs nothing at the call site. It stops being free where code names a table directly — `learnerImport.ts` calls `from('learner_details')` — because a rename in the database then compiles straight through. Regeneration is what puts those objects back in front of the compiler, which is why it is rule 20's first step and not a tidy-up. It sits as Phase 0.2 of `docs/IMPLEMENTATION_PLAN.md`, behind the billing schema itself.

### Enum members are as load-bearing as tables

A generated enum is where a hand-carried value costs compile errors. `LifecycleStage` in the type file lists eight members; `DB_TO_UI_STAGE` in `mapBatchRow` is a total `Record` over it precisely so that adding a DB variant fails compilation until its UI treatment is chosen (rule 18). Any hand-added member therefore has to be spelled exactly as the database spells it, and a mis-spelling shows up as a TS2561 in the mapper and in the two tests that construct the value — not as a data bug at runtime, which is the cheaper failure and the reason the total map exists.

## Reading drift defensively

While the type layer and the database disagree, mappers must tolerate objects that are not there. Two mirrored patterns, one per direction:

- **Absent column made safe on read.** `select('*')` yields `undefined`, never `null` for a column the database lacks — so a bare `!== null` check reads a missing column as "no deadline recorded". `mapBatchRow` writes `row.billing_deadline ?? null` and comments that it is waiting on `20261024110000`.
- **Absent table made safe on read.** `mapLearnerRow` defaults `learner_details` to `{}` and runs every field through `orEmpty` (`?? ''`, mirroring "null = not recorded"), so a roster with no details rows renders blank cells rather than erroring. `getTenantRosterSnapshot` still fails the whole snapshot when the *batch facts* query errors, because a blank qualification cell would otherwise be indistinguishable from "not recorded".

The import half is still unhedged: `writeDetails` upserts straight into `learner_details` with no absence check, so an import carrying details fails at request time wherever that table is not deployed. Which half is guarded and which is not is the readable signal of what has actually landed.

The price of the pattern is that a bug which *needs* one of these columns to exist produces blanks, not a crash. Keep it to the mapper and let everything else raise.

## Failure modes, ranked

1. **Re-running an applied migration** — from a renamed file, a hand-applied one, or a directory ahead of `list_migrations`. Unguarded files (`20261111120000`, `20260910120000`) apply partially, or survive only because the CLI wrapped them.
2. **A pending file left pending.** It reads as done and every read above it carries `?? null` indefinitely. `20261024110000` is this state and must be verified by name and recorded before any push.
3. **A body-only edit to a recorded migration** — a normalisation pass, say. It changes the repo, never the database; the repo has taken formatter churn inside the applied canonical file, and `20260910120000`'s header still describes a `#230` state that has since been repaired.
4. **Regenerating against a database missing objects.** Hand-carried types vanish silently and the divergence moves into compile-time silence. The mirror risk is regenerating *now*: the swap would also drop `billing_deadline`, which only the unrecorded migration supplies.
5. **A guessed timestamp, or a filename that disagrees with the record** — or, as on `20261024071359`, writing the mapping down backwards and renaming to the guessed value instead of the recorded one. All three end in a replay of a file whose objects already exist.
6. **Trusting a `reltuples` row count, a policy-set diff, an inherited ledger block, a `NOT APPLIED` header, or a checked-in seed that says DRAFT** — and now also the type file's convenience, which answers column questions with omissions in both directions. Each is a belief on a date, never a measurement.
7. **A `[auth.third_party.clerk]` domain left behind in `config.toml`.** The hosted dashboard setting is separate; if the two drift, the token is issued and the live project answers every request as `anon`.