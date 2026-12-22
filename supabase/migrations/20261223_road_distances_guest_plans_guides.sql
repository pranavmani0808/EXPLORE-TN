-- User review, December 2026. Three new tables; nothing existing is changed.

-- 1. Road distance from Chennai, measured once per place by the routing service. Server only.
create table if not exists public.road_distances (
  slug text primary key,
  latitude double precision not null,
  longitude double precision not null,
  km integer not null check (km >= 0),
  measured_at timestamptz not null default now()
);
alter table public.road_distances enable row level security;
revoke all on public.road_distances from anon, authenticated;
grant all on public.road_distances to service_role;

-- 2. Free plans used by a visitor who is not signed in, per day in India. Holds a keyed hash, never an address.
create table if not exists public.guest_plan_usage (
  visitor text not null,
  day date not null,
  plans integer not null default 1,
  primary key (visitor, day)
);
alter table public.guest_plan_usage enable row level security;
revoke all on public.guest_plan_usage from anon, authenticated;
grant all on public.guest_plan_usage to service_role;

create or replace function public.count_guest_plan(p_visitor text)
returns integer
language sql
security definer
set search_path = public
as $$
  insert into public.guest_plan_usage as u (visitor, day)
  values (p_visitor, (now() at time zone 'Asia/Kolkata')::date)
  on conflict (visitor, day) do update set plans = u.plans + 1
  returning u.plans;
$$;
revoke all on function public.count_guest_plan(text) from public, anon, authenticated;
grant execute on function public.count_guest_plan(text) to service_role;

-- 3. Guides. The menu shows them once three are approved. Approve by setting status in the dashboard.
create table if not exists public.guide_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 160),
  body text not null,
  author_name text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  published_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.guide_posts enable row level security;
revoke all on public.guide_posts from anon, authenticated;
grant select on public.guide_posts to anon, authenticated;
grant all on public.guide_posts to service_role;
drop policy if exists read_approved_guides on public.guide_posts;
create policy read_approved_guides on public.guide_posts for select using (status = 'approved');
