---
type: operations-runbook
title: Live Supabase and Migrations — the Permission Gate, Additive Migrations and the Regeneration Order
description: Operating the one hosted Supabase project with no staging — rule 36's human-permission gate and how the refusal is wired, the read-only introspection surface and how its estimates mislead, the migration ledger and the filename/version rule, the canonical base plus additive-only migrations, and the fixed migrate → regenerate types → fix mappers → fix types order with the drift failure it prevents.
tags: ["operations", "supabase", "migrations", "rule-36", "migration-ledger", "schema-drift", "database-types", "seeds"]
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
  - id: openwiki-source-05f002e6c562443eaf0b089a
    resource: repo://lib/supabase/client.ts
  - id: openwiki-source-bac9ca9767a57004b7fbd175
    resource: repo://lib/supabase/database.types.ts
  - id: openwiki-source-e6f02f5d20be6272be761347
    resource: repo://lib/supabase/server.ts
  - id: openwiki-source-4afc6c67d0142492979e14f5
    resource: repo://lib/supabase/service.ts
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
  - id: openwiki-source-a05cedbd998904c07b2c5395
    resource: repo://supabase/seeds/README.md
  - id: openwiki-source-ed8b9458b94ac5a0bce68fde
    resource: repo://supabase/seeds/verify_user_admin_setup.sql
  - id: openwiki-source-63337612428f912f93b7f94a
    resource: repo://docs/RECOVERY_AUDIT_2026-10-24.md
generated: { by: "openwiki/0.9.0", at: "2026-12-05T03:58:21.008Z" }
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T03:37:14.155Z
---

# Live Supabase and Migrations — the Permission Gate, Additive Migrations and the Regeneration Order

This is the *procedure* page. What the schema contains and how RLS decides access is on [Data Model and RLS](../architecture/data-model-and-rls.md); what a mistake costs, what the environment holds and what recovery looks like is on [Infrastructure and Backups](infrastructure-and-backups.md); the local gate that must be green first is on [Verification and Test Strategy](verification-and-test-strategy.md). Read this page when you are about to run something.

The database is shared and there is exactly one of it. Everything written there is a school's compliance record, and the app is an internal working layer — TESDA SIS/T2MIS/BSRS stay authoritative, so nothing here claims submission (rule 27).

## The gate: rule 36 is `[deny]`

> **Never execute statements against the live Supabase project without explicit user permission, or an agreed plan that covers it.** Covers `execute_sql` (**including read-only `select`s** — the tool is denied, not the statement kind), `apply_migration`, branch create/merge/reset, and edge-function deploys, by any route: the MCP server, the CLI (`db push`, `db reset`, `migration up`), or `psql`. State exactly what will run and why, then wait. There is one hosted project and no staging, so an unreviewed statement lands on real tenant data. `[deny]`

Three things in that wording matter more than the list. The line is drawn at the **tool**, not the statement kind — a read-only introspection call sails through, a `select count(*)` through `execute_sql` does not. Every **route** counts: the MCP server, the CLI, `psql`, and branch operations all land on the same project. And it is permission-first: *stating* a plan is not a yes. Committing a reviewed migration changes nothing live; it stays a pending claim until a human answers.

### How the refusal is wired

`.claude/settings.json`'s `permissions.deny` carries it, paired with the Supabase MCP server registration in [`.mcp.json`](../../.mcp.json) bound to the single hosted project `azywaivpyphhsblxjgtn`. The deny list names the eight MCP mutation tools **twice** — bare `mcp__supabase__*` and the instance-id-prefixed `mcp__bd43a5a2-…__*` — plus `db push`/`db reset`/`migration up` under both `supabase` and `npx supabase`, and `Bash(psql:*)`, the route no wrapper can sanity-check.

`permissions.deny` is session-wide, so an agent cannot request an exception in-session; lifting a deny means editing the file first. Two destructive shell commands (`rm -rf`, `rm -fr`) and three work-discarding Git commands (`git reset --hard`, `git push --force`, `git push -f`) are denied in the same block, while `git checkout --`, `git restore`, `git clean` and `git stash` sit under `permissions.ask` — so the list protects uncommitted work generally and rule 36 is one section of it. Rule 37 leans on that: reviewers keep `Bash` because these session-wide rules, not the reviewer, block the destructive commands.

