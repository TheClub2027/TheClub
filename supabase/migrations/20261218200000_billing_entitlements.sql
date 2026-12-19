-- Service-role-only purchase ledger. Refunds remain effective even if events arrive out of order.
create table if not exists public.club_purchases (
  payment_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  product text not null check (product in ('editor', 'full')),
  live boolean not null,
  refunded boolean not null default false
);
create table if not exists public.club_billing_events (
  event_id text primary key,
  processed_at timestamptz not null default now()
);
alter table public.club_purchases enable row level security;
alter table public.club_billing_events enable row level security;
revoke all on public.club_purchases, public.club_billing_events from anon, authenticated;
grant all on public.club_purchases, public.club_billing_events to service_role;

create or replace function public.record_club_purchase(
  p_event text, p_payment text, p_user uuid, p_product text, p_active boolean, p_live boolean
) returns void language plpgsql security definer set search_path = public as $$
begin
  insert into club_billing_events(event_id) values (p_event) on conflict do nothing;
  if not found then return; end if;
  insert into club_purchases(payment_id, user_id, product, refunded, live)
    values (p_payment, p_user, p_product, not p_active, p_live)
  on conflict (payment_id) do update set refunded = club_purchases.refunded or excluded.refunded
    where club_purchases.user_id = excluded.user_id and club_purchases.product = excluded.product and club_purchases.live = excluded.live;
end;
$$;
revoke all on function public.record_club_purchase(text,text,uuid,text,boolean,boolean) from public, anon, authenticated;
grant execute on function public.record_club_purchase(text,text,uuid,text,boolean,boolean) to service_role;
