alter table public.club_purchases add column if not exists purchased_at timestamptz;
alter table public.club_purchases add column if not exists consent_version text;
