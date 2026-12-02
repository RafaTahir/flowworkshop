-- Shared counters for anonymous, opt-in voice transcription. Audio and transcripts never enter Postgres.
create table if not exists public.flow_voice_usage (
  bucket text primary key,
  requests integer not null default 1,
  expires_at timestamptz not null
);
alter table public.flow_voice_usage enable row level security;
revoke all on public.flow_voice_usage from public, anon, authenticated;
create or replace function public.flow_reserve_voice(p_client text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  now_utc timestamptz := clock_timestamp();
  client_bucket text := 'client/' || p_client || '/' || floor(extract(epoch from now_utc) / 600)::text;
  daily_bucket text := 'all/' || (now_utc at time zone 'UTC')::date::text;
begin
  if p_client is null or p_client !~ '^[0-9a-f]{64}$' then return false; end if;
  delete from public.flow_voice_usage where expires_at <= now_utc;
  insert into public.flow_voice_usage(bucket, expires_at) values(client_bucket, now_utc + interval '10 minutes')
    on conflict(bucket) do update set requests = public.flow_voice_usage.requests + 1 where public.flow_voice_usage.requests < 8;
  if not found then return false; end if;
  insert into public.flow_voice_usage(bucket, expires_at) values(daily_bucket, now_utc + interval '1 day')
    on conflict(bucket) do update set requests = public.flow_voice_usage.requests + 1 where public.flow_voice_usage.requests < 300;
  return found;
end;
$$;
revoke all on function public.flow_reserve_voice(text) from public, anon, authenticated;
grant execute on function public.flow_reserve_voice(text) to service_role;

