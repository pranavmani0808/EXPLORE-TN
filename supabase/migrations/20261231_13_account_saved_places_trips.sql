-- Saved places and planner trips follow the account to every device.
-- Adds one table and two columns. Changes and deletes no existing rows.
-- Applied to the live database on 2026-12-27.
begin;

-- 1. Saved places: one row per user and place. `item` is what the site shows on the Saved page.
create table if not exists public.saved_places (
  user_id    text        not null references public.users(id) on update cascade on delete cascade,
  place_key  text        not null,
  item       jsonb       not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, place_key)
);

alter table public.saved_places enable row level security;

drop policy if exists users_manage_own_saved_places on public.saved_places;
create policy users_manage_own_saved_places on public.saved_places
  for all to authenticated
  using (((select auth.jwt()) ->> 'sub'::text) = user_id)
  with check (((select auth.jwt()) ->> 'sub'::text) = user_id);

revoke all on public.saved_places from anon, authenticated;
grant select, insert, update, delete on public.saved_places to authenticated;

-- 2. Saved trips: the site's trip ids are text ("trip-1766...") and its plan has fields this table
-- never had, so every save was refused. Keep the whole plan, and its id, next to the old columns.
alter table public.saved_trips
  add column if not exists plan_id text,
  add column if not exists plan jsonb;
create unique index if not exists saved_trips_user_plan_uidx on public.saved_trips (user_id, plan_id);

-- The owner-only policies from 20261229 stay. Signed-out visitors need no access at all.
revoke all on public.saved_trips from anon, authenticated;
grant select, insert, update, delete on public.saved_trips to authenticated;

commit;
