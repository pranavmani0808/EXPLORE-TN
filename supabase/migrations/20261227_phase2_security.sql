-- Phase 2 security. NOT applied. Apply only after the site code from this change is deployed,
-- and after checking that a signed-in post or signal report works (Supabase must trust Clerk).
--
-- The 8 functions anyone could call without signing in:
--   get_client_trip    keep    share link, needs the trip's random id
--   live_share_start   keep    guests can share; now rate limited
--   live_share_update  keep    needs the share's write token
--   live_share_stop    keep    needs the share's write token
--   live_share_get     keep    share link, needs the random id
--   network_summary    keep    public counts
--   submit_community_post  revoke  signed-in only
--   report_network         revoke  already refused without sign-in
begin;

-- 1. A post's author comes from the token. p_author_id stays in the signature but is ignored.
create or replace function public.submit_community_post(
  p_kind text, p_author_id text, p_author_name text, p_contact text, p_subject text,
  p_subject_slug text, p_rating integer, p_body text, p_photo text)
returns uuid language plpgsql security definer set search_path to 'public' as $function$
declare
  v_id uuid;
  v_author text := left(auth.jwt() ->> 'sub', 80);
begin
  if coalesce(v_author, '') = '' then
    raise exception 'sign_in_first';
  end if;
  if coalesce(trim(p_subject), '') = '' or coalesce(trim(p_body), '') = '' then
    raise exception 'missing_field';
  end if;
  -- About 600 KB of picture; the site sends a smaller JPEG.
  if p_photo is not null
     and (length(p_photo) > 800000 or p_photo !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$') then
    raise exception 'bad_photo';
  end if;
  if (select count(*) from public.community_posts
       where author_id = v_author and created_at > now() - interval '1 hour') >= 10
     or (select count(*) from public.community_posts
          where created_at > now() - interval '1 hour') >= 200 then
    raise exception 'too_many';
  end if;

  insert into public.community_posts
    (kind, author_id, author_name, contact, subject, subject_slug, rating, body, photo_data)
  values (
    p_kind, v_author,
    coalesce(left(nullif(trim(p_author_name), ''), 60), 'Traveller'),
    left(nullif(trim(p_contact), ''), 120),
    left(trim(p_subject), 120),
    left(nullif(trim(p_subject_slug), ''), 120),
    case when p_kind = 'review' then p_rating end,
    left(trim(p_body), 2000),
    case when p_kind = 'story' then p_photo end
  )
  returning id into v_id;
  return v_id;
end;
$function$;

revoke execute on function public.submit_community_post(text,text,text,text,text,text,integer,text,text) from public, anon;
grant execute on function public.submit_community_post(text,text,text,text,text,text,integer,text,text) to authenticated, service_role;
revoke execute on function public.report_network(text,text,text) from public, anon;
grant execute on function public.report_network(text,text,text) to authenticated, service_role;

-- 2. Rate limit on starting a live share: 10 an hour per network address, 300 an hour in all.
alter table public.live_location_shares add column if not exists creator_hash text;
create index if not exists live_location_shares_created_idx
  on public.live_location_shares (created_at, creator_hash);

create or replace function public.live_share_start(
  p_name text, p_destination text, p_dest_lat double precision, p_dest_lng double precision, p_mode text)
returns table(share_id uuid, write_token text)
language plpgsql security definer set search_path to 'public', 'extensions' as $function$
declare
  v_token text := encode(extensions.gen_random_bytes(24), 'hex');
  v_id uuid;
  v_headers json := nullif(current_setting('request.headers', true), '')::json;
  v_ip text := coalesce(v_headers ->> 'cf-connecting-ip',
                        trim(split_part(v_headers ->> 'x-forwarded-for', ',', 1)));
  v_hash text := encode(extensions.digest(coalesce(v_ip, 'unknown'), 'sha256'), 'hex');
begin
  -- Housekeeping: drop shares that ended or expired more than a day ago.
  delete from public.live_location_shares
   where coalesce(ended_at, expires_at) < now() - interval '1 day';

  if (select count(*) from public.live_location_shares
       where creator_hash = v_hash and created_at > now() - interval '1 hour') >= 10
     or (select count(*) from public.live_location_shares
          where created_at > now() - interval '1 hour') >= 300 then
    raise exception 'too_many';
  end if;

  insert into public.live_location_shares
    (write_token_hash, traveller_name, destination, dest_lat, dest_lng, mode, creator_hash)
  values (
    encode(extensions.digest(v_token, 'sha256'), 'hex'),
    left(nullif(trim(p_name), ''), 60),
    left(nullif(trim(p_destination), ''), 120),
    case when p_dest_lat between -90 and 90 then p_dest_lat end,
    case when p_dest_lng between -180 and 180 then p_dest_lng end,
    left(p_mode, 20),
    v_hash
  )
  returning id into v_id;

  return query select v_id, v_token;
end;
$function$;

-- 3. Saved trips: owners can change and delete their own, nobody else's.
drop policy if exists users_update_own_trips on public.saved_trips;
create policy users_update_own_trips on public.saved_trips for update to authenticated
  using ((auth.jwt() ->> 'sub') = user_id) with check ((auth.jwt() ->> 'sub') = user_id);
drop policy if exists users_delete_own_trips on public.saved_trips;
create policy users_delete_own_trips on public.saved_trips for delete to authenticated
  using ((auth.jwt() ->> 'sub') = user_id);

-- 4. Let sign-in move an older account row to its Clerk id, taking its records with it.
do $$
declare c record;
begin
  for c in
    select conrelid::regclass as tbl, conname, pg_get_constraintdef(oid) as def
      from pg_constraint
     where contype = 'f' and confrelid = 'public.users'::regclass
       and pg_get_constraintdef(oid) not like '%ON UPDATE%'
  loop
    execute format('alter table %s drop constraint %I, add constraint %I %s on update cascade',
                   c.tbl, c.conname, c.conname, c.def);
  end loop;
end $$;

commit;
