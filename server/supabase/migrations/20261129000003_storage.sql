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
