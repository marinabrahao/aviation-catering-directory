-- Bem Cabin Solutions community reviews
-- Run this once in the Supabase SQL editor before running
-- scripts/migrate-notes-to-reviews.mjs.
--
-- The app intentionally allows anonymous/named crew comments from the
-- browser's anon key. For a production deployment, replace the insert policy
-- with authenticated access or an RPC.

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers(id) on delete cascade,
  author_name text not null default 'Anonymous Crew',
  comment text not null,
  rating smallint check (rating is null or rating between 1 and 5),
  created_at timestamptz not null default now()
);

create index if not exists reviews_supplier_id_created_at_idx
  on public.reviews (supplier_id, created_at desc);

-- Safety net for the one-time note import: re-running the migration cannot
-- create a second identical anonymous comment for the same supplier.
create unique index if not exists reviews_anonymous_comment_unique_idx
  on public.reviews (supplier_id, md5(comment))
  where author_name = 'Anonymous Crew';

grant usage on schema public to anon, authenticated;
grant select, insert on table public.reviews to anon, authenticated;

alter table public.reviews enable row level security;

drop policy if exists "Public read access for reviews" on public.reviews;
create policy "Public read access for reviews"
  on public.reviews
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Crew can add reviews" on public.reviews;
create policy "Crew can add reviews"
  on public.reviews
  for insert
  to anon, authenticated
  with check (true);
