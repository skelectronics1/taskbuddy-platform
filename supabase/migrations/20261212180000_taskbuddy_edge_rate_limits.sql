-- TaskBuddy database-backed rate limiting for privileged Edge Function endpoints.
-- The table and RPC are server-only; no client role can inspect or mutate counters.

create table if not exists public.taskbuddy_edge_rate_limits (
  scope text not null check (char_length(scope) between 1 and 80),
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0),
  expires_at timestamptz not null,
  primary key (scope, key_hash)
);

create index if not exists taskbuddy_edge_rate_limits_expiry_idx
  on public.taskbuddy_edge_rate_limits (expires_at);

alter table public.taskbuddy_edge_rate_limits enable row level security;
revoke all on public.taskbuddy_edge_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on public.taskbuddy_edge_rate_limits to service_role;

create or replace function public.consume_taskbuddy_rate_limit(
  p_scope text,
  p_key_hash text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
  v_now timestamptz := clock_timestamp();
begin
  if p_scope is null or char_length(p_scope) < 1 or char_length(p_scope) > 80
     or p_key_hash is null or p_key_hash !~ '^[0-9a-f]{64}$'
     or p_limit is null or p_limit < 1 or p_limit > 10000
     or p_window_seconds is null or p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'Invalid rate limit parameters';
  end if;

  insert into public.taskbuddy_edge_rate_limits as current_limit
    (scope, key_hash, window_started_at, request_count, expires_at)
  values
    (p_scope, p_key_hash, v_now, 1, v_now + make_interval(secs => p_window_seconds))
  on conflict (scope, key_hash) do update
    set window_started_at = case
          when current_limit.window_started_at <= v_now - make_interval(secs => p_window_seconds)
            then v_now
          else current_limit.window_started_at
        end,
        request_count = case
          when current_limit.window_started_at <= v_now - make_interval(secs => p_window_seconds)
            then 1
          else current_limit.request_count + 1
        end,
        expires_at = v_now + make_interval(secs => p_window_seconds)
  returning request_count into v_count;

  return v_count <= p_limit;
end;
$$;

revoke all on function public.consume_taskbuddy_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_taskbuddy_rate_limit(text, text, integer, integer) to service_role;

comment on table public.taskbuddy_edge_rate_limits is
  'Server-only fixed-window counters for TaskBuddy privileged Edge Function endpoints.';
comment on function public.consume_taskbuddy_rate_limit(text, text, integer, integer) is
  'Atomically consumes one request from a fixed-window rate limit. Executable only by service_role.';
