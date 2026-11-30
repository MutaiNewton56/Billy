-- =====================================================================
--  billyarts: full database setup (GENERATED, do not edit by hand)
--  Built from server/supabase/migrations/* and seed.sql by
--  "npm run db:bundle". Paste into Supabase → SQL Editor → Run.
--  Safe to run more than once.
-- =====================================================================

-- ---------- migrations/20261129000001_core_tables.sql ----------
-- Core tables & functions: admins, commissions, bookings, attachments, messages, works, blocked days
-- Part of the billyarts database. Applied in filename order. Safe to re-run.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Admins: emails that can open the dashboard. Billy is added at the end.
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  email text primary key
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ---------------------------------------------------------------------
-- Commissions (artwork requests)
-- status: new → quoted → deposit_paid → in_progress → ready → delivered | cancelled
-- ---------------------------------------------------------------------
create table if not exists public.commissions (
  id             uuid primary key default gen_random_uuid(),
  ref            text unique not null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  status         text not null default 'new'
                 check (status in ('new','quoted','deposit_paid','in_progress','ready','delivered','cancelled')),
  -- the brief
  style          text not null,
  size           text not null,
  subjects       int  not null default 1,
  description    text not null,
  occasion       text,
  needed_by      date not null,
  delivery       text not null,
  address        text,
  framing        boolean not null default false,
  budget         text,
  -- the client
  name           text not null,
  email          text not null,
  phone          text not null,
  contact_pref   text,
  -- Billy's side
  quote_amount   numeric(12,2),
  deposit_amount numeric(12,2),
  deposit_paid   boolean not null default false,
  paid_in_full   boolean not null default false,
  admin_notes    text
);

-- ---------------------------------------------------------------------
-- Photography bookings
-- status: new → quoted → confirmed → shot → delivered | cancelled
-- ---------------------------------------------------------------------
create table if not exists public.bookings (
  id             uuid primary key default gen_random_uuid(),
  ref            text unique not null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  status         text not null default 'new'
                 check (status in ('new','quoted','confirmed','shot','delivered','cancelled')),
  event_type     text not null,
  event_name     text,
  event_date     date not null,
  start_time     time not null,
  hours          int  not null,
  guests         text,
  venue          text not null,
  town           text not null,
  extras         text[] not null default '{}',
  notes          text,
  name           text not null,
  organisation   text,
  email          text not null,
  phone          text not null,
  heard          text,
  quote_amount   numeric(12,2),
  deposit_amount numeric(12,2),
  deposit_paid   boolean not null default false,
  paid_in_full   boolean not null default false,
  gallery_url    text,
  admin_notes    text
);

-- Keep updated_at fresh
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists commissions_touch on public.commissions;
create trigger commissions_touch before update on public.commissions
  for each row execute function public.touch_updated_at();
drop trigger if exists bookings_touch on public.bookings;
create trigger bookings_touch before update on public.bookings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Ownership: a client "owns" a request when they sign in with the same
-- email they used on the form. No separate sign-up needed.
-- ---------------------------------------------------------------------
create or replace function public.owns_request(req_type text, req_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select case req_type
    when 'commission' then exists (select 1 from commissions c where c.id = req_id
                                   and lower(c.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
    when 'booking'    then exists (select 1 from bookings b where b.id = req_id
                                   and lower(b.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
    else false end;
$$;

-- ---------------------------------------------------------------------
-- Files attached to a request (client references, Billy's progress shots)
-- ---------------------------------------------------------------------
create table if not exists public.attachments (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  request_type text not null check (request_type in ('commission','booking')),
  request_id   uuid not null,
  bucket       text not null check (bucket in ('references','progress')),
  path         text not null,
  file_name    text,
  kind         text not null check (kind in ('reference','progress','final'))
);
create index if not exists attachments_req on public.attachments (request_type, request_id);

-- ---------------------------------------------------------------------
-- Messages between Billy and a client, per request
-- ---------------------------------------------------------------------
create table if not exists public.messages (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  request_type text not null check (request_type in ('commission','booking')),
  request_id   uuid not null,
  sender       text not null check (sender in ('billy','client')),
  body         text not null check (length(body) between 1 and 4000),
  read_at      timestamptz
);
create index if not exists messages_req on public.messages (request_type, request_id, created_at);

-- ---------------------------------------------------------------------
-- Gallery shown on the home page
-- ---------------------------------------------------------------------
create table if not exists public.works (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  title       text not null,
  category    text not null check (category in ('art','photo')),
  medium      text,
  image_url   text not null,
  thumb_url   text not null,
  sort        int  not null default 0,
  published   boolean not null default true
);

-- ---------------------------------------------------------------------
-- Days Billy is unavailable (holidays, other commitments)
-- ---------------------------------------------------------------------
create table if not exists public.blocked_dates (
  day   date primary key,
  note  text
);

-- Public list of unavailable days for the booking calendar
-- (blocked days + days with a confirmed shoot). Reveals no client details.
create or replace function public.unavailable_dates()
returns setof date language sql stable security definer set search_path = public as $$
  select day from blocked_dates
  union
  select event_date from bookings where status in ('confirmed','shot')
$$;

-- ---------- migrations/20261129000002_security_rules.sql ----------
-- Row Level Security: who can read and change what
-- Part of the billyarts database. Applied in filename order. Safe to re-run.

-- =====================================================================
--  Row Level Security
-- =====================================================================
alter table public.admins        enable row level security;
alter table public.commissions   enable row level security;
alter table public.bookings      enable row level security;
alter table public.attachments   enable row level security;
alter table public.messages      enable row level security;
alter table public.works         enable row level security;
alter table public.blocked_dates enable row level security;

-- helper to (re)create policies idempotently
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public'
           and tablename in ('admins','commissions','bookings','attachments','messages','works','blocked_dates')
  loop execute format('drop policy %I on public.%I', r.policyname, r.tablename); end loop;
end $$;

-- admins: only admins can see the list
create policy admins_read on public.admins for select using (public.is_admin());

-- commissions & bookings: anyone may submit; clients see their own; Billy sees and edits all
create policy commissions_insert on public.commissions for insert to anon, authenticated
  with check (status = 'new' and quote_amount is null and deposit_paid = false and admin_notes is null);
create policy commissions_read on public.commissions for select
  using (public.is_admin() or lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy commissions_admin_update on public.commissions for update using (public.is_admin());
create policy commissions_admin_delete on public.commissions for delete using (public.is_admin());

create policy bookings_insert on public.bookings for insert to anon, authenticated
  with check (status = 'new' and quote_amount is null and deposit_paid = false and admin_notes is null);
create policy bookings_read on public.bookings for select
  using (public.is_admin() or lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy bookings_admin_update on public.bookings for update using (public.is_admin());
create policy bookings_admin_delete on public.bookings for delete using (public.is_admin());

-- attachments: clients can add reference photos to a new request; Billy adds progress
create policy attachments_insert_ref on public.attachments for insert to anon, authenticated
  with check (kind = 'reference' and bucket = 'references');
create policy attachments_insert_admin on public.attachments for insert with check (public.is_admin());
create policy attachments_read on public.attachments for select
  using (public.is_admin() or public.owns_request(request_type, request_id));
create policy attachments_admin_delete on public.attachments for delete using (public.is_admin());

-- messages: both sides of a request can read and write
create policy messages_read on public.messages for select
  using (public.is_admin() or public.owns_request(request_type, request_id));
create policy messages_client_insert on public.messages for insert
  with check (sender = 'client' and public.owns_request(request_type, request_id));
create policy messages_admin_insert on public.messages for insert
  with check (sender = 'billy' and public.is_admin());
create policy messages_admin_update on public.messages for update using (public.is_admin());

-- works: public sees published pieces; Billy manages
create policy works_read on public.works for select using (published or public.is_admin());
create policy works_admin_all on public.works for all using (public.is_admin()) with check (public.is_admin());

-- blocked dates: Billy only (the public sees them via unavailable_dates())
create policy blocked_admin_all on public.blocked_dates for all using (public.is_admin()) with check (public.is_admin());

grant execute on function public.unavailable_dates() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- migrations/20261129000003_storage.sql ----------
-- File storage buckets and their access rules
-- Part of the billyarts database. Applied in filename order. Safe to re-run.

-- =====================================================================
--  Storage buckets
--   references: client reference photos (private)
--   progress:   Billy's work-in-progress / final photos for a client (private)
--   gallery:    portfolio images on the home page (public)
-- =====================================================================
insert into storage.buckets (id, name, public) values
  ('references', 'references', false),
  ('progress',   'progress',   false),
  ('gallery',    'gallery',    true)
on conflict (id) do nothing;

drop policy if exists "refs upload"    on storage.objects;
drop policy if exists "refs read"      on storage.objects;
drop policy if exists "progress write" on storage.objects;
drop policy if exists "gallery write"  on storage.objects;
drop policy if exists "admin delete"   on storage.objects;

-- Paths look like: commission/<request-id>/<file>
create policy "refs upload" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'references');
create policy "refs read" on storage.objects for select
  using (bucket_id in ('references','progress') and (
    public.is_admin()
    or public.owns_request(split_part(name, '/', 1), nullif(split_part(name, '/', 2), '')::uuid)
  ));
create policy "progress write" on storage.objects for insert
  with check (bucket_id in ('progress','gallery') and public.is_admin());
create policy "gallery write" on storage.objects for update
  using (bucket_id = 'gallery' and public.is_admin());
create policy "admin delete" on storage.objects for delete
  using (public.is_admin());

-- ---------- migrations/20261130000001_pricing.sql ----------
-- Pricing: remember which package the client picked and the price-list
-- estimate at the time of the request, so Billy's quote can be pre-filled.
-- Part of the billyarts database. Applied in filename order. Safe to re-run.

alter table public.commissions add column if not exists estimate numeric(12,2);

alter table public.bookings add column if not exists package  text;
alter table public.bookings add column if not exists estimate numeric(12,2);

comment on column public.commissions.estimate is 'Price-list amount shown to the client when they submitted (KES). The real quote is quote_amount.';
comment on column public.bookings.package     is 'Package id from client/src/config/pricing.js, e.g. wedding-gold';
comment on column public.bookings.estimate    is 'Package + add-ons from the price list when submitted (KES). The real quote is quote_amount.';

-- ---------- seed.sql ----------
-- Starting data: the admin account and the initial gallery.
-- Change the admin email here if Billy uses a different one.

insert into public.admins (email) values ('billyjordan94@gmail.com')
on conflict do nothing;

-- Start the gallery with the pieces already on the site (only if empty)
insert into public.works (title, category, medium, image_url, thumb_url, sort)
select * from (values
  ('Laughter, in Graphite',            'art',   'Charcoal & graphite on paper',  '/images/art-portrait-framed.jpg', '/images/art-portrait-framed-sm.jpg', 1),
  ('Morning Light',                    'photo', 'Portrait photography',          '/images/photo-portrait-red.jpg',  '/images/photo-portrait-red-sm.jpg',  2),
  ('The Elder of the Plains',          'art',   'Graphite & pastel',             '/images/art-elephant.jpg',        '/images/art-elephant-sm.jpg',        3),
  ('Hands That Remember',              'photo', 'Event & cultural photography',  '/images/photo-heritage.jpg',      '/images/photo-heritage-sm.jpg',      4),
  ('Highland Ram',                     'art',   'Graphite & watercolour ground', '/images/art-ram.jpg',             '/images/art-ram-sm.jpg',             5),
  ('Colours of the Gathering',         'photo', 'Event photography',             '/images/photo-event-elder.jpg',   '/images/photo-event-elder-sm.jpg',   6),
  ('Delivered — A Portrait Comes Home','art',   'Commissioned portrait, framed', '/images/art-portrait-client.jpg', '/images/art-portrait-client-sm.jpg', 7),
  ('Standing Witness',                 'photo', 'Street & documentary',          '/images/photo-street-bw.jpg',     '/images/photo-street-bw-sm.jpg',     8),
  ('Burgundy Hour',                    'photo', 'Studio portrait',               '/images/photo-portrait-suit.jpg', '/images/photo-portrait-suit-sm.jpg', 9)
) as v(title, category, medium, image_url, thumb_url, sort)
where not exists (select 1 from public.works);
