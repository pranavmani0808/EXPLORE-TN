-- Undo 20261222_community_posts.sql. This deletes every post. Empty the community-photos bucket in
-- the Supabase dashboard first if it should go too.
drop function if exists public.submit_community_post(text, text, text, text, text, text, integer, text, text);
drop table if exists public.community_posts;
