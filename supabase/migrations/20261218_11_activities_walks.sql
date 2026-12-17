-- =====================================================================
-- 20261218_11_activities_walks.sql      (meetin.asia: Weekly Board + Table Pass)
--
--   Renames the fourth board chip "Coworking & walks" (coworking_walks) to "Activities & walks" (activities_walks)
--   for intro_cards.looking_for and hangout_tables.intent_tag.
--
--   20261218_03 and 20261218_04 already create the new value, so on a fresh database this file changes nothing.
--   It only matters where an earlier copy of 03/04 already ran: it drops the old check constraints, rewrites stored
--   values, and adds the new checks.
--
-- SAFE BEFORE CUTOVER: touches only the new board tables. Safe to re-run. Run after 20261218_04.
-- =====================================================================

begin;

do $$
declare
  r record;
begin
  for r in
    select conrelid::regclass as tbl, conname
      from pg_constraint
     where contype = 'c'
       and conrelid in ('public.intro_cards'::regclass, 'public.hangout_tables'::regclass)
       and pg_get_constraintdef(oid) like '%coworking_walks%'
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;
end;
$$;

update public.intro_cards
   set looking_for = array_replace(looking_for, 'coworking_walks', 'activities_walks')
 where 'coworking_walks' = any (looking_for);

update public.hangout_tables
   set intent_tag = 'activities_walks'
 where intent_tag = 'coworking_walks';

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.intro_cards'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%activities_walks%'
  ) then
    alter table public.intro_cards add constraint intro_cards_looking_for_check check (
      cardinality(looking_for) between 1 and 2
      and looking_for <@ array['coffee_hangouts', 'friends_locals', 'new_in_town', 'activities_walks']::text[]
    );
  end if;
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.hangout_tables'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%activities_walks%'
  ) then
    alter table public.hangout_tables add constraint hangout_tables_intent_tag_check
      check (intent_tag in ('coffee_hangouts', 'friends_locals', 'new_in_town', 'activities_walks'));
  end if;
end;
$$;

commit;
