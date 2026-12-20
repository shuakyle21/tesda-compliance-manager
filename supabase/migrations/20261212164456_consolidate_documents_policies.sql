-- Consolidate public.documents RLS policies (Supabase lint 0006, multiple_permissive_policies).
--
-- Before: "Admins and coordinators can manage documents" was FOR ALL, so it overlapped
--   * the SELECT policy  (which already contains can_manage_tenant(tenant_id)),
--   * the trainer INSERT policy,
--   * the trainer UPDATE policy.
--
-- After:
--   SELECT  unchanged -- managers are already covered by "Tenant users can read scoped documents".
--   INSERT  one policy: managers OR eligible trainers (the two old WITH CHECK clauses, OR-ed).
--   UPDATE  manager policy recreated 1:1 from the old ALL policy (trainer UPDATE policy untouched).
--   DELETE  manager policy recreated 1:1 from the old ALL policy.
--
-- Effective access is identical: permissive policies are OR-ed, so merging the two INSERT
-- WITH CHECKs with OR grants exactly what the pair granted. UPDATE still has two permissive
-- policies (manager + trainer); kept separate on purpose because the trainer one is narrower
-- (own rows only) and clearer apart. That residual lint warning is accepted.

drop policy if exists "Admins and coordinators can manage documents" on public.documents;
drop policy if exists "Trainers can submit assigned training documents" on public.documents;

create policy "Managers and assigned trainers can insert documents"
on public.documents
for insert
to authenticated
with check (
  app_private.can_manage_tenant(tenant_id)
  or (
    app_private.can_trainer_write_batch(batch_id)
    and audience in ('trainer', 'all')
  )
);

create policy "Admins and coordinators can update documents"
on public.documents
for update
to authenticated
using (app_private.can_manage_tenant(tenant_id))
with check (app_private.can_manage_tenant(tenant_id));

create policy "Admins and coordinators can delete documents"
on public.documents
for delete
to authenticated
using (app_private.can_manage_tenant(tenant_id));
