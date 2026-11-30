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