[`docs/agents/issue-tracker.md`](../../docs/agents/issue-tracker.md) carries the obligation into task filing: a `research` ticket that would need the live project says so in the body and surfaces it to the user rather than auto-firing.

[`20261024110000`](../../supabase/migrations/20261024110000_add_dashboard_operational_fields.sql) is the gate working as designed: written, reviewed under ADR-008, committed with `NOT APPLIED — RULES.md rule 36 requires explicit permission` on line 5, while [ADR-008's "Applying" section](../../docs/adr/ADR-008-recorded-batch-billing-deadline.md) says `apply_migration` only on a yes, then rename to the recorded version. State the statements verbatim, name the object and version they verify, say what you will do with the answer, then wait.

## Answering before asking

Rule 36 names its own escape hatch, and the order matters: answer from the checked-in migrations and `lib/supabase/database.types.ts` **first**. Only then the four read-only introspection tools — `list_tables`, `list_migrations`, `get_advisors`, `search_docs` — and only for what the files cannot answer. [`supabase/migrations/README.md`](../../supabase/migrations/README.md) shows the intended pre-push block: read the recorded versions, then the tables.

`list_tables` row counts are a `reltuples` **planner estimate**, and the README records them being wrong here by whole orders of magnitude — a table reporting 0 held 16 rows. Never call a table empty on that number; a real `count(*)` costs an `execute_sql` ask. The same tool is an index of tables and their `rls_enabled` flag, never a source for a **column**: read ADR-007's `excused`/`max_absence_percent` from the migration instead.

`list_migrations` returns recorded **version strings** and says nothing about objects — a hand-applied file has its objects and no row. Comparing it to a directory listing yields two orderings, and neither is the deployed schema.

**Confirm by name, never by set.** To check that one migration landed, look for *its* objects — `pg_proc` for functions, `pg_policies` for policies. Several migrations add policies to the same tables, so a set comparison returns a superset and reads as a match no matter what is missing.

## The ledger and the filename rule

[`supabase/migrations/README.md`](../../supabase/migrations/README.md) is the record and it is mandatory: a file with no row is drift. It is a dated series of blocks (`State as of …`), one row per file with Recorded / Objects present, plus the assertion table behind a verify. **The database wins over any row and the row wins over any file header** — recording is the step that closes an apply, not optional bookkeeping.

The precedence has a history. The 2026-10-24 block says so in one line — "Re-verified first-hand this time, not inherited" — and the two `Recorded ✅` verdicts it inherits for `20260904120000`/`20260910120000` are **repair-records**: applied by hand without being recorded, then an operator verified the object inventories live and wrote the rows. The 2026-11-11 block adds the second direction of the same repair, for `20261111120000`.

Supabase keys its applied-migrations table on the **version string** — the numeric prefix of the filename — not on content, and everything awkward here follows from that:

- **Renaming a file makes it look unapplied.** The recorded version matches no filename, so `db push` re-runs it against a database that already has its objects. The standing fix is to **record first, then name the file for the version actually recorded**; both surviving renames (`20260906114735`, `20261024071359`) exist for exactly that reason.
- **`apply_migration` assigns its own version.** A file written with a guessed timestamp gets renamed by reality — check what it recorded and rename to match, or the next push replays the file. Yes, rename the file; yes, only the file.
- **Hand-execution records nothing.** The objects exist and the table has no row; the database ends up *ahead* of its records, and neither the directory nor the table can answer "what is deployed?". A `-- Active: <connection string>` header is the marker a SQL editor writes in that case — [`20260906114735`](../../supabase/migrations/20260906114735_add_school_registry_and_platform_admin.sql) carries two, while `verify_user_admin_setup.sql` and the dev fixture in `seeds/` carry one each.

## The two entries that do not reproduce

A repair-record records only that the objects *match*. It does not record that the file reproduces them from scratch, and both repaired files show why. **A repaired row is not permission to re-run the file** — `list_migrations` plus the named objects is the only confirmation.

[`20261111120000`](../../supabase/migrations/20261111120000_add_t2mis_terminal_report_fields.sql) says so in its own header: applied *piecemeal* through the SQL editor, then its policies, trigger, grant and indexes (re)created with an idempotent script and the version inserted into `supabase_migrations.schema_migrations` by hand. What is left in the file is not re-runnable — `create table public.learner_details`, its policies and trigger, and bare `add constraint`s all fail on a second run. Worse, the **unguarded** unique index `learners_tenant_batch_uli_key` on `(tenant_id, batch_id, uli)` has no dedup behind it: one duplicate ULI in a batch aborts the file and rolls back every statement. The file writes the duplicate-finding query next to the index for that reason; run it before applying, not after.

[`20261024110000`](../../supabase/migrations/20261024110000_add_dashboard_operational_fields.sql) is the one still open. The ledger's last block records it ❌ and only "partly checked": its `batches.billing_deadline` column is live, but the column comment and the partial index `batches_tenant_billing_deadline_idx` on `(tenant_id, billing_deadline)` in the same file were never checked — while its own header still says NOT APPLIED. A `db push` therefore tries to re-run it and the header cannot settle the question. Verify the remaining objects by name and record it before any push. That file *is* guarded (`add column if not exists`, `create index if not exists`), so a replay costs a redundant run, not an abort; the refusal that matters is the missing record.

Guarded statements are the second half of additive, and the files that skip the guard cannot be replayed.

## Additive, and why it survives an unanswered question

[`20260528160300_create_tenant_scoped_schema.sql`](../../supabase/migrations/20260528160300_create_tenant_scoped_schema.sql) is canonical for schema and RLS, and every later migration is additive on top of it. It is also **history**: recorded ✅ with objects ✅, so a body-only edit changes the repo and never the database. Never edit a merged migration in place — a new file every time (rule 20).

Migrations run in **filename order**, so a new file that only adds or alters objects an existing file created is correct whether that file ran before or runs for the first time in the same push. That is what makes additive safe against an *unanswered* applied/unapplied question — and it is how ADR-007 was re-cut. It was first written as an in-place edit of `20260910120000`; when that file turned out to be recorded, the edit moved into [`20261024071359_adr007_attendance_dropout_rule.sql`](../../supabase/migrations/20261024071359_adr007_attendance_dropout_rule.sql), because a recorded file re-runs for nobody and the repo would have claimed `max_absence_percent` while the column stayed `max_absences`. That file guards every statement (`add column if not exists`, `drop column if exists`), so re-running it is a no-op — belt and braces even against a replayed push.

`20260910120000` is the counter-example the repo keeps on purpose: it opens by declaring itself **single-shot**, explaining that Postgres has no `if not exists` for policies and guarding only some of the file would give a false impression — a second run fails at its first `create type`. The saving grace is transactional application: the CLI and `apply_migration` each wrap the file, so a failure rolls the whole thing back. Piping to `psql` without an explicit `BEGIN` leaves half-applied objects to drop by hand.

Data preconditions belong in the file as comments next to the statement they guard — the pattern `20261111120000` follows — because the whole file is one transaction and the comment is the only place a reader will meet the query before the failure.

## Seeds are not migrations

`supabase/seeds/` holds dev fixtures and verification scripts, and **nothing there runs automatically**. `supabase/config.toml`'s `[db.seed]` points `sql_paths` at a placeholder [`../seed.sql`](../../supabase/seed.sql) rather than a glob, precisely because these files are not idempotent reference data — and that placeholder is two comment lines saying the initial schema migration does the seeding. Real reference data (tenants, programs, the document catalog, billing rules, the storage bucket) is inserted idempotently by the canonical migration, which is where it belongs.

The reason is identity, not tidiness ([ADR-005](../../docs/adr/ADR-005-demo-account-tenant-scoping.md)): the files hardcode Clerk user IDs, and a Clerk development instance and a production instance issue *different* IDs for the same person. A migration carrying them would insert dead identities into `public.profile_tenant_memberships`, the table RLS trusts most (rule 1). `dev_profile_memberships.sql` is marked DRAFT and asks for a human check for the same reason.

The cost of that split already landed: the dev fixture `20260831120000_seed_dev_operational_data.sql` sat in `migrations/` for a while, so `batches`, `learners` and `documents` hold fixture rows in the hosted project that no committed migration creates. Moving the file stopped a future push from re-doing it; it did not remove the rows (#230).

`verify_user_admin_setup.sql` shows the other seed shape: Part 1 restates four policies made idempotent, Part 2 is a temporary role change with its revert, and both parts share one transaction so an uncommented `set local app.environment` aborts *everything*. It also documents the connection-string reality — the session pooler on 5432 as `postgres.<ref>`, not the direct host, which publishes an AAAA record only.

## Landing a change, in order

The order is the point. Skipping a step does not fail loudly; it shifts the failure somewhere quieter.

```mermaid
sequenceDiagram
    actor Dev as Author
    actor Human as Human (permission gate)
    participant Repo as Repo files
    participant DB as Hosted project
    participant Types as database.types.ts

    Dev->>Repo: 1. additive guarded file, ADR cited, header says PENDING
    Dev->>Repo: 2. data preconditions as comments
    Dev->>Repo: 3. commit without applying
    Dev->>Repo: 4. read list_migrations, then objects by name
    Dev->>Human: 5. state statements, object, version, what the answer decides
    Human-->>Dev: explicit yes
    Dev->>DB: apply_migration (one transaction)
    DB-->>Dev: assigned version string
    Dev->>Repo: 5b. rename file to the assigned version
    Dev->>Repo: 6. append ledger block (Recorded, Objects present, assertion table)
    Dev->>DB: 7. verify the migration's objects by name
    Dev->>Types: 8. regenerate against the now-complete database
    Types-->>Dev: compile errors where a hand-carried type is now wrong
    Dev->>Repo: 9. fix mappers and domain types, then tsc / lint
```

1. **Write an additive, guarded file** named `<UTC timestamp>_<what_it_does>.sql`, citing its ADR. Never edit a recorded one, the canonical file included.
2. **Write the data preconditions as a comment** beside the statement they guard, with the query to check them.
3. **Commit without applying.** Say it is pending in the header. That is a complete, mergeable change.
4. **Read the record, then the objects by name.** `list_migrations`, then the `pg_proc`/`pg_policies` checks. The question is which objects exist, not whether the directory looks familiar.
5. **Ask at the human-permission gate**, stating what will run and why. Wait for the yes, then — for `apply_migration` — read the version it assigned and **rename the file to that version**.
6. **Record it** as a new dated block: file name, Recorded, Objects present, verification used. Creating that row is mandatory.
7. **Verify the migration's objects by name** after the apply, and record the result. Do not record from the fact that the call returned.
8. **Regenerate `lib/supabase/database.types.ts`** (rule 20). This is the *first* code step and the only generator output.
9. **Update the affected mappers and domain types**, then `pnpm exec tsc --noEmit` and `pnpm lint` (rule 18 for a new enum variant) — see [Verification and Test Strategy](verification-and-test-strategy.md). The mapper half of that work belongs to [Module Boundaries and the Data Pattern](../architecture/module-boundaries-and-data-pattern.md).

Regeneration is safe only against a database already holding **every** object the file describes, which is why step 7 precedes step 8 and why a file left pending is not a cosmetic problem. It is also a whole-file replacement, not a patch: three files in `lib/supabase/` import the `Database` type — `client.ts`, `server.ts`, `service.ts` — and every one of them does it in a `createClient<Database>(…)`, so one regeneration replaces the table, enum and function shapes seen by all three at once.

### The drift failure the order prevents

`lib/supabase/database.types.ts` is largely **hand-written**, not generated. Its header records that the registry shapes and the T2MIS shapes were typed by hand from their migrations and only checked afterwards against `generate_typescript_types` on the live project. A reproduction from migrations alone therefore produces a file that is *newer than the compiler ever sees*: it describes objects the types do not.

The compiler then certifies code against a schema that does not exist. Concretely, the file still stubs every table's `Relationships` as `[]`, so `learners.ts` must cast the embed it actually selects (`.select('*, learner_details(*), …')` ) through `as unknown as LearnerRowWithBatch[]` just to compile — the cast that a real generated `Relationships` array would likely retire, alongside the three TS2352 casts in `activity.ts`, `batches.ts`, `tenancy.ts` and `users.ts`. `batches.ts` likewise reads `row.billing_deadline ?? null` against a hand-added field. A mapper written after a regeneration lands and the types stay stale compiles clean and fails at request time; a mapper written before it keeps a cast that hides the next rename. Which half is guarded and which is not is the readable signal of what actually landed — and the file's own header names the cleanup as deliberate future work, not a tidy-up.

### Where the type file stands

Two deliberate divergences from the generator are documented and should survive a regeneration: `create_school`'s nullable text parameters typed `string | null`, and an `Args` kept as `Record<string, never>`. Everything else is a gap the next regeneration should close — not a state to hand-patch around. The billing tables of `20260910120000` and the ADR-007 columns have no entry, and `qualifications`/`tenant_qualifications`/`learner_details` exist only because someone typed them. Start a regeneration from a full inventory or the swap silently loses hand-carried shapes in one direction while gaining the rest in the other.

Regenerating is also the moment the four casts above should be revisited, because that is when the generator's real `Relationships` arrays arrive.

## Reading drift defensively

While the type layer and the database disagree, mappers must tolerate objects that are not there. Two mirrored patterns, one per direction:

- **Absent column made safe on read.** `select('*')` yields `undefined`, never `null`, for a column the database lacks — so a bare `!== null` check reads a missing column as "no deadline recorded". `mapBatchRow` writes `row.billing_deadline ?? null` and comments that it is waiting on `20261024110000`.
- **Absent table made safe on read.** `mapLearnerRow` defaults `learner_details` to `{}` and runs every field through `orEmpty` (`?? ''`, mirroring "null = not recorded"), so a roster with no details rows renders blank cells rather than erroring. `getTenantRosterSnapshot` still fails the whole snapshot when the *batch facts* query errors, because a blank qualification cell would otherwise be indistinguishable from "not recorded".

The import half is still unhedged: `writeDetails` upserts straight into `learner_details` with no absence check, so an import fails at request time wherever that table is not deployed.

The price of the pattern is that a bug which *needs* one of these columns produces blanks, not a crash. Keep it to the mapper and let everything else raise.

## Failure modes, ranked

1. **Re-running an applied migration** — from a renamed file, a hand-applied one, or a directory ahead of `list_migrations`. Unguarded files (`20261111120000`, `20260910120000`) apply partially, or survive only because the CLI wrapped them.
2. **A pending file left pending.** It reads as done, every read above it carries `?? null` indefinitely, and the types drift further. `20261024110000` is this state and must be verified by name and recorded before any push.
3. **Regenerating before the file has landed** — or skipping regeneration and hand-patching instead, which is how mappers end up compiling against stale types. ADR-008's own consequence notes the column is carried by hand *ahead of* the migration; after applying, it must be regenerated.
4. **A body-only edit to a recorded migration** — a normalisation pass, say. It changes the repo, never the database; the repo has taken formatter churn inside the applied canonical file.
5. **A guessed timestamp, or a filename that disagrees with the record** — or, as on `20261024071359`, writing the mapping down backwards and renaming to the guessed value instead of the recorded one. All three end in a replay of a file whose objects already exist.
6. **Trusting a `reltuples` row count, a policy-set diff, a `NOT APPLIED` header, or a checked-in seed that says DRAFT.** Each is a belief on a date, never a measurement.

When one of these has already happened, what recovers the schema and what does not is the subject of [Infrastructure and Backups](infrastructure-and-backups.md); the schema and policy detail behind each object named here is on [Data Model and RLS](../architecture/data-model-and-rls.md).