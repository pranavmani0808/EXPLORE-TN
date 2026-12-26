-- Phase B (Step 5): Rewrite legacy / Clerk user IDs to Supabase Auth UUIDs across all user-ID tables.
-- Prerequisite: create the matching Supabase Auth user(s) first (e.g. via scripts/create-supabase-users-from-clerk.mjs)
-- so auth.users contains each email listed below.
-- DO NOT APPLY automatically: review and apply only after explicit approval.
begin;

do $$
declare
  rec record;
  v_new_id text;
  v_has_target boolean;
begin
  -- Mapping of every non-Supabase ID observed in backups/phase-b-2026-12-26/ (Clerk + legacy UUIDs).
  for rec in
    select * from (values
      ('user_3NEGxsH9TZDZlg9sC3khNacBS8P', 'pranavviper7@gmail.com'),
      ('c188dd94-5a90-4468-be44-37fcd377823c', 'pranavviper7@gmail.com')
    ) as m(old_id, email)
  loop
    select u.id::text into v_new_id
      from auth.users u
     where lower(u.email) = lower(rec.email)
     limit 1;

    if v_new_id is null then
      raise notice 'Skipping % (%): no matching row in auth.users yet', rec.old_id, rec.email;
      continue;
    end if;

    if v_new_id = rec.old_id then
      continue;
    end if;

    select exists(select 1 from public.users where id = v_new_id) into v_has_target;

    if exists(select 1 from public.users where id = rec.old_id) then
      if not v_has_target then
        -- Updates public.users(id) and cascades automatically across the 7 FK tables.
        update public.users set id = v_new_id, updated_at = now() where id = rec.old_id;
      else
        update public.saved_trips set user_id = v_new_id where user_id = rec.old_id;
        update public.place_suggestions set user_id = v_new_id where user_id = rec.old_id;
        update public.user_reviews set user_id = v_new_id where user_id = rec.old_id;
        update public.user_queries set user_id = v_new_id where user_id = rec.old_id;
        update public.user_district_visits set user_id = v_new_id where user_id = rec.old_id;
        if not exists(select 1 from public.user_profiles where user_id = v_new_id) then
          update public.user_profiles set user_id = v_new_id where user_id = rec.old_id;
        else
          delete from public.user_profiles where user_id = rec.old_id;
        end if;
        if not exists(select 1 from public.user_stats where user_id = v_new_id) then
          update public.user_stats set user_id = v_new_id where user_id = rec.old_id;
        else
          delete from public.user_stats where user_id = rec.old_id;
        end if;
        delete from public.users where id = rec.old_id;
      end if;
    end if;

    -- Non-FK user-ID text columns
    update public.community_posts set author_id = v_new_id where author_id = rec.old_id;
    update public.network_reports set author_id = v_new_id where author_id = rec.old_id;
    update public.client_trips set created_by = v_new_id where created_by = rec.old_id;
    update public.audit_logs set actor_id = v_new_id where actor_id = rec.old_id;
    update public.audit_logs set entity_id = v_new_id where entity_type = 'user' and entity_id = rec.old_id;
  end loop;
end $$;

commit;
