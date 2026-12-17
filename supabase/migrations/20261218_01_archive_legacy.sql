-- =====================================================================
-- 20261218_01_archive_legacy.sql        (meetin.asia: Weekly Board + Table Pass)
--
-- *****************************************************************************************************************
-- RUN AFTER DEPLOY. Do NOT run this before the Weekly Board release is live on meetin.asia (and therefore in the
-- Android app, which loads the live site). The old site reads these tables; archiving them first would break it.
-- Run order: 20261218_03 ... 20261218_11 (any time, safe alongside the old site), deploy, THEN this file.
-- The "01" prefix only groups it with this release; it is deliberately the last one to run.
-- *****************************************************************************************************************
--
-- What it does (no drops, no data loss, safe to re-run):
--   1. Creates schema `legacy`, closed to anon and authenticated.
--   2. Moves the retired feature tables into it: sparks (swipe / daily Spark quota / "likes you"), moments,
--      moment_likes, moment_reports (open photo feed). Data, indexes, RLS policies and constraints move with them.
--   3. Takes them out of the supabase_realtime publication.
--   4. Leaves a PRIVATE compatibility view under each old public name (no anon / authenticated grant), so any
--      SECURITY DEFINER function that still names public.sparks or public.moments (for example delete_user_account,
--      which is not in this repo's migrations) keeps working. Drop a view only after its readers are rewritten.
--
-- Foreign keys that point INTO the moved tables (checked against supabase/migrations; re-listed at run time by the
-- NOTICE block below). A foreign key follows the table across schemas, so none of these errors:
--   public.messages.moment_id        -> moments(id)  on delete set null   (stays valid, now references legacy.moments)
--   public.sparks.moment_id          -> moments(id)  on delete set null   (both tables move together)
--   public.moment_likes.moment_id    -> moments(id)  on delete cascade    (both move)
--   public.moment_reports.moment_id  -> moments(id)  on delete cascade    (both move)
-- Foreign keys FROM the moved tables to auth.users / public.profiles keep cascading on account deletion.
--
-- SQL-language and plpgsql functions that name public.sparks / public.moments (create_moment, toggle_moment_like,
-- spark allowance helpers) are only called by archived routes; the compatibility views keep them resolvable.
-- =====================================================================

begin;

create schema if not exists legacy;
revoke all on schema legacy from public, anon, authenticated;
grant usage on schema legacy to service_role;

-- 1. Report every foreign key that points at a table about to move (for the run log).
do $$
declare
  r record;
begin
  for r in
    select c.conname, c.conrelid::regclass as from_table, c.confrelid::regclass as to_table
      from pg_constraint c
     where c.contype = 'f'
       and c.confrelid in (
         select oid from pg_class
          where relnamespace = 'public'::regnamespace
            and relname in ('sparks', 'moments', 'moment_likes', 'moment_reports')
            and relkind = 'r'
       )
  loop
    raise notice 'FK % on % references % (kept, follows the table)', r.conname, r.from_table, r.to_table;
  end loop;
end $$;

-- 2. Move the tables (skips any that are already archived or never existed).
do $$
declare
  t text;
begin
  foreach t in array array['moment_likes', 'moment_reports', 'moments', 'sparks'] loop
    if exists (select 1 from pg_class where relnamespace = 'public'::regnamespace and relname = t and relkind = 'r') then
      if exists (
        select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
      ) then
        execute format('alter publication supabase_realtime drop table public.%I', t);
      end if;
      execute format('alter table public.%I set schema legacy', t);
      execute format('revoke all on legacy.%I from anon, authenticated', t);
      raise notice 'Archived public.% to legacy.%', t, t;
    end if;
  end loop;
end $$;

-- 3. Private compatibility views (owner privileges; no client role can read them).
do $$
declare
  t text;
begin
  foreach t in array array['moment_likes', 'moment_reports', 'moments', 'sparks'] loop
    if exists (select 1 from pg_class where relnamespace = 'legacy'::regnamespace and relname = t and relkind = 'r')
       and not exists (select 1 from pg_class where relnamespace = 'public'::regnamespace and relname = t) then
      execute format('create view public.%I as select * from legacy.%I', t, t);
      execute format('revoke all on public.%I from public, anon, authenticated', t);
      execute format('comment on view public.%I is %L', t,
        'Private compatibility view for archived legacy.' || t || ' (20261218_01). Not exposed to clients.');
    end if;
  end loop;
end $$;

-- 4. Functions that still mention the archived tables (for the run log; they keep working through the views).
do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as fn
      from pg_proc p
     where p.pronamespace = 'public'::regnamespace
       and p.prosrc ~* '\m(public\.)?(sparks|moments|moment_likes|moment_reports)\M'
  loop
    raise notice 'Function % still names an archived table (served by the compatibility view)', r.fn;
  end loop;
end $$;

commit;
