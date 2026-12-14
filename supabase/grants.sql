-- Run this once in the Supabase SQL editor if the directory shows:
--   permission denied for table suppliers
--
-- The browser client uses the public anon key, so the anon role needs
-- table-level privileges even when Row Level Security is disabled.

grant usage on schema public to anon;
grant select on table public.suppliers to anon;

-- If RLS is enabled, make the directory readable by the community:
drop policy if exists "Public read access for suppliers" on public.suppliers;
create policy "Public read access for suppliers"
  on public.suppliers
  for select
  to anon
  using (true);

-- The Add / Edit forms write to the same table.
-- These grants allow public contributions from the anon key. For a
-- production deployment, replace them with authenticated policies or an RPC.
grant insert, update on table public.suppliers to anon;

drop policy if exists "Public insert access for suppliers" on public.suppliers;
create policy "Public insert access for suppliers"
  on public.suppliers
  for insert
  to anon
  with check (true);

drop policy if exists "Public update access for suppliers" on public.suppliers;
create policy "Public update access for suppliers"
  on public.suppliers
  for update
  to anon
  using (true)
  with check (true);
