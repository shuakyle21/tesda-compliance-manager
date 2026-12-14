---
type: operations-runbook
title: Live Supabase, the Migration Ledger and Applying a Change
description: Operating the one hosted Supabase project with no staging — the rule 36 human-permission gate and how the refusal is wired, answering schema questions from checked-in files before asking, the current ledger state (one unrecorded migration whose column is live, one file renamed after applying, one repair-record), why the ledger and not a file header settles deployed state, the repair procedure, and the canonical/additive/record/regenerate sequence for a landed change.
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
  - id: openwiki-source-5daac74a025cc0c7c162bd20
    resource: repo://supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql
  - id: openwiki-source-acb73c82b90d7c0325351e5f
    resource: repo://supabase/migrations/README.md
  - id: openwiki-source-31f7f51a25516927ce196213
    resource: repo://supabase/rollbacks/20261117120000_harden_profile_and_membership_policies.rollback.sql
  - id: openwiki-source-4614a1f5d04b7b7127b1eefd
    resource: repo://supabase/seed.sql
  - id: openwiki-source-ab3c62d5452f5df905bfc01d
    resource: repo://supabase/seeds/dev_profile_memberships.sql
  - id: openwiki-source-a05cedbd998904c07b2c5395
    resource: repo://supabase/seeds/README.md
  - id: openwiki-source-ed8b9458b94ac5a0bce68fde
    resource: repo://supabase/seeds/verify_user_admin_setup.sql
  - id: openwiki-source-6ed4e46d555aa396c0204adb
    resource: repo://supabase/tests/README.md
  - id: openwiki-source-763cabdcd60de0e5da8f9a60
    resource: repo://tests/unit/supabase-server.test.ts
generated: { by: "openwiki/0.9.0", at: "2026-12-13T09:51:35.844Z" }
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T09:51:35.844Z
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

