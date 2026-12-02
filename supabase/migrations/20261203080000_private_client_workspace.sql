create table public.flow_workspaces (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  summary text not null check (char_length(btrim(summary)) between 1 and 3000),
  decisions jsonb not null check (jsonb_typeof(decisions) = 'array'),
  progress jsonb not null default '{}'::jsonb check (jsonb_typeof(progress) = 'object'),
  revision integer not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now()
);

create table public.flow_workspace_members (
  workspace_id uuid not null references public.flow_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('editor', 'viewer')),
  revoked_at timestamptz,
  primary key (workspace_id, user_id)
);

create index flow_workspace_members_by_user on public.flow_workspace_members(user_id, workspace_id)
  where revoked_at is null;

alter table public.flow_workspaces enable row level security;
alter table public.flow_workspace_members enable row level security;
revoke all on public.flow_workspaces, public.flow_workspace_members from public, anon, authenticated;
grant select on public.flow_workspaces, public.flow_workspace_members to authenticated;
grant select, insert, update, delete on public.flow_workspaces, public.flow_workspace_members to service_role;

create policy "Read active membership" on public.flow_workspace_members
  for select to authenticated
  using (user_id = (select auth.uid()) and revoked_at is null);

create policy "Read assigned workspace" on public.flow_workspaces
  for select to authenticated
  using (exists (
    select 1 from public.flow_workspace_members m
    where m.workspace_id = flow_workspaces.id
      and m.user_id = (select auth.uid())
      and m.revoked_at is null
  ));

create function public.save_flow_workspace_decision(
  p_workspace_id uuid,
  p_decision_id text,
  p_expected_revision integer,
  p_status text,
  p_outcome text
)
returns table (result text, revision integer, progress jsonb, updated_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing public.flow_workspaces%rowtype;
begin
  -- Keep membership stable through the write. Revocation and a save then have
  -- a defined order, even when requested together from different devices.
  perform 1 from public.flow_workspace_members m
    where m.workspace_id = p_workspace_id
      and m.user_id = (select auth.uid())
      and m.role = 'editor'
      and m.revoked_at is null
    for share;
  if not found then
    return query select 'denied'::text, null::integer, null::jsonb, null::timestamptz;
    return;
  end if;

  select w.* into existing from public.flow_workspaces w
    where w.id = p_workspace_id for update;
  if not found then
    return query select 'denied'::text, null::integer, null::jsonb, null::timestamptz;
    return;
  end if;

  if p_expected_revision is distinct from existing.revision then
    return query select 'conflict'::text, existing.revision, existing.progress, existing.updated_at;
    return;
  end if;

  if p_decision_id is null or p_decision_id !~ '^[a-z0-9-]{1,80}$'
    or p_status is null or p_status not in ('planned', 'in_progress', 'blocked', 'complete')
    or p_outcome is null or char_length(p_outcome) > 2000
    or (p_status = 'complete' and p_outcome !~ '[^[:space:]]')
    or not exists (select 1 from jsonb_array_elements(existing.decisions) d where d->>'id' = p_decision_id)
  then
    return query select 'invalid'::text, existing.revision, existing.progress, existing.updated_at;
    return;
  end if;

  return query
    update public.flow_workspaces w
    set progress = jsonb_set(w.progress, array[p_decision_id], jsonb_build_object('status', p_status, 'outcome', p_outcome)),
        revision = w.revision + 1,
        updated_at = statement_timestamp()
    where w.id = p_workspace_id
    returning 'saved'::text, w.revision, w.progress, w.updated_at;
end;
$$;

revoke all on function public.save_flow_workspace_decision(uuid, text, integer, text, text)
  from public, anon, authenticated;
grant execute on function public.save_flow_workspace_decision(uuid, text, integer, text, text)
  to authenticated;
