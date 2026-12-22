-- What travellers send from the main site: community stories, place reviews, festival suggestions
-- and "register interest" for an event. Everything starts as pending and is checked in Admin.
-- The public can read approved stories and reviews only, and never the sender's id or contact.
-- The main site has no service key, so its server (which checks the Clerk sign-in) writes through
-- submit_community_post(). Admin approves with the secret key, which moves the photo to storage.
-- Undo: 20261222_community_posts_down.sql

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('story', 'review', 'festival', 'event_interest')),
  author_id text not null,
  author_name text not null,
  contact text,
  subject text not null,
  subject_slug text,
  rating smallint check (rating between 1 and 5),
  body text not null,
  photo_data text,
  -- Lets Admin list posts without loading every picture.
  has_photo boolean generated always as (photo_data is not null or photo_url is not null) stored,
  photo_url text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by text
);

create index if not exists community_posts_public_idx
  on public.community_posts (kind, subject_slug, created_at desc) where status = 'approved';
create index if not exists community_posts_queue_idx
  on public.community_posts (status, created_at desc);
create index if not exists community_posts_author_idx
  on public.community_posts (author_id, created_at desc);

alter table public.community_posts enable row level security;
revoke all on table public.community_posts from anon, authenticated;
grant select (id, kind, author_name, subject, subject_slug, rating, body, photo_url, status, created_at)
  on public.community_posts to anon, authenticated;

drop policy if exists "Approved stories and reviews are public" on public.community_posts;
create policy "Approved stories and reviews are public" on public.community_posts
  for select to anon, authenticated
  using (status = 'approved' and kind in ('story', 'review'));

create or replace function public.submit_community_post(
  p_kind text,
  p_author_id text,
  p_author_name text,
  p_contact text,
  p_subject text,
  p_subject_slug text,
  p_rating integer,
  p_body text,
  p_photo text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if coalesce(trim(p_author_id), '') = '' or coalesce(trim(p_subject), '') = ''
     or coalesce(trim(p_body), '') = '' then
    raise exception 'missing_field';
  end if;
  -- About 600 KB of picture; the site sends a smaller JPEG.
  if p_photo is not null
     and (length(p_photo) > 800000 or p_photo !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$') then
    raise exception 'bad_photo';
  end if;
  if (select count(*) from public.community_posts
       where author_id = left(p_author_id, 80) and created_at > now() - interval '1 hour') >= 10
     or (select count(*) from public.community_posts
          where created_at > now() - interval '1 hour') >= 200 then
    raise exception 'too_many';
  end if;

  insert into public.community_posts
    (kind, author_id, author_name, contact, subject, subject_slug, rating, body, photo_data)
  values (
    p_kind,
    left(p_author_id, 80),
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
$$;

revoke all on function public.submit_community_post(text, text, text, text, text, text, integer, text, text) from public;
grant execute on function public.submit_community_post(text, text, text, text, text, text, integer, text, text) to anon, authenticated;

-- Approved photos. Only the secret key (Admin) can add files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community-photos', 'community-photos', true, 1048576, array['image/jpeg'])
on conflict (id) do nothing;
