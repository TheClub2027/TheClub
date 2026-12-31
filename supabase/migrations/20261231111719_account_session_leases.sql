-- One active gameplay session per purchasing account. No IP or device fingerprint is stored.
create table public.club_account_session_leases (
  user_id uuid primary key references auth.users(id) on delete cascade,
  session_id uuid not null,
  seen_at timestamptz not null default now()
);
alter table public.club_account_session_leases enable row level security;
revoke all on public.club_account_session_leases from anon, authenticated;
grant select, insert, update, delete on public.club_account_session_leases to service_role;

-- Only the trusted server can call this function after validating the user's token
-- and purchase. The conflict clause serializes simultaneous claims.
create function public.claim_club_account_session(
  p_user uuid, p_session uuid, p_action text, p_takeover boolean default false
) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_user is null or p_session is null or p_action not in ('claim', 'renew') then
    return false;
  end if;
  if p_action = 'renew' then
    update public.club_account_session_leases set seen_at = now()
      where user_id = p_user and session_id = p_session;
    return found;
  end if;
  insert into public.club_account_session_leases as lease (user_id, session_id, seen_at)
    values (p_user, p_session, now())
    on conflict (user_id) do update set session_id = excluded.session_id, seen_at = now()
    where lease.session_id = p_session
       or lease.seen_at < now() - interval '90 seconds'
       or p_takeover;
  return found;
end;
$$;
revoke all on function public.claim_club_account_session(uuid, uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.claim_club_account_session(uuid, uuid, text, boolean) to service_role;
