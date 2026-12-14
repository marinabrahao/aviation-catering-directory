-- Bem Cabin Solutions GDPR / listing-request support
-- Run this once in the Supabase SQL editor before using the claim/removal flow.

alter table public.supplier_updates
  add column if not exists request_type text,
  add column if not exists business_email text,
  add column if not exists message text,
  add column if not exists supplier_name text;

alter table public.supplier_updates
  alter column status set default 'pending';

grant usage on schema public to anon, authenticated;
grant insert on table public.supplier_updates to anon, authenticated;

alter table public.supplier_updates enable row level security;

drop policy if exists "Public insert for listing requests" on public.supplier_updates;
create policy "Public insert for listing requests"
  on public.supplier_updates
  for insert
  to anon, authenticated
  with check (true);

-- No public SELECT policy: listing requests are private operational data.
-- Review them with the service role or the Supabase dashboard.

-- The sanitizer writes are intentionally not granted to anon. Run
-- supabase/sanitize-directory.generated.sql in this editor, or add a
-- SUPABASE_SERVICE_ROLE_KEY to .env.local for scripts/sanitize-directory.mjs.
