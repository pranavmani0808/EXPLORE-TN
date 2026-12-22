-- User review, December 2026. Two new tables; nothing existing is changed.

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
