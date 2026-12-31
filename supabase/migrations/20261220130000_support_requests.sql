alter table public.club_legal_requests drop constraint if exists club_legal_requests_kind_check;
alter table public.club_legal_requests add constraint club_legal_requests_kind_check check (kind in ('refund', 'privacy', 'support'));
