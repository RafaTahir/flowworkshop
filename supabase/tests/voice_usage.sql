-- Run in an isolated migrated development database. All fixture counters roll back.
begin;
do $$
declare
  client_id text := repeat('a', 64);
  daily_bucket text := 'all/' || (clock_timestamp() at time zone 'UTC')::date::text;
begin
  if has_function_privilege('anon', 'public.flow_reserve_voice(text)', 'execute')
    or has_function_privilege('authenticated', 'public.flow_reserve_voice(text)', 'execute')
    or not has_function_privilege('service_role', 'public.flow_reserve_voice(text)', 'execute')
    then raise exception 'Unexpected quota RPC privileges'; end if;
  if public.flow_reserve_voice('bad') then raise exception 'Malformed client accepted'; end if;
  for i in 1..8 loop
    if not public.flow_reserve_voice(client_id) then raise exception 'Early client rejection'; end if;
  end loop;
  if public.flow_reserve_voice(client_id) then raise exception 'Client budget bypass'; end if;
  update public.flow_voice_usage set requests = 299 where bucket = daily_bucket;
  if not public.flow_reserve_voice(repeat('b', 64)) then raise exception 'Final daily slot rejected'; end if;
  if public.flow_reserve_voice(repeat('c', 64)) then raise exception 'Daily budget bypass'; end if;
end;
$$;
rollback;

