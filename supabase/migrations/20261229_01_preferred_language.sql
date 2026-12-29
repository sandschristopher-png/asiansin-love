-- Applied to the live database on 2026-12-29. The language a member picked on the site, so it follows them to another device.
-- Adds one empty column. null = has not chosen, so the site may still offer Khmer or Thai once.
-- Written by POST /api/language. The site works without it: the choice is then kept on that browser only.
-- Replaces 20261112_preferred_language.sql, which never ran on the live database. Safe to run again.
begin;

alter table public.profiles add column if not exists preferred_language text;
alter table public.profiles alter column preferred_language drop default;
alter table public.profiles alter column preferred_language drop not null;
alter table public.profiles drop constraint if exists profiles_preferred_language_check;
alter table public.profiles
  add constraint profiles_preferred_language_check check (preferred_language in ('en', 'km', 'th'));

commit;

notify pgrst, 'reload schema';

-- Rollback (manual):
--   alter table public.profiles drop column if exists preferred_language;
