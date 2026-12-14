---
type: security-status-register
title: Security Audit and Remediation Status
description: The OWASP audit state that gates schema work — the finding register and its severities, the wave plan and the double approval gate, what item 1.1 changed and how it was verified, which findings reopen if the rollback runs, and the local-only labelling a change must keep while the migration stays unapplied.
tags: ["security", "owasp-audit", "findings-register", "remediation-wave-plan", "rls-hardening", "unapplied-migration", "rollback", "approval-gate", "trainer-boundary"]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-13T09:51:35.844Z
sources:
  - id: openwiki-source-c30669730475f4aa9f33c2b1
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/billing/page.tsx
  - id: openwiki-source-b2197972d3af51fefd258a4a
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/documents/page.tsx
  - id: openwiki-source-79e2020a0930b43798845956
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/(sections)/report/page.tsx
  - id: openwiki-source-fac1d0830b5bfbb903fdd40f
    resource: repo://app/(dashboard)/t/%5BtenantCode%5D/dashboard/page.tsx
  - id: openwiki-source-c06996997d123afe275c62d8
    resource: repo://docs/security/FINDINGS.md
  - id: openwiki-source-8758b08542d46f2287a41256
    resource: repo://docs/security/REMEDIATION_PLAN.md
  - id: openwiki-source-eea169b4f54f0d66c5177a9c
    resource: repo://docs/security/SECURITY_SCOPE.md
  - id: openwiki-source-2c2bee480a0d8469c64bf3d6
    resource: repo://docs/security/VERIFICATION_REPORT.md
  - id: openwiki-source-3da0446fc6c5da744a43e0a3
    resource: repo://modules/auth/data/role.ts
  - id: openwiki-source-5b30b77204ee0533570c731e
    resource: repo://modules/tenancy/data/users.ts
  - id: openwiki-source-f7ae5e0747518115ed202c7e
    resource: repo://RULES.md
  - id: openwiki-source-5daac74a025cc0c7c162bd20
    resource: repo://supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql
  - id: openwiki-source-acb73c82b90d7c0325351e5f
    resource: repo://supabase/migrations/README.md
  - id: openwiki-source-31f7f51a25516927ce196213
    resource: repo://supabase/rollbacks/20261117120000_harden_profile_and_membership_policies.rollback.sql
  - id: openwiki-source-c60dfc38cf2db74c9a788a69
    resource: repo://supabase/tests/profile_membership_concurrency.test.sh
  - id: openwiki-source-6ed4e46d555aa396c0204adb
    resource: repo://supabase/tests/README.md
generated: { by: "openwiki/0.9.0", at: "2026-12-13T09:51:35.844Z" }
---

# Security Audit and Remediation Status

<!-- openwiki: broken internal link [/modules/tenancy/README.md] link "/modules/tenancy/README.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
A read-only OWASP audit of this repository ran from 2026-11-17 and produced a finding register, a wave plan and one approved fix. **Current state: `20261117120000_harden_profile_and_membership_policies` is written and verified on a throwaway local Postgres 16 and NOT applied**, so every other remediation item stays open and every policy statement elsewhere in this wiki about `profiles` and `profile_tenant_memberships` describes checked-in intent, not the live database. This page is the state machine behind that split: what is open, what "fixed" is allowed to mean, and which findings a rollback re-opens. The policy mechanics live on [Data Model and RLS](../architecture/data-model-and-rls.md) and [Tenant Isolation and RLS](../architecture/tenant-isolation-and-rls.md); the member-administration code that has to keep working lives on the [Tenancy README](/modules/tenancy/README.md) and [User Provisioning and Membership](../workflows/user-provisioning-and-membership.md); the applied-state and ledger rules live on [Live Supabase and Migrations](../operations/live-supabase-and-migrations.md).

## The audit's own premise: "may I say this is fixed?"

Three rules draw the line, and the audit exists because they do:

