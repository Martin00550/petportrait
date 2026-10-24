-- Run in the Supabase SQL editor. All customer data is server-only.
create extension if not exists pgcrypto;
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  product text not null check (product in ('digital','canvas')),
  style text not null check (style in ('watercolor','royal','cartoon')),
  pet_name text not null default '', instructions text not null default '',
  email text not null, shipping jsonb,
  status text not null default 'pending' check (status in ('pending','paid','in_progress','completed','shipped','expired')),
  amount_cents integer not null check (amount_cents > 0), shipping_cents integer not null default 0 check (shipping_cents >= 0),
  photo_path text not null, photo_deleted_at timestamptz,
  access_hash text not null, payment_nonce text not null,
  plan_id text not null, checkout_id text unique, checkout_revoked_at timestamptz, payment_id text unique,
  paid_at timestamptz, artwork_path text, artwork_url text, tracking text,
  check ((product = 'digital' and shipping is null) or (product = 'canvas' and shipping is not null)),
  check (product = 'canvas' or status <> 'shipped')
);
create index if not exists orders_status_created on public.orders(status,created_at);
create table if not exists public.payment_events (
  event_id text primary key, order_id uuid not null references public.orders(id),
  payment_id text not null, processed_at timestamptz not null default now()
);
create table if not exists public.rate_limits (
  key text primary key, hits integer not null, expires_at timestamptz not null
);
alter table public.orders enable row level security;
alter table public.payment_events enable row level security;
alter table public.rate_limits enable row level security;
revoke all on public.orders, public.payment_events, public.rate_limits from anon, authenticated;
grant all on public.orders, public.payment_events, public.rate_limits to service_role;
-- No public RLS policies: only the server's service role can read/write these tables.

create or replace function public.consume_rate_limit(p_key text,p_limit integer,p_seconds integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare current_hits integer;
begin
  insert into public.rate_limits(key,hits,expires_at) values(p_key,1,now()+make_interval(secs=>p_seconds))
  on conflict(key) do update set
    hits=case when rate_limits.expires_at<now() then 1 else rate_limits.hits+1 end,
    expires_at=case when rate_limits.expires_at<now() then now()+make_interval(secs=>p_seconds) else rate_limits.expires_at end
  returning hits into current_hits;
  return current_hits <= p_limit;
end; $$;

-- Event deduplication and status transition happen in a single transaction.
create or replace function public.confirm_order_payment(p_event_id text,p_order_id uuid,p_payment_id text)
returns boolean language plpgsql security definer set search_path = public as $$
declare target public.orders; inserted_count integer;
begin
  select * into strict target from public.orders where id=p_order_id for update;
  if target.status='expired' then raise exception 'Order expired: reconciliation required'; end if;
  if target.payment_id is not null and target.payment_id<>p_payment_id then
    raise exception 'Order already has a different payment: reconciliation required';
  end if;
  insert into public.payment_events(event_id,order_id,payment_id) values(p_event_id,p_order_id,p_payment_id)
    on conflict(event_id) do nothing;
  get diagnostics inserted_count = row_count;
  if inserted_count=0 then return false; end if;
  update public.orders set payment_id=p_payment_id,paid_at=coalesce(paid_at,now()),
    status=case when status='pending' then 'paid' else status end where id=p_order_id;
  return true;
end; $$;
revoke all on function public.consume_rate_limit(text,integer,integer) from public,anon,authenticated;
revoke all on function public.confirm_order_payment(text,uuid,text) from public,anon,authenticated;
grant execute on function public.consume_rate_limit(text,integer,integer) to service_role;
grant execute on function public.confirm_order_payment(text,uuid,text) to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('portrait-files','portrait-files',false,20971520,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict(id) do update set public=false,file_size_limit=20971520,
  allowed_mime_types=array['image/jpeg','image/png','image/webp','application/pdf'];
-- Do not add public read/write storage policies. Short-lived signed URLs are admin-only.
