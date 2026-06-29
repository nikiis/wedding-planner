-- Fix infinite recursion in plan_members RLS (error 42P17).
-- Run this in Supabase SQL editor if you already ran 001_wedding_plans.sql.

-- Helper functions bypass RLS and avoid policy recursion
create or replace function public.is_plan_member(p_plan_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from plan_members
    where plan_id = p_plan_id and user_id = auth.uid()
  );
$$;

create or replace function public.is_plan_owner(p_plan_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from wedding_plans
    where id = p_plan_id and owner_id = auth.uid()
  );
$$;

grant execute on function public.is_plan_member(uuid) to authenticated;
grant execute on function public.is_plan_owner(uuid) to authenticated;

-- Drop recursive policies
drop policy if exists "members can read plans" on wedding_plans;
drop policy if exists "members can update plans" on wedding_plans;
drop policy if exists "members can read membership" on plan_members;
drop policy if exists "owners can delete members" on plan_members;

-- wedding_plans: owner can read immediately after insert (before member row exists)
create policy "members can read plans"
  on wedding_plans for select
  using (
    owner_id = auth.uid()
    or public.is_plan_member(id)
  );

create policy "members can update plans"
  on wedding_plans for update
  using (
    owner_id = auth.uid()
    or public.is_plan_member(id)
  );

-- plan_members: no self-referencing subqueries
create policy "users can read relevant membership"
  on plan_members for select
  using (
    user_id = auth.uid()
    or public.is_plan_owner(plan_id)
  );

create policy "owners can delete members"
  on plan_members for delete
  using (
    public.is_plan_owner(plan_id)
    and user_id <> auth.uid()
  );
