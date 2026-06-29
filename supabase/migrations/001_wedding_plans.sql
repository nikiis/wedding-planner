-- Run this in the Supabase SQL editor for your project.
-- Enables magic-link auth in Dashboard → Authentication → Providers → Email.

create table if not exists wedding_plans (
  id uuid primary key default gen_random_uuid(),
  share_code text unique not null,
  owner_id uuid references auth.users not null,
  snapshot jsonb not null default '{}'::jsonb,
  version int not null default 1,
  updated_at timestamptz not null default now()
);

create table if not exists plan_members (
  plan_id uuid references wedding_plans on delete cascade,
  user_id uuid references auth.users not null,
  role text not null check (role in ('owner', 'editor')),
  joined_at timestamptz not null default now(),
  primary key (plan_id, user_id)
);

create index if not exists plan_members_user_id_idx on plan_members (user_id);

alter table wedding_plans enable row level security;
alter table plan_members enable row level security;

-- Helpers (security definer — avoids RLS recursion)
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

create policy "users can create plans"
  on wedding_plans for insert
  with check (auth.uid() = owner_id);

create policy "users can read relevant membership"
  on plan_members for select
  using (
    user_id = auth.uid()
    or public.is_plan_owner(plan_id)
  );

create policy "users can insert own membership"
  on plan_members for insert
  with check (user_id = auth.uid());

create policy "owners can delete members"
  on plan_members for delete
  using (
    public.is_plan_owner(plan_id)
    and user_id <> auth.uid()
  );

-- Join a shared plan by code (authenticated users only)
create or replace function join_plan_by_code(p_share_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plan_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select id into v_plan_id
  from wedding_plans
  where upper(share_code) = upper(trim(p_share_code));

  if v_plan_id is null then
    raise exception 'Invalid share code';
  end if;

  insert into plan_members (plan_id, user_id, role)
  values (v_plan_id, auth.uid(), 'editor')
  on conflict (plan_id, user_id) do nothing;

  return v_plan_id;
end;
$$;

grant execute on function join_plan_by_code(text) to authenticated;

-- Realtime: enable replication for wedding_plans in Supabase Dashboard → Database → Replication
