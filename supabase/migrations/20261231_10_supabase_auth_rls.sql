-- Phase B (Step 4): Switch all RLS policies and SECURITY DEFINER functions
-- from Clerk's auth.jwt()->>'sub' to native Supabase Auth (select auth.uid())::text.
-- DO NOT APPLY automatically: review and apply only after explicit approval.
begin;

-- 1. saved_trips (owned by user_id)
drop policy if exists users_read_own_trips on public.saved_trips;
create policy users_read_own_trips on public.saved_trips
  for select to authenticated
  using ((select auth.uid())::text = user_id);

drop policy if exists users_insert_own_trips on public.saved_trips;
create policy users_insert_own_trips on public.saved_trips
  for insert to authenticated
  with check ((select auth.uid())::text = user_id);

drop policy if exists users_update_own_trips on public.saved_trips;
create policy users_update_own_trips on public.saved_trips
  for update to authenticated
  using ((select auth.uid())::text = user_id)
  with check ((select auth.uid())::text = user_id);

drop policy if exists users_delete_own_trips on public.saved_trips;
create policy users_delete_own_trips on public.saved_trips
  for delete to authenticated
  using ((select auth.uid())::text = user_id);

-- 2. user_profiles (owned by user_id)
drop policy if exists users_read_own_profile on public.user_profiles;
create policy users_read_own_profile on public.user_profiles
  for select to authenticated
  using ((select auth.uid())::text = user_id);

-- 3. user_reviews (owned by user_id)
drop policy if exists users_read_own_reviews on public.user_reviews;
create policy users_read_own_reviews on public.user_reviews
  for select to authenticated
  using ((select auth.uid())::text = user_id);

drop policy if exists users_insert_own_reviews on public.user_reviews;
create policy users_insert_own_reviews on public.user_reviews
  for insert to authenticated
  with check ((select auth.uid())::text = user_id);

-- 4. user_stats (owned by user_id)
drop policy if exists users_read_own_stats on public.user_stats;
create policy users_read_own_stats on public.user_stats
  for select to authenticated
  using ((select auth.uid())::text = user_id);

-- 5. users (self-read)
drop policy if exists users_read_own on public.users;
create policy users_read_own on public.users
  for select to authenticated
  using ((select auth.uid())::text = id);

-- 6. SECURITY DEFINER RPC functions using auth.uid()::text instead of auth.jwt()->>'sub'
create or replace function public.report_network(p_town text, p_operator text, p_signal text)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_author text := auth.uid()::text;
begin
  if coalesce(v_author, '') = '' then
    raise exception 'sign_in_first';
  end if;
  if (select count(*) from public.network_reports
       where author_id = v_author and reported_at > now() - interval '1 hour') >= 20 then
    raise exception 'too_many';
  end if;
  insert into public.network_reports (town, operator, author_id, signal)
  values (p_town, p_operator, v_author, p_signal)
  on conflict (town, operator, author_id)
  do update set signal = excluded.signal, reported_at = now();
end;
$function$;

create or replace function public.submit_community_post(
  p_kind text, p_author_id text, p_author_name text, p_contact text, p_subject text,
  p_subject_slug text, p_rating integer, p_body text, p_photo text)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_id uuid;
  v_author text := left(auth.uid()::text, 80);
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

commit;
