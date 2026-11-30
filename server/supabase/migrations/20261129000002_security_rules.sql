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
