-- Applied to the live database on 2026-12-23. private member checks and the age gap setting. Adds only. Nothing on the site changes when this runs.
-- Safe to run again. No table, column or row is dropped, and no existing check is switched on for members.
begin;

-- 1. Latest birth year we accept. 2007 during 2026, 2008 from Jan 1, 2027. Everyone in that year is already 18.
create or replace function public.latest_birth_year()
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
  select extract(year from now())::integer - 19;
$$;

-- 2. Private facts about a member. Server only: no policy and no grant for anon or authenticated.
create table if not exists public.member_checks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  birth_year integer check (birth_year is null or birth_year between 1900 and 2100),
  geo_city text check (geo_city is null or geo_city in ('cebu-city', 'manila', 'phnom-penh', 'bangkok')),
  geo_verified_at timestamptz,
  geo_flag text check (geo_flag is null or char_length(geo_flag) <= 40),
  paused_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint member_checks_geo_pair check ((geo_city is null) = (geo_verified_at is null))
);

comment on table public.member_checks is
  'Private. Never send birth_year, geo_* or paused_until to a browser. Show an age range such as "18 to 29" instead.';

alter table public.member_checks enable row level security;
revoke all on table public.member_checks from public, anon, authenticated;
grant select, insert, update, delete on table public.member_checks to service_role;

-- 3. Largest age difference between the host and a guest. Existing meetups get 20.
alter table public.hangout_tables
  add column if not exists max_age_gap integer not null default 20;
alter table public.hangout_tables drop constraint if exists hangout_tables_max_age_gap_check;
alter table public.hangout_tables add constraint hangout_tables_max_age_gap_check check (max_age_gap in (10, 20));

-- 4. Copy real birth years only. Skips the 2000-01-01 placeholder, anyone under 18 and anyone past the limit above.
insert into public.member_checks (user_id, birth_year)
select p.id, extract(year from p.birthdate)::integer
  from public.profiles p
 where p.birthdate is not null
   and p.birthdate <> date '2000-01-01'
   and p.birthdate <= (current_date - interval '18 years')::date
   and extract(year from p.birthdate)::integer between 1900 and public.latest_birth_year()
on conflict (user_id) do update
  set birth_year = excluded.birth_year, updated_at = now()
  where public.member_checks.birth_year is null;

-- 5. Log text the filter refused. p_clear = true only for an unambiguous ask for money or sex, never for a guess.
--    One clear ask is logged. A second within 30 days pauses the member for 24 hours. Trust scores never change here.
--    A new flag never shortens a longer pause that staff set by hand.
create or replace function public.record_text_flag(
  p_user uuid,
  p_surface text,
  p_category text,
  p_terms text[],
  p_sample text,
  p_clear boolean default false
)
returns timestamptz
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_clear integer;
  v_until timestamptz;
begin
  perform pg_advisory_xact_lock(hashtext('textflag:' || p_user::text));

  insert into public.moderation_logs (user_id, deduction, action, categories, flagged_phrases, content_sample)
  values (
    p_user,
    0,
    case when coalesce(p_clear, false) then 'text_blocked_clear' else 'text_blocked' end,
    array[coalesce(p_category, 'other'), 'surface:' || coalesce(p_surface, 'unknown')],
    coalesce(p_terms, '{}'),
    left(p_sample, 120)
  );

  if coalesce(p_clear, false) then
    select count(*) into v_clear
      from public.moderation_logs
     where user_id = p_user and action = 'text_blocked_clear' and created_at > now() - interval '30 days';
    if v_clear >= 2 then
      insert into public.member_checks (user_id, paused_until)
      values (p_user, now() + interval '24 hours')
      on conflict (user_id) do update
        set paused_until = greatest(coalesce(public.member_checks.paused_until, now()), excluded.paused_until),
            updated_at = now();
    end if;
  end if;

  select paused_until into v_until from public.member_checks where user_id = p_user;
  return v_until;
end;
$$;

-- Only the site's server may call these.
revoke all on function public.latest_birth_year() from public, anon, authenticated;
revoke all on function public.record_text_flag(uuid, text, text, text[], text, boolean) from public, anon, authenticated;
grant execute on function public.latest_birth_year() to service_role;
grant execute on function public.record_text_flag(uuid, text, text, text[], text, boolean) to service_role;

commit;