<!-- openwiki: broken internal link [/RULES.md#L13-L16] link "/RULES.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [/docs/security/SECURITY_SCOPE.md] link "/docs/security/SECURITY_SCOPE.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
- **Rule 1** — RLS is the security boundary; UI hiding is usability only. A hidden button protects nothing, because the Supabase URL and anon key are public and every signed-in user holds their own Clerk token, so anyone can call PostgREST directly and skip Next.js ([rule 1](/RULES.md#L13-L16), [`docs/security/SECURITY_SCOPE.md`](/docs/security/SECURITY_SCOPE.md)).
- **Rule 30** — the platform admin's reach is the school registry only, and *extending* it to a compliance table or letting it seat itself needs its own ADR.
- **Rule 36** — no agent runs anything against the one hosted project without permission, including read-only `select`s. This is what keeps a finished fix unapplied.

<!-- openwiki: broken internal link [/docs/security/REMEDIATION_PLAN.md] link "/docs/security/REMEDIATION_PLAN.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
The acceptance rule for the word "fixed" follows from them: a finding closes only when its test passes **and** an independent agent has checked the diff ([`docs/security/REMEDIATION_PLAN.md`](/docs/security/REMEDIATION_PLAN.md)). Even then it closes *locally* only — applying is the owner's step, not an agent's. So the honest answer today is:

> F-01 and F-02 are **verified locally, open on the hosted project**. Everything else is **open, and no fix has been started.**

## Register

<!-- openwiki: broken internal link [/docs/security/FINDINGS.md] link "/docs/security/FINDINGS.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
Thirty findings: **1 Critical, 6 High, 1 conditional High, 15 Medium, 6 Low** ([`docs/security/FINDINGS.md`](/docs/security/FINDINGS.md)). Read them there rather than here; this is the routing table by severity and owning fix.

| Severity | Findings | Where the fix sits |
|---|---|---|
| Critical | F-01 — an admin can edit profiles in every school, including the login link | **Item 1.1, written and verified, unapplied** |
| High | F-02 (membership insert checks the school, not the person), F-03, F-04, F-05, F-06, F-07 | 1.1 for F-02; 1.2–1.4 and 3.1 for the rest |
| High if the variable is set | F-15 — demo password in browser code | Wave 0 check (0.1), then 1.10 |
| Medium | F-08 to F-14, F-17, F-19 to F-22, F-24, F-27, F-28 | Wave 1 app items, Waves 3–4 |
| Low | F-16, F-18, F-23, F-25, F-26, F-29 | Wave 0/4 cleanup, 3.2 |

<!-- openwiki: broken internal link [/supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L127-L147] link "/supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
F-03 (a global role) is not a bug to patch but a **design decision awaiting an ADR**: `profiles.role` is one value per person across schools, so per-school roles mean moving `role` onto the membership row. It stays High because it makes every other role fix fragile, and item 1.1 *works around* it rather than closing it — `app_private.caller_is_admin_over_all_schools_of` lets an admin change a role only when they belong to every school that person belongs to ([`20261117120000`](/supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L127-L147)). Rule 30's boundary sits on the same footing: the platform admin's registry-only reach is set by ADR-006, so crossing it is an ADR, not an edit.

<!-- openwiki: broken internal link [/docs/security/REMEDIATION_PLAN.md] link "/docs/security/REMEDIATION_PLAN.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [/app/(dashboard] link "/app/(dashboard" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [/app/(dashboard] link "/app/(dashboard" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [/app/(dashboard] link "/app/(dashboard" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [/app/(dashboard] link "/app/(dashboard" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [/app/(dashboard] link "/app/(dashboard" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [/app/(dashboard] link "/app/(dashboard" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
**F-08 is now High by owner decision, and its app half is still unapplied.** The owner made rule 5 (trainers never see money or billing data) a hard requirement on 2026-11-21 ([`docs/security/REMEDIATION_PLAN.md`](/docs/security/REMEDIATION_PLAN.md) §9), so a trainer reaching money is no longer "Medium if". Item 3.3 is the priority column move, and item **1.11** — redirect trainers away from the office pages under `/t/`, and refuse when the role is unknown — is still not started. Part of that pattern has landed ad hoc: the billing and report routes redirect a trusted `trainer` to `/trainer` before any loader runs ([`billing/page.tsx`](/app/(dashboard)/t/[tenantCode]/(sections)/billing/page.tsx#L57-L59), [`report/page.tsx`](/app/(dashboard)/t/[tenantCode]/(sections)/report/page.tsx#L55-L58)), and the school-level dashboard does the same ([`dashboard/page.tsx`](/app/(dashboard)/t/[tenantCode]/dashboard/page.tsx#L77)). It is still incomplete in exactly the ways 1.11 names: the [table-view page](/app/(dashboard)/t/[tenantCode]/(sections)/table-view/page.tsx) has no trainer refusal at all, [documents](/app/(dashboard)/t/[tenantCode]/(sections)/documents/page.tsx) and [batch-cards](/app/(dashboard)/t/[tenantCode]/(sections)/batch-cards/page.tsx) only resolve the trusted role to decide which write affordances to show, and the unknown-role fallback is `viewer` via `toOfficeRole`, which is readable rather than refused. Routing and the trusted-versus-display split are on [Tenant Scoping and Role Authority](../workflows/tenant-scoping-and-role-authority.md).

## Wave plan and the two approval gates

<!-- openwiki: broken internal link [/docs/security/REMEDIATION_PLAN.md] link "/docs/security/REMEDIATION_PLAN.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
The plan is staged so that nothing reaches the hosted project untested ([`docs/security/REMEDIATION_PLAN.md`](/docs/security/REMEDIATION_PLAN.md)):

| Wave | Content | Gate |
|---|---|---|
| 0 | Dashboard settings and read-only catalog/data queries only the owner can run | none needed |
| 1 | Small fixes closing the Critical and the easy Highs — 1.1 alone first, 1.2–1.7 and 1.13 as one migration, 1.8–1.12 as one app change | approval per migration, then owner applies |
| 2 | Data-dependent changes: composite FKs, `restrict` on `billing_records.batch_id`, storage folder rules, ULI format | Wave 0 counts must be clean first |
| 3 | ADRs: per-school roles, a single assign-user function, office-only batch columns, audit triggers | one ADR each |
| 4 | Hardening: headers, dependency upgrades, CI gates, read-only MCP, function hygiene | none stated |

Two gates are independent, and item 1.1 has passed only the first: **the owner approved it on 2026-11-17**, and **applying it is the owner's own manual step**. Wave 0 is therefore not tidy-up — its queries are how you find out whether the live project still matches the migrations the fix was written against, and the migration's `drop policy if exists` lines silently remove nothing if the live policy names differ.

Ground rules for any wave: every database change is a *new* migration, every migration ships with its rollback, everything is tested on a local Supabase stack, and `database.types.ts` plus the mappers are regenerated after any migration (rule 20). Only the owner seats the platform admin's own profile (plan 0.2).

## What item 1.1 actually changed

F-01 and F-02 had to ship together, because F-02 re-opens F-01: an admin who can add anyone to their own school can then edit that person. The file carries `STATUS: NOT APPLIED` on line 11 and attacks the root cause — a policy subquery runs as the caller, so "no membership" meant "no membership *I can see*", which made every person in every other school and the platform admin look unassigned. In four tools:

1. Four `security definer` boolean helpers in `app_private` that see every row and answer only yes or no: `profile_has_any_membership`, `profile_is_platform_admin`, `profile_is_active` and `caller_is_admin_over_all_schools_of`.
<!-- openwiki: broken internal link [/supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L164-L188] link "/supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
2. A column privilege — `grant update (role, is_active, full_name)` plus removing the table-wide `update, insert, delete` grant — so `clerk_user_id` and `email` are unreachable from the API ([lines 164–188](/supabase/migrations/20261117120000_harden_profile_and_membership_policies.sql#L164-L188)).
3. Rewritten read, update and membership-insert policies that repeat the predicate in `WITH CHECK`, so a row cannot be moved out of scope by the same statement.
4. Two backstops: a `before update` identity guard that refuses `id`/`clerk_user_id` changes for any role except `service_role`, a superuser or the table owner, and an `after insert` first-membership serialization trigger that locks the person's profile row and turns a concurrent double-assign into SQLSTATE `42501`.

A partial unique index on `(profile_id) where is_default` arrives too, but section 7 skips it with a NOTICE rather than abort if a profile already holds two defaults — the pre-check query sits in the file header and the security fix survives a skip.

<!-- openwiki: broken internal link [/modules/tenancy/data/users.ts] link "/modules/tenancy/data/users.ts" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
Application-side, [`modules/tenancy/data/users.ts`](/modules/tenancy/data/users.ts) was already written to work both before and after: only `role` and `full_name` are ever written to `profiles`, `findUserByEmail`'s `not-registered` result stays deliberately ambiguous so a lookup cannot leak another tenant's membership, and `grantMembership` still writes `is_default: false` with a comment to switch to `true` once the migration is live. Role-then-membership ordering plus a compensating `restorePriorRole` stands in for the missing transaction — real atomicity is plan item 3.2.

### How it was verified, and the limits

<!-- openwiki: broken internal link [/supabase/tests/profile_membership_hardening.test.sql] link "/supabase/tests/profile_membership_hardening.test.sql" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
<!-- openwiki: broken internal link [/docs/security/VERIFICATION_REPORT.md] link "/docs/security/VERIFICATION_REPORT.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
[`profile_membership_hardening.test.sql`](/supabase/tests/profile_membership_hardening.test.sql) runs as each database role with a set `request.jwt.claims`, like PostgREST: **91 of 91 cases pass with the migration and 43 fail without it**, which is what proves the cases detect the gap rather than merely pass. The concurrency script proves the race fix by watching session B block on session A's lock and then fail with `42501`; with the trigger dropped, both commit and two memberships exist. `pnpm lint`, `pnpm test` and the diff review by an agent that did not write it are recorded in [`docs/security/VERIFICATION_REPORT.md`](/docs/security/VERIFICATION_REPORT.md).

The limits matter for how much weight "verified" carries:

- Tests ran on **plain Postgres 16** with stand-ins for `auth` and `storage`. `supabase db reset` on a real local stack is still outstanding, so it should run before applying.
- `pnpm exec tsc --noEmit` reports one error in the documents page; it exists on `main` and is not part of the change.
- The migration adds no column, table or enum, so it never fires the `database.types.ts` contract — its proof is policy text and tests, not a type diff.
- The evidence is one-sided by design: it says the fix works locally and says nothing about the hosted project.

## What a rollback re-opens

<!-- openwiki: broken internal link [/supabase/rollbacks/20261117120000_harden_profile_and_membership_policies.rollback.sql] link "/supabase/rollbacks/20261117120000_harden_profile_and_membership_policies.rollback.sql" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
[`supabase/rollbacks/20261117120000_harden_profile_and_membership_policies.rollback.sql`](/supabase/rollbacks/20261117120000_harden_profile_and_membership_policies.rollback.sql) sits outside `supabase/migrations/` so it is never auto-applied. It restores the old policy text from `20260904120000` and `20260906114735`, restores the table-wide grants, and drops the helpers, triggers, index and policies 1.1 added.

Rolling it back returns the live project to **F-01 Critical** — any school admin can read and edit profiles in every school, including the platform admin's and the login link — so the rollback's header says to use it only if the assign-user flow is broken for real users, and to switch the Add user screen off at the same time. F-02 re-opens with it as the same mechanism. Everything else stays exactly as open as it is now; no other finding is affected, because no other finding has a fix. One revoke is deliberately *not* undone: `anon` loses its `profiles` privileges permanently, since RLS already denied it and re-granting only adds risk.

Partial rollback is not a thing — the file is all-or-nothing, and stopping halfway leaves the new policies pointing at dropped helpers.

## The local-only label

While 1.1 is unapplied, three markers must stay in step, because each is the only thing stopping a reader from trusting the wrong one. **An unapplied-policy claim must be labelled local only** — anywhere the wiki or a PR says a policy "now" allows or refuses something on these two tables, it means the checked-in migration, not the live database.

| Marker | Current value | Where it bites if stale |
|---|---|---|
| The migration header's `STATUS: NOT APPLIED` | line 11 | matches the ledger |
| The migration ledger block dated 2026-11-17 | file ❌, objects ❌ | matches the header and the database |
| The domain code's `is_default: false` comment | "switch to `true` once the migration is live" | matches both |

<!-- openwiki: broken internal link [/supabase/migrations/README.md] link "/supabase/migrations/README.md" is root-absolute, which no real consumer resolves against the repository root (not a coding agent reading the page, not GitHub's Markdown renderer, not a local viewer); use a path relative to this file instead. Fix the href or restore the target, then delete this comment. -->
The ledger is the authority, not a file header: when this actually lands, [`supabase/migrations/README.md`](/supabase/migrations/README.md) gains a new dated block with both columns ✅ and the header changes together. Flip the marker and not the ledger and the next reader re-applies a landed migration, which is how drift #230 happened before. `database.types.ts` stays untouched either way, so a `profiles` `Update` type carrying `email` remains a compile-time invitation the database refuses at runtime until the privilege is live.

## Changing anything on this surface

An edit to a policy, a trigger or a column privilege owes a case in `profile_membership_hardening.test.sql` — and a concurrency run if it touches the first-membership path — with the with-migration *and* without-migration results both pasted ([Verification and Test Strategy](../operations/verification-and-test-strategy.md)). Never edit a recorded migration; add one (rule 20). Stay out of the live project's data unless the plan already covers the statement (rule 36). And if the fix changes what a role can reach, say whether it crosses rule 30's registry boundary or deepens F-03 — crossing either needs an ADR, not a policy rewrite.
