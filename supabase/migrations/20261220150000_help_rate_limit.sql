-- A shared limit keeps serverless instances from multiplying paid AI usage.
create table if not exists public.club_help_usage (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_start timestamptz not null,
  requests integer not null check (requests > 0)
);
alter table public.club_help_usage enable row level security;
revoke all on public.club_help_usage from anon, authenticated;
grant all on public.club_help_usage to service_role;

create or replace function public.consume_club_help_request(p_user uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare accepted boolean;
begin
  insert into club_help_usage(user_id, window_start, requests)
    values (p_user, now(), 1)
  on conflict (user_id) do update set
    window_start = case when club_help_usage.window_start <= now() - interval '60 seconds' then now() else club_help_usage.window_start end,
    requests = case when club_help_usage.window_start <= now() - interval '60 seconds' then 1 else club_help_usage.requests + 1 end
    where club_help_usage.window_start <= now() - interval '60 seconds' or club_help_usage.requests < 10
  returning true into accepted;
  return coalesce(accepted, false);
end;
$$;
revoke all on function public.consume_club_help_request(uuid) from public, anon, authenticated;
grant execute on function public.consume_club_help_request(uuid) to service_role;
