begin;

insert into auth.users (id, email) values
  ('8f65af1e-6751-4562-9f6f-036a89bbb501', 'sample-editor@example.test'),
  ('8f65af1e-6751-4562-9f6f-036a89bbb502', 'sample-viewer@example.test'),
  ('8f65af1e-6751-4562-9f6f-036a89bbb503', 'sample-outsider@example.test'),
  ('8f65af1e-6751-4562-9f6f-036a89bbb504', 'sample-revoked@example.test');

insert into public.flow_workspaces (id, title, summary, decisions) values
  ('64580ef8-aeb6-4757-9f7b-0d4bd7f14501', 'Sample workspace A', 'Synthetic test only', '[{"id":"scope"},{"id":"channel"}]'),
  ('64580ef8-aeb6-4757-9f7b-0d4bd7f14502', 'Sample workspace B', 'Synthetic test only', '[{"id":"scope"}]');

insert into public.flow_workspace_members (workspace_id, user_id, role, revoked_at) values
  ('64580ef8-aeb6-4757-9f7b-0d4bd7f14501', '8f65af1e-6751-4562-9f6f-036a89bbb501', 'editor', null),
  ('64580ef8-aeb6-4757-9f7b-0d4bd7f14501', '8f65af1e-6751-4562-9f6f-036a89bbb502', 'viewer', null),
  ('64580ef8-aeb6-4757-9f7b-0d4bd7f14501', '8f65af1e-6751-4562-9f6f-036a89bbb504', 'editor', now()),
  ('64580ef8-aeb6-4757-9f7b-0d4bd7f14502', '8f65af1e-6751-4562-9f6f-036a89bbb503', 'editor', null);

set local role anon;
do $$
begin
  if has_table_privilege('public.flow_workspaces', 'SELECT')
    or has_table_privilege('public.flow_workspace_members', 'SELECT')
    or has_function_privilege('public.save_flow_workspace_decision(uuid,text,integer,text,text)', 'EXECUTE')
  then raise exception 'Anonymous privileges must be denied'; end if;
end;
$$;

reset role;
set local role authenticated;
set local request.jwt.claim.sub = '8f65af1e-6751-4562-9f6f-036a89bbb501';
do $$
declare saved record;
begin
  if (select count(*) from public.flow_workspace_members) <> 1
    or (select count(*) from public.flow_workspaces) <> 1
    or exists (select 1 from public.flow_workspaces where title = 'Sample workspace B')
  then raise exception 'Active editor must read its own workspace only'; end if;

  if has_table_privilege('public.flow_workspaces', 'UPDATE') or has_table_privilege('public.flow_workspace_members', 'INSERT')
  then raise exception 'Authenticated users must use the guarded write API'; end if;

  select * into saved from public.save_flow_workspace_decision('64580ef8-aeb6-4757-9f7b-0d4bd7f14502', 'scope', 0, 'complete', 'Cross-workspace write');
  if saved.result is distinct from 'denied' or saved.progress is not null then raise exception 'Cross-workspace write leaked access'; end if;

  select * into saved from public.save_flow_workspace_decision('64580ef8-aeb6-4757-9f7b-0d4bd7f14501', 'missing', 0, 'complete', 'Unknown decision');
  if saved.result is distinct from 'invalid' then raise exception 'Unknown decision was accepted'; end if;

  select * into saved from public.save_flow_workspace_decision('64580ef8-aeb6-4757-9f7b-0d4bd7f14501', 'scope', 0, 'complete', '  ');
  if saved.result is distinct from 'invalid' then raise exception 'Blank completed outcome was accepted'; end if;

  select * into saved from public.save_flow_workspace_decision('64580ef8-aeb6-4757-9f7b-0d4bd7f14501', 'scope', 0, 'complete', 'First device');
  if saved.result is distinct from 'saved' or saved.revision is distinct from 1
    or saved.progress->'scope'->>'outcome' is distinct from 'First device'
  then raise exception 'Eligible save did not increment revision and publish the outcome'; end if;

  select * into saved from public.save_flow_workspace_decision('64580ef8-aeb6-4757-9f7b-0d4bd7f14501', 'scope', 0, 'complete', 'Stale device');
  if saved.result is distinct from 'conflict' or saved.revision is distinct from 1
    or saved.progress->'scope'->>'outcome' is distinct from 'First device'
  then raise exception 'Stale save changed the latest outcome'; end if;

  select * into saved from public.save_flow_workspace_decision('64580ef8-aeb6-4757-9f7b-0d4bd7f14501', 'channel', 1, 'blocked', 'Reviewed latest version');
  if saved.result is distinct from 'saved' or saved.revision is distinct from 2
    or saved.progress->'scope'->>'outcome' is distinct from 'First device'
    or saved.progress->'channel'->>'outcome' is distinct from 'Reviewed latest version'
  then raise exception 'Save did not preserve the previous decision'; end if;
end;
$$;

set local request.jwt.claim.sub = '8f65af1e-6751-4562-9f6f-036a89bbb502';
do $$
declare denied record;
begin
  if (select count(*) from public.flow_workspaces where revision = 2) <> 1
  then raise exception 'Viewer cannot read the synced workspace'; end if;
  select * into denied from public.save_flow_workspace_decision('64580ef8-aeb6-4757-9f7b-0d4bd7f14501', 'scope', 2, 'complete', 'Viewer write');
  if denied.result is distinct from 'denied' or denied.progress is not null then raise exception 'Viewer write not denied'; end if;
end;
$$;

set local request.jwt.claim.sub = '8f65af1e-6751-4562-9f6f-036a89bbb504';
do $$
declare denied record;
begin
  if exists (select 1 from public.flow_workspaces) or exists (select 1 from public.flow_workspace_members)
  then raise exception 'Revoked member can still read'; end if;
  select * into denied from public.save_flow_workspace_decision('64580ef8-aeb6-4757-9f7b-0d4bd7f14501', 'scope', 2, 'complete', 'Revoked write');
  if denied.result is distinct from 'denied' or denied.progress is not null then raise exception 'Revoked write not denied'; end if;
end;
$$;

rollback;
select '1..1';
select 'ok 1 - Private workspace access, revision checks, and revocation';
