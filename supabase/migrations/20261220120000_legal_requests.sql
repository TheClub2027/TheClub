create table if not exists public.club_legal_requests (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('refund', 'privacy')),
  reason text not null,
  message text not null check (char_length(message) between 10 and 2000),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved')),
  created_at timestamptz not null default now()
);
alter table public.club_legal_requests enable row level security;
revoke all on public.club_legal_requests from anon, authenticated;
grant all on public.club_legal_requests to service_role;
