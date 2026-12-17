-- Live location sharing from the /drive page: the driver gets a link (/follow/<id>) that family can
-- open to see where they are, their destination and ETA. Nobody reads or writes the table directly;
-- everything goes through the functions below. The driver's browser holds a random write token, and
-- only its SHA-256 hash is stored, so the link that family receive cannot move the car.

create table if not exists public.live_location_shares (
  id uuid primary key default gen_random_uuid(),
  write_token_hash text not null,
  traveller_name text,
  destination text,
  dest_lat double precision,
  dest_lng double precision,
  mode text,
  lat double precision,
  lng double precision,
  heading real,
  speed real,
  accuracy real,
  remaining_m integer,
  eta_at timestamptz,
  updated_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '12 hours',
  ended_at timestamptz
);

alter table public.live_location_shares enable row level security;
revoke all on table public.live_location_shares from anon, authenticated;

create or replace function public.live_share_start(
  p_name text,
  p_destination text,
  p_dest_lat double precision,
  p_dest_lng double precision,
  p_mode text
) returns table (share_id uuid, write_token text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_token text := encode(extensions.gen_random_bytes(24), 'hex');
  v_id uuid;
begin
  -- Housekeeping: drop shares that ended or expired more than a day ago.
  delete from public.live_location_shares
   where coalesce(ended_at, expires_at) < now() - interval '1 day';

  insert into public.live_location_shares
    (write_token_hash, traveller_name, destination, dest_lat, dest_lng, mode)
  values (
    encode(extensions.digest(v_token, 'sha256'), 'hex'),
    left(nullif(trim(p_name), ''), 60),
    left(nullif(trim(p_destination), ''), 120),
    case when p_dest_lat between -90 and 90 then p_dest_lat end,
    case when p_dest_lng between -180 and 180 then p_dest_lng end,
    left(p_mode, 20)
  )
  returning id into v_id;

  return query select v_id, v_token;
end;
$$;

create or replace function public.live_share_update(
  p_id uuid,
  p_token text,
  p_lat double precision,
  p_lng double precision,
  p_heading real,
  p_speed real,
  p_accuracy real,
  p_remaining_m integer,
  p_eta_at timestamptz
) returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if p_lat is null or p_lng is null or abs(p_lat) > 90 or abs(p_lng) > 180 then
    return false;
  end if;
  update public.live_location_shares
     set lat = p_lat, lng = p_lng, heading = p_heading, speed = p_speed, accuracy = p_accuracy,
         remaining_m = p_remaining_m, eta_at = p_eta_at, updated_at = now()
   where id = p_id
     and write_token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
     and ended_at is null
     and expires_at > now();
  return found;
end;
$$;

create or replace function public.live_share_stop(p_id uuid, p_token text) returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  update public.live_location_shares
     set ended_at = now()
   where id = p_id
     and write_token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
     and ended_at is null;
  return found;
end;
$$;

-- What the family link shows. Never returns the token hash.
create or replace function public.live_share_get(p_id uuid)
returns table (
  traveller_name text,
  destination text,
  dest_lat double precision,
  dest_lng double precision,
  mode text,
  lat double precision,
  lng double precision,
  heading real,
  speed real,
  accuracy real,
  remaining_m integer,
  eta_at timestamptz,
  updated_at timestamptz,
  expires_at timestamptz,
  ended_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select traveller_name, destination, dest_lat, dest_lng, mode, lat, lng, heading, speed, accuracy,
         remaining_m, eta_at, updated_at, expires_at, ended_at
    from public.live_location_shares
   where id = p_id;
$$;

revoke all on function public.live_share_start(text, text, double precision, double precision, text) from public;
revoke all on function public.live_share_update(uuid, text, double precision, double precision, real, real, real, integer, timestamptz) from public;
revoke all on function public.live_share_stop(uuid, text) from public;
revoke all on function public.live_share_get(uuid) from public;
grant execute on function public.live_share_start(text, text, double precision, double precision, text) to anon, authenticated;
grant execute on function public.live_share_update(uuid, text, double precision, double precision, real, real, real, integer, timestamptz) to anon, authenticated;
grant execute on function public.live_share_stop(uuid, text) to anon, authenticated;
grant execute on function public.live_share_get(uuid) to anon, authenticated;
