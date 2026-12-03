begin;

insert into auth.users (id, email) values
  ('71c46ae0-33e1-44c2-8818-87f2b42c0e01', 'pilot-editor@example.test'),
  ('71c46ae0-33e1-44c2-8818-87f2b42c0e02', 'pilot-viewer@example.test'),
  ('71c46ae0-33e1-44c2-8818-87f2b42c0e03', 'pilot-revoked@example.test');
insert into public.flow_workspaces (id, title, summary, decisions) values
  ('71c46ae0-33e1-44c2-8818-87f2b42c0a01', 'Pilot fixture A', 'Synthetic test', '[{"id":"scope"}]'),
  ('71c46ae0-33e1-44c2-8818-87f2b42c0a02', 'Pilot fixture B', 'Synthetic test', '[{"id":"scope"}]');
insert into public.flow_workspace_members (workspace_id, user_id, role, revoked_at) values
  ('71c46ae0-33e1-44c2-8818-87f2b42c0a01', '71c46ae0-33e1-44c2-8818-87f2b42c0e01', 'editor', null),
  ('71c46ae0-33e1-44c2-8818-87f2b42c0a01', '71c46ae0-33e1-44c2-8818-87f2b42c0e02', 'viewer', null),
  ('71c46ae0-33e1-44c2-8818-87f2b42c0a01', '71c46ae0-33e1-44c2-8818-87f2b42c0e03', 'editor', now());
insert into public.flow_pilot_trials (workspace_id, arm, observations) values
  ('71c46ae0-33e1-44c2-8818-87f2b42c0a02', 'A', '{"channel":"Other","decision":"Undecided","price":22}');

set local role anon;
do $$ begin
  if has_table_privilege('public.flow_pilot_trials', 'SELECT')
    or has_function_privilege('public.save_flow_pilot_trial(uuid,text,integer,jsonb)', 'EXECUTE')
  then raise exception 'Anonymous pilot privileges must be denied'; end if;
end $$;

reset role;
set local role authenticated;
set local request.jwt.claim.sub = '71c46ae0-33e1-44c2-8818-87f2b42c0e01';
do $$
declare
  doc jsonb := '{"channel":"Education event","decision":"Continue","price":9,"observedOn":"2026-12-03","qualified":10,"paid":3,"eligible":2,"renewed":2}';
  own constant uuid := '71c46ae0-33e1-44c2-8818-87f2b42c0a01';
  other constant uuid := '71c46ae0-33e1-44c2-8818-87f2b42c0a02';
begin
  if exists (select 1 from public.flow_pilot_trials) or has_table_privilege('public.flow_pilot_trials', 'UPDATE')
  then raise exception 'Editor can read unrelated data or bypass writes'; end if;
  if public.save_flow_pilot_trial(own, 'A', 0, doc) <> 1 then raise exception 'New pilot observation did not save'; end if;
  if public.save_flow_pilot_trial(own, 'A', 0, doc) <> 0 then raise exception 'Concurrent creation overwrote the saved arm'; end if;
  if public.save_flow_pilot_trial(own, 'A', 1, jsonb_set(doc, '{price}', '12')) <> 2 then raise exception 'Update did not increment the revision'; end if;
  if public.save_flow_pilot_trial(own, 'A', 1, doc) <> 0 then raise exception 'Stale revision overwrote the pilot arm'; end if;
  if (select observations->>'price' from public.flow_pilot_trials where arm='A') is distinct from '12'
  then raise exception 'Latest saved trial cannot be read'; end if;

  begin
    perform public.save_flow_pilot_trial(other, 'B', 0, doc);
    raise exception 'Cross-workspace write succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.save_flow_pilot_trial(own, 'B', 0, jsonb_set(doc, '{paid}', '12'));
    raise exception 'Invalid denominator was accepted';
  exception when invalid_parameter_value then null;
  end;
end $$;

set local request.jwt.claim.sub = '71c46ae0-33e1-44c2-8818-87f2b42c0e02';
do $$ begin
  if (select count(*) from public.flow_pilot_trials where revision=2) <> 1 then raise exception 'Viewer cannot read the shared trial'; end if;
  begin
    perform public.save_flow_pilot_trial('71c46ae0-33e1-44c2-8818-87f2b42c0a01', 'A', 2, '{"channel":"Other","decision":"Undecided"}');
    raise exception 'Viewer updated an arm';
  exception when insufficient_privilege then null;
  end;
end $$;

set local request.jwt.claim.sub = '71c46ae0-33e1-44c2-8818-87f2b42c0e03';
do $$ begin
  if exists(select 1 from public.flow_pilot_trials) then raise exception 'Revoked editor still has read access'; end if;
  begin
    perform public.save_flow_pilot_trial('71c46ae0-33e1-44c2-8818-87f2b42c0a01', 'A', 2, '{"channel":"Other","decision":"Undecided"}');
    raise exception 'Revoked editor updated an arm';
  exception when insufficient_privilege then null;
  end;
end $$;

rollback;
select '1..1';
select 'ok 1 - Private pilot access, stale updates, validation and revocation';