[`docs/agents/issue-tracker.md`](../../docs/agents/issue-tracker.md) carries the obligation into task filing — a `research`-type Linear ticket that would need the live project has to say so in its body and wait for a go-ahead rather than auto-firing — and [ADR-008's "Applying" section](../../docs/adr/ADR-008-recorded-batch-billing-deadline.md) into the change itself: `apply_migration` only on a yes, then rename to the recorded version. [`20261024110000`](../../supabase/migrations/20261024110000_add_dashboard_operational_fields.sql) is the gate working as designed — written, reviewed under ADR-008, and committed with `NOT APPLIED — RULES.md rule 36 requires explicit permission` on line 5. [`20261117120000`](../../supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql) is the same state one approval further along: owner-approved on 2026-11-17, tested only on a throwaway local Postgres 16, applied by nobody.

Stating a plan means naming the statements verbatim, the object and version they verify, and what you will do with the answer. Then wait.

## Answering before asking

Rule 36 names its own escape hatch, and the order matters: answer from the checked-in migrations and `lib/supabase/database.types.ts` **first**. Only then the read-only introspection tools (`list_tables`, `list_migrations`, `get_advisors`, `search_docs`) — and only for what those cannot answer. [`supabase/migrations/README.md`](../../supabase/migrations/README.md) shows the intended pre-push block: read the recorded versions, then the tables.

Both useful tools lie in ways that have already cost this repo time. Use them as indexes, never as evidence.

| Tool | Returns | Trap |
| --- | --- | --- |
| `list_tables` | tables with an `rls_enabled` flag, plus a row count that is a `reltuples` **planner estimate** | wrong here by whole orders of magnitude — a table reporting 0 held 16 rows. Never call a table empty on it; a real `count(*)` costs an `execute_sql` ask |
| `list_tables` | the table list | never authoritative for a **column**; read ADR-007's `excused`/`max_absence_percent` from the migration |
| `list_migrations` | recorded **version strings** | says nothing about objects. A hand-applied file has its objects and no row — `20261024110000` is recorded nowhere while its column is live |
| `list_migrations` vs a directory listing | two orderings | neither is the deployed schema; comparing them turns a benign difference into an unanswerable question |

**Confirm by name, never by set.** To check that one migration landed, look for *its* objects — `pg_proc` for functions, `pg_policies` for policies. Several migrations add policies to the same tables, so a set comparison returns a superset and reads as a match no matter what is missing. Verifying an inventory is itself gated by rule 36 once it leaves the read-only tools.

### The type file is the second-best authority, and drifted by hand

`lib/supabase/database.types.ts` is the checked-in answer to "what columns exist", so it has to be read with the same suspicion as the tools. It is hand-maintained, and its header says so: one block was checked field-by-field against generator output on the live project, the T2MIS block was checked the same way after its migration landed, and two deliberate divergences are documented — so the file is no longer a pending queue, but it is still not generator output.

That makes it wrong in both directions in the places that matter:

- **The billing domain is still absent.** `20260910120000` is recorded ✅ with its full object inventory verified live, but the table map names only some of its objects. `program_modules`, `scholarship_cost_schedule`, `learner_identities`, `attendance_records`, `batch_trainer_assignments`, `billing_records` and `tenant_settings` all exist in `Database['public']['Tables']`; `program_billing_rules` is not the table ADR-001 created.
- **Two recorded migrations' columns are missing.** No `excused`, no `max_absence_percent` (ADR-007, recorded ✅).
- **One unrecorded migration's column is present.** `batches.billing_deadline` was hand-added ahead of `20261024110000` — exactly what ADR-008's consequences section says it did. A regeneration against today's database would **drop** it, because the live column comes from a migration the ledger does not know about; the same regeneration would also gain the billing tables and the ADR-007 columns, so neither a patch nor a swap is safe on its own.

The file's remaining defect is structural: every `Relationships` is the `[]` stub, which is why supabase-js cannot infer embedded joins. Its own header calls that out of scope and leaves the join casts to a deliberate later change.

## The ledger and the filename rule

[`supabase/migrations/README.md`](../../supabase/migrations/README.md) is the record, and it is mandatory: a file with no row is drift. It is a dated series of blocks (`State as of …`), one row per file, with Recorded / Objects present, plus the assertion table behind a verify. **The database wins over any row and the row wins over any file header** — so recording is the step that closes an apply, not optional bookkeeping.

Read the ledger with a **cut-off**. Its last block is **2026-11-17**, headed `❌ NOT APPLIED: needs owner approval`, and nothing newer has been written into it; any applied state after that date has to be looked for in file headers and the git log. The blocks also read loosely against each other — the 2026-11-11 block says `list_migrations` returns nine versions while its own table lists ten, the tenth being the ❌ `20261024110000` row.

One consequence reaches outside the migration directory: because the ledger is the source of deployed state, [`docs/DATA_MODEL.md`](../../docs/DATA_MODEL.md) carries its own per-version status column and must move in the same PR. It is also visibly behind — the header still says "these seven versions" and calls `20260906114735` merely `applied`, `20260904120000` "applied, not recorded" and `20260906120000` "genuinely missing" — while the ledger supersedes all three. Treat the data-model status column as a second place to update, not as a source.

### The current state, in three entries

The 2026-11-11 block is where the live hazards are named, and it is worth reading as the case list this page is written for:

- **`20261024110000` is unrecorded and only partly checked.** Its `batches.billing_deadline` column is live; the column comment and the partial index `batches_tenant_billing_deadline_idx` on `(tenant_id, billing_deadline) where billing_deadline is not null` in the same file were never checked, and its own header still says NOT APPLIED. A `db push` therefore tries to re-run it, and its header cannot settle the question. Every statement in it is guarded (`add column if not exists`, create index `if not exists`), so a replay costs a redundant run rather than an abort — the refusal that matters is the missing record.
- **`20261024071359` was renamed after applying.** `apply_migration` assigned `20261024071359` while the file had been written as `20261024063000`; the file was then named for the recorded version. Left alone it is #230 again — the recorded version matches no filename, so `db push` replays a file whose objects exist.
- **`20261111120000`'s ✅ is a repair-record.** Its objects were found live with no row; the policies, trigger, grant and indexes were then (re)created with an idempotent script, verified (2 policies, 3 indexes, 1 trigger, 2 unique constraints), and the version inserted into `supabase_migrations.schema_migrations` by hand. An earlier pair of rows, `20260904120000`/`20260910120000`, were recorded the same way after a full inventory check.

The precedence the ledger carries has a history, which is why it reads the way it does. The 2026-10-24 block opens "Re-verified first-hand this time, not inherited", after a session handoff had listed the table as inherited and unverified and the rule-36 denial kept anyone from re-checking it.

Supabase keys its applied-migrations table on the **version string** — the numeric prefix of the filename — not on content. Everything awkward here follows from that:

- **Renaming a file makes it look unapplied.** The recorded version matches no filename, so `db push` re-runs it against a database that already has its objects. The standing fix is to **record first, then name the file for the version actually recorded**; both surviving renames (`20260906114735`, `20261024071359`) exist for that reason.
- **`apply_migration` assigns its own version.** A file written with a guessed timestamp gets renamed by reality — check what it recorded and rename to match, or the next push replays the file — yes, rename the file; yes, only the file.
- **Hand-execution records nothing.** The objects exist and the table has no row; the database ends up *ahead* of its records and neither the directory nor the table can answer "what is deployed?". A `-- Active: <connection string>` header is the marker a SQL editor writes in that case — [`20260906114735`](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql) carries two, while `verify_user_admin_setup.sql` and the dev fixture in `seeds/` carry one each.

There is also an object policy in `public.tenants` that no file in the directory defines — `"Tenants selectable by Clerk user"` — and it omits the `is_active` check its reviewed counterpart enforces. It is the same lesson from the other side: an object is real because it exists, and unowned until someone traces it to a record.

### Repairing a recorded state

Repair-recording is the way out of drift that already happened, and [ADR-008's "Applying" section](../../docs/adr/ADR-008-recorded-batch-billing-deadline.md) spells out the procedure for `20261024110000`: **do not run `db push`**, check the remaining objects in the SQL editor first, then insert the version into `supabase_migrations.schema_migrations`, as was done for T2MIS.

Concretely, as one ask on the human gate:

1. **Name the objects to check** — the `attendance_records`-style column comment and the `batches_tenant_billing_deadline_idx` definition — and ask for the catalog read that returns them. Track `pg_indexes`/`pg_class`, not `list_tables`.
2. **Confirm each by name.** A partial index that is absent is the one outcome that makes the file a real apply rather than a record: the column is live, so the column statements are no-ops, but the index would be created.
3. **Insert the version, not the file**: `insert into supabase_migrations.schema_migrations (version) values ('20261024110000')` — one row, after the checks, in the same ask.
4. **Append a dated ledger block** with Recorded and Objects present filled from the answers, and move the `docs/DATA_MODEL.md` row in the same PR.
5. **Leave the header.** A migration header is a claim, not evidence — `20261024110000` says NOT APPLIED and will keep saying it; the ledger is what stops a replay.

Repair-recording records only that the objects *match*. It does not record that the file reproduces them, and the repaired file stays non-re-runnable afterwards. **A repaired row is not permission to re-run the file** — `list_migrations` plus the named objects is the only confirmation.

## The entries that do not reproduce

`20261111120000` says so in its own header: applied *piecemeal* through the SQL editor. What is left in the file is not re-runnable — `create table public.learner_details`, its policies and trigger, and the bare `add constraint`s (`tenant_qualifications_id_tenant_key`, `batches_tenant_qualification_fkey`, `learners_id_tenant_key`) all fail on a second run. Worse, `learners_tenant_batch_uli_key` is a unique index with **no dedup**, so one duplicate `(tenant_id, batch_id, uli)` aborts the file and rolls back every statement. The file writes the duplicate-finding query next to the index for that reason; run it before applying, not after.

Guarded statements are the second half of additive, and the files that skip the guard cannot be replayed.

Data preconditions belong in the file as comments next to the statement they guard — that is the pattern `20261111120000` follows — because the whole file is one transaction and the comment is the only place a reader will meet the query before the failure.

## Additive, and why it survives an unanswered question

[`20260528160300_create_tenant_scoped_schema.sql`](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql) is canonical for schema and RLS. It is also **history**: recorded ✅ with objects ✅, so a body-only edit changes the repo and never the database. Everything since is a new file.

Migrations run in **filename order**, so a new file that only adds or alters objects an existing file created is correct whether that file ran before or runs for the first time in the same push. That is what makes the additive rule (rule 20) safe against an *unanswered* applied/unapplied question — and it is how ADR-007 was re-cut. It was first written as an in-place edit of `20260910120000`; when that file turned out to be recorded, the edit moved into `20261024071359_adr007_attendance_dropout_rule.sql`, because a recorded file re-runs for nobody and the repo would have claimed `max_absence_percent` while the live column stayed `max_absences`. `20261024071359` guards every statement (`add column if not exists`, `drop column if exists`), so re-running it is a no-op — belt and braces even against a replayed push.

`20260910120000` is the counter-example the repo keeps on purpose: it opens by declaring itself **single-shot**, explaining that Postgres has no `if not exists` for policies and guarding only some of the file would give a false impression — a second run fails at its first `create type`. Its own header still carries the 2026-09-10 `#230` note in which the registry was recorded under one version while its file was named another; the header is accurate about the day, and the schema it describes has since been reconciled. The saving grace is transactional application: the CLI and `apply_migration` each wrap the file, so a failure rolls the whole thing back. Piping to `psql` without an explicit `BEGIN` leaves half-applied objects to drop by hand.

## Seeds and rollbacks are not migrations

`supabase/seeds/` holds dev fixtures and verification scripts, and **nothing there runs automatically**. `supabase/config.toml` points `[db.seed]` at a placeholder [`../seed.sql`](../../supabase/seed.sql) rather than a glob, precisely because these files are not idempotent reference data — and that placeholder is two comment lines saying the initial schema migration does the seeding. Real reference data (tenants, programs, the document catalog, billing rules, the storage bucket) is inserted idempotently by the canonical migration, which is where it belongs.

The reason is identity, not tidiness ([ADR-005](../../docs/adr/ADR-005-demo-account-tenant-scoping.md)): the files hardcode Clerk user IDs, and a Clerk development instance and a production instance issue *different* IDs for the same person. A migration carrying them would insert dead identities into `public.profile_tenant_memberships`, the table RLS trusts most (rule 1). `dev_profile_memberships.sql` is marked DRAFT and asks for a human check for the same reason — and it carries a second warning that its delete is unconditional for all three managed accounts, so running it as written removes two real grants.

<!-- openwiki: broken internal link [../../rollbacks/20261117120000_harden_profile_and_membership_policies.rollback.sql] file "../../rollbacks/20261117120000_harden_profile_and_membership_policies.rollback.sql" does not exist. Fix the href or restore the target, then delete this comment. -->
`supabase/rollbacks/` is a third shelf, with the same do-not-auto-apply property: [`20261117120000_harden_profile_and_membership_policies.rollback.sql`](../../rollbacks/20261117120000_harden_profile_and_membership_policies.rollback.sql) restores the pre-fix policy text verbatim and is deliberately outside `migrations/` so a push never treats it as forward work. Rolling back re-opens the Critical finding.

The cost of the seed split already landed: the dev fixture `20260831120000_seed_dev_operational_data.sql` sat in `migrations/` for a while, so `batches`, `learners` and `documents` hold fixture rows in the hosted project that no committed migration creates. Moving the file stopped a future push from re-doing it; it did not remove the rows (#230).

`verify_user_admin_setup.sql` shows the other seed shape: Part 1 restates the four policies of `20260904120000` made idempotent, Part 2 is a temporary role change with its revert, and both parts share one transaction so an uncommented `set local app.` environment setting aborts *everything*. It also documents the connection string reality — the session pooler on 5432 as `postgres.<ref>`, not the direct host, which publishes an AAAA record only.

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
    Dev->>DB: verify the migration's objects by name
    Dev->>Repo: append ledger block (Recorded, Objects present, assertion table)
    Dev->>Repo: move the DATA_MODEL status row in the same PR
    Dev->>Types: regenerate, then fix affected mappers and domain types
    Types-->>Dev: compile errors where a bridge or column is now total
    Dev->>Repo: pnpm exec tsc --noEmit, then pnpm lint
```

1. **Write an additive, guarded file** named `<UTC timestamp>_<what_it_does>.sql`, citing its ADR. Never edit a recorded one (rule 20), canonical file included.
2. **Write the data preconditions as a comment** beside the statement they guard, with the query to check them.
3. **Commit without applying.** Say it is pending in the header. That is a complete, mergeable change.
4. **Read the record, then the objects by name.** `list_migrations` and the `pg_policies`/`pg_proc` checks. The question is which objects exist, not whether a dump looks familiar.
5. **Ask at the human-permission gate**, stating what will run and why. Wait for the yes, then — for `apply_migration` — read the version it assigned and **rename the file to that version**.
6. **Verify the objects by name against the file**, then **record it** as a new dated block in the ledger: file name, Recorded, Objects present, verification used. Recording and verification together are what close an apply; skipping them is how `20261024110000` and `20261111120000` became drift. A matching [`docs/DATA_MODEL.md`](../../docs/DATA_MODEL.md) status row goes in the same PR.
7. **Regenerate `lib/supabase/database.types.ts`, then update the affected mappers and domain types** (rule 20), including any total enum bridge a new variant breaks (rule 18). Regeneration is the *first* code step and the only generator output — the mapper half is on [Module Boundaries and the Data Pattern](../architecture/module-boundaries-and-data-pattern.md).
8. **Verify locally**: `pnpm exec tsc --noEmit` then `pnpm lint` — see [Verification and Test Strategy](verification-and-test-strategy.md).

Three files in `lib/supabase/` import the `Database` type — `client.ts`, `server.ts`, `service.ts` — and every one of them does it in a `createClient<Database>(…)` call, so a regeneration replaces the table, enum and function shapes seen by all three at once. Regenerating is therefore safe only against a database already holding every object the file describes, and it is a whole-file replacement, not a patch.

### Why step 7 is outstanding, and what it costs

The regenerate step is written for a generated file, and `database.types.ts` is not one. A regeneration replaces the lot, so it gains everything the file is missing (the billing tables, `excused`, `max_absence_percent`, real relationship metadata) — and loses anything hand-carried ahead of the database, which today is `batches.billing_deadline`, a column the ledger does not even record as applied. Start from a full inventory or the swap silently loses both directions. [`docs/RECOVERY_AUDIT_2026-10-24.md`](../../docs/RECOVERY_AUDIT_2026-10-24.md) records the interim practice that followed: a two-literal fix was hand-patched under rule 20 because the project was paused, and the real regeneration is a task of its own.

The `[]` stub is the structural cost. It is what makes supabase-js unable to infer embedded joins, so every join-shaped read is cast through `unknown` — six sites across `activity.ts`, `batches.ts`, `learners.ts` (twice), `tenancy.ts` and `users.ts`. The generator's real `Relationships` arrays would likely retire all six, and each cast has to be checked against its foreign key before it is trusted, because a double cast silences a genuine array-versus-object mismatch just as readily as a spurious one.

The casts also mean a hand-carried type in a typed row is nearly free, so a mismatch costs nothing at the call site. It stops being free where code names a table directly — `learnerImport.ts` calls `from('learner_details')` — because a rename in the database then compiles straight through. Regeneration is what puts those objects back in front of the compiler, which is why it is rule 20's first step and not a tidy-up. It sits as Phase 0.2 of `docs/IMPLEMENTATION_PLAN.md`, behind the billing schema itself.

### Enum members are as load-bearing as tables

A generated enum is where a hand-carried value costs compile errors. `LifecycleStage` in the type file lists eight members; `DB_TO_UI_STAGE` in `mapBatchRow` is a total `Record` over it precisely so that adding a DB variant fails compilation until its UI treatment is chosen (rule 18). Any hand-added member therefore has to be spelled exactly as the database spells it, and a mis-spelling shows up as a TS2561 in the mapper and in the two tests that construct the value — not as a data bug at runtime, which is the cheaper failure and the reason the total map exists.

## Reading drift defensively

While the type layer and the database disagree, mappers must tolerate objects that are not there. Two mirrored patterns, one per direction:

- **Absent column made safe on read.** `select('*')` yields `undefined`, never `null` for a column the database lacks — so a bare `!== null` check reads a missing column as "no deadline recorded". `mapBatchRow` writes `row.billing_deadline ?? null` and comments that it is waiting on `20261024110000`.
- **Absent table made safe on read.** `mapLearnerRow` defaults `learner_details` to `{}` and runs every field through `orEmpty` (`?? ''`, mirroring "null = not recorded"), so a roster with no details rows renders blank cells rather than erroring. `getTenantRosterSnapshot` still fails the whole snapshot when the *batch facts* query errors, because a blank qualification cell would otherwise be indistinguishable from "not recorded".

The import half is still unhedged: `writeDetails` upserts straight into `learner_details` with no absence check, so an import carrying details fails at request time wherever that table is not deployed — and, per the repair-record above, a file replay fails before it reaches there. Which half is guarded and which is not is the readable signal of what has actually landed.

The price of the pattern is that a bug which *needs* one of these columns to exist produces blanks, not a crash. Keep it to the mapper and let everything else raise.

## Failure modes, ranked

1. **Re-running an applied migration** — from a renamed file, a hand-applied one, or a directory ahead of `list_migrations`. Unguarded files (`20261111120000`, `20260910120000`) apply partially, or survive only because the CLI wrapped them.
2. **A pending file left pending**, or recorded without checking. It reads as done and every read above it carries `?? null` indefinitely. `20261024110000` is this state: name its missing objects, record the version, append the block. `20261117120000` is the *unapplied* variant — owner-approved, still absent from the database, so every policy statement written about `profiles` describes intent.
3. **A body-only edit to a recorded migration** — a normalisation pass, say, or re-cutting a fix already merged. It changes the repo, never the database; the repo has taken formatter churn inside the applied canonical file, `20260910120000`'s header still describes a `#230` state that has since been repaired, and it is why ADR-007 had to become a new file.
4. **Regenerating against a database missing objects**, or against one holding only hand-carried ones. Hand-carried types vanish silently; the mirror risk is regenerating *now*, since the swap would also drop `billing_deadline`, which only the unrecorded migration supplies.
5. **A guessed timestamp, or a filename that disagrees with the record** — or, as on `20261024071359`, writing the mapping down backwards and renaming to the guessed value instead of the recorded one. All three end in a replay of a file whose objects already exist.
6. **Trusting a `reltuples` row count, a policy-set diff, an inherited ledger block, a `NOT APPLIED` header, or a checked-in seed that says DRAFT** — and also the type file's convenience, which answers column questions with omissions in both directions. Each is a belief on a date, never a measurement.
7. **A `[auth.third_party.clerk]` domain left behind in `config.toml`.** The hosted dashboard setting is separate; if the two drift, the token is issued and the live project answers every request as `anon`.
