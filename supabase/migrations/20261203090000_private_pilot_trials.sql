-- Two optional experiments per private workspace. Unknown measurements are omitted.
create function public.flow_pilot_values_valid(v jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare k text; n numeric; obs text;
begin
  if v is null or jsonb_typeof(v) <> 'object' or octet_length(v::text) > 2000 then return false; end if;
  if coalesce(v->>'channel','') not in ('Unassigned','Education event','Community newsletter','Campus program','Professional network','Organic discovery','Other')
    or coalesce(v->>'decision','') not in ('Undecided','Continue','Revise','Stop') then return false; end if;
  for k in select jsonb_object_keys(v) loop
    if k in ('channel','decision') then continue; end if;
    if k = 'observedOn' then
      obs := v->>k;
      if obs is null or obs !~ '^\d{4}-\d{2}-\d{2}$' or to_char(obs::date,'YYYY-MM-DD') <> obs then return false; end if;
      continue;
    end if;
    if k not in ('price','conversionTarget','costTarget','renewalTarget','qualified','paid','spend','eligible','renewed')
      or jsonb_typeof(v->k) <> 'number' then return false; end if;
    n := (v->>k)::numeric;
    if n < 0 or n > 1000000000 or (k in ('conversionTarget','renewalTarget') and n > 100)
       or (k in ('qualified','paid','eligible','renewed') and trunc(n) <> n) then return false; end if;
  end loop;
  if (v->>'paid')::numeric > (v->>'qualified')::numeric or (v->>'eligible')::numeric > (v->>'paid')::numeric
    or (v->>'renewed')::numeric > (v->>'eligible')::numeric then return false; end if;
  return true;
exception when invalid_datetime_format or datetime_field_overflow then return false;
end;
$$;

create table public.flow_pilot_trials (
  workspace_id uuid not null references public.flow_workspaces(id) on delete cascade,
  arm text not null check (arm in ('A','B')),
  observations jsonb not null check (public.flow_pilot_values_valid(observations)),
  revision integer not null default 1 check (revision > 0),
  primary key(workspace_id,arm)
);
alter table public.flow_pilot_trials enable row level security;
revoke all on public.flow_pilot_trials from public, anon, authenticated;
grant select on public.flow_pilot_trials to authenticated;
grant select, insert, update, delete on public.flow_pilot_trials to service_role;
create policy "Read pilot trials of assigned workspace" on public.flow_pilot_trials
  for select to authenticated using (exists (
    select 1 from public.flow_workspace_members m where m.workspace_id = flow_pilot_trials.workspace_id
      and m.user_id = (select auth.uid()) and m.revoked_at is null
  ));

create function public.save_flow_pilot_trial(p_workspace uuid, p_arm text, p_revision integer, p_values jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare new_revision integer;
begin
  perform 1 from public.flow_workspace_members m where m.workspace_id = p_workspace and m.user_id = (select auth.uid())
    and m.role = 'editor' and m.revoked_at is null for share;
  if not found then raise exception 'Workspace access denied' using errcode = '42501'; end if;
  if p_arm is null or p_arm not in ('A','B') or p_revision is null or p_revision < 0
    or not public.flow_pilot_values_valid(p_values) then raise exception 'Invalid pilot measurement' using errcode = '22023'; end if;
  if p_revision = 0 then
    insert into public.flow_pilot_trials (workspace_id,arm,observations) values(p_workspace,p_arm,p_values)
      on conflict (workspace_id,arm) do nothing returning revision into new_revision;
  else
    update public.flow_pilot_trials set observations = p_values, revision = revision + 1
      where workspace_id = p_workspace and arm = p_arm and revision = p_revision returning revision into new_revision;
  end if;
  return coalesce(new_revision, 0);
end;
$$;
revoke all on function public.save_flow_pilot_trial(uuid,text,integer,jsonb) from public, anon, authenticated;
grant execute on function public.save_flow_pilot_trial(uuid,text,integer,jsonb) to authenticated;

