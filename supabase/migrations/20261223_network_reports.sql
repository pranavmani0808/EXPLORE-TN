-- Visitors say how each SIM worked in a town. One report per person, town and SIM; sending again
-- replaces the old one. Nobody reads the table directly: the public gets counts only, never who
-- reported. The sender is the Clerk user id in the checked session token, so it cannot be faked.
-- Undo: 20261223_network_reports_down.sql

create table if not exists public.network_reports (
  town text not null check (town ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(town) <= 80),
  operator text not null check (operator in ('jio', 'airtel', 'vi', 'bsnl')),
  author_id text not null,
  signal text not null check (signal in ('good', 'weak', 'none')),
  reported_at timestamptz not null default now(),
  primary key (town, operator, author_id)
);

create index if not exists network_reports_author_idx
  on public.network_reports (author_id, reported_at desc);

alter table public.network_reports enable row level security;
revoke all on table public.network_reports from anon, authenticated;

create or replace function public.report_network(p_town text, p_operator text, p_signal text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_author text := auth.jwt() ->> 'sub';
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
$$;

-- Only the last six months: networks change.
create or replace function public.network_summary(p_town text)
returns table (operator text, good bigint, weak bigint, "none" bigint, latest timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select r.operator,
         count(*) filter (where r.signal = 'good'),
         count(*) filter (where r.signal = 'weak'),
         count(*) filter (where r.signal = 'none'),
         max(r.reported_at)
    from public.network_reports r
   where r.town = p_town and r.reported_at > now() - interval '6 months'
   group by r.operator;
$$;

revoke all on function public.report_network(text, text, text) from public;
revoke all on function public.network_summary(text) from public;
grant execute on function public.report_network(text, text, text) to anon, authenticated;
grant execute on function public.network_summary(text) to anon, authenticated;
