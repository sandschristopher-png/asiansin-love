-- =====================================================================
-- 20261231_01_ladies_only_and_city_alerts.sql
--
--   1. hangout_tables.ladies_only  optional host flag ("Ladies only")
--      exposed on public_board() and public_table() so guests see it
--      before requesting a seat.
--   2. public.city_alerts          email alert subscriptions per city
--      for visitors and members who want a heads-up when a meetup is
--      posted on a board. Server-only via service_role (RLS locked).
--
-- Safe to re-run. No existing rows or columns are dropped.
-- =====================================================================

begin;

-- 1. Optional Ladies only flag on meetups ---------------------------------------------------------------------
alter table public.hangout_tables
  add column if not exists ladies_only boolean not null default false;

-- Replace the 10-arg overload with the 11-arg version (default false so existing callers stay compatible).
drop function if exists public.create_hangout_table(uuid, text, text, boolean, text, date, text, text, text, text);

create or replace function public.create_hangout_table(
  p_host uuid,
  p_city text,
  p_place text,
  p_public_place_confirmed boolean,
  p_title text,
  p_event_date date,
  p_time_slot text,
  p_group_size text,
  p_intent_tag text,
  p_note text,
  p_ladies_only boolean default false
)
returns public.hangout_tables
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today date;
  v_bounds record;
  v_row public.hangout_tables;
  v_home_city text;
  v_local_pass boolean := false;
  v_active integer;
begin
  perform pg_advisory_xact_lock(hashtext('tables:' || p_host::text));

  select city into v_home_city from public.intro_cards where user_id = p_host and moderation_status = 'active';
  if v_home_city is null then
    raise exception 'INTRO_CARD_REQUIRED' using errcode = 'P0001';
  end if;

  if to_regprocedure('public.has_local_pass(uuid)') is not null then
    execute 'select public.has_local_pass($1)' into v_local_pass using p_host;
  end if;

  if public.city_time_zone(p_city) is null then
    raise exception 'TABLE_BAD_CITY' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(p_place, ''))) not between 3 and 60 then
    raise exception 'TABLE_BAD_PLACE' using errcode = 'P0001';
  end if;
  if not coalesce(p_public_place_confirmed, false) then
    raise exception 'TABLE_PLACE_NOT_CONFIRMED' using errcode = 'P0001';
  end if;
  if p_city <> v_home_city and not coalesce(v_local_pass, false) then
    raise exception 'TABLE_HOME_CITY_ONLY' using errcode = 'P0001';
  end if;

  v_today := (now() at time zone public.city_time_zone(p_city))::date;
  if p_event_date < v_today or p_event_date > v_today + 13 then
    raise exception 'TABLE_BAD_DATE' using errcode = 'P0001';
  end if;

  select * into v_bounds from public.slot_bounds(p_event_date, p_time_slot, p_city);
  if v_bounds.ends_at <= now() then
    raise exception 'TABLE_SLOT_PASSED' using errcode = 'P0001';
  end if;

  select count(*) into v_active from public.hangout_tables
   where host_id = p_host and status in ('open', 'full') and ends_at > now();
  if v_active >= (case when coalesce(v_local_pass, false) then 3 else 1 end) then
    raise exception 'ONE_ACTIVE_TABLE' using errcode = 'P0001';
  end if;

  insert into public.hangout_tables (
    code, host_id, city, place, public_place_confirmed, title, event_date, time_slot, starts_at, ends_at,
    group_size, seats_total, intent_tag, note, ladies_only
  ) values (
    public.new_table_code(p_city), p_host, p_city, btrim(p_place), true, btrim(p_title), p_event_date,
    p_time_slot, v_bounds.starts_at, v_bounds.ends_at, p_group_size, public.seats_for_group(p_group_size),
    p_intent_tag, nullif(btrim(coalesce(p_note, '')), ''), coalesce(p_ladies_only, false)
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.create_hangout_table(uuid, text, text, boolean, text, date, text, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.create_hangout_table(uuid, text, text, boolean, text, date, text, text, text, text, boolean) to service_role;

-- Update public_board() and public_table() to include ladies_only.
drop function if exists public.public_board(text, integer);
drop function if exists public.public_table(uuid);

create or replace function public.public_board(p_city text default null, p_limit integer default 60)
returns table (
  id uuid, code text, city text, title text, event_date date, time_slot text, starts_at timestamptz, ends_at timestamptz,
  group_size text, seats_total integer, seats_taken integer, intent_tag text, status text,
  place text,
  host_first_name text, host_met_irl integer, ladies_only boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select t.id, t.code, t.city, t.title, t.event_date, t.time_slot, t.starts_at, t.ends_at,
         t.group_size, t.seats_total,
         1 + (select count(*)::integer from public.seat_requests r where r.table_id = t.id and r.status = 'approved'),
         t.intent_tag, t.status,
         t.place,
         split_part(btrim(coalesce(c.display_name, 'Host')), ' ', 1),
         coalesce(m.met_irl_count, 0),
         t.ladies_only
    from public.hangout_tables t
    left join public.intro_cards c on c.user_id = t.host_id
    left join public.member_trust m on m.user_id = t.host_id
   where t.status in ('open', 'full')
     and t.ends_at > now()
     and (p_city is null or t.city = p_city)
   order by t.starts_at asc, t.created_at asc
   limit greatest(1, least(coalesce(p_limit, 60), 200));
$$;

create or replace function public.public_table(p_id uuid)
returns table (
  id uuid, code text, city text, title text, event_date date, time_slot text, starts_at timestamptz, ends_at timestamptz,
  group_size text, seats_total integer, seats_taken integer, intent_tag text, status text,
  place text,
  host_first_name text, host_met_irl integer, ladies_only boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select t.id, t.code, t.city, t.title, t.event_date, t.time_slot, t.starts_at, t.ends_at,
         t.group_size, t.seats_total,
         1 + (select count(*)::integer from public.seat_requests r where r.table_id = t.id and r.status = 'approved'),
         t.intent_tag, t.status,
         t.place,
         split_part(btrim(coalesce(c.display_name, 'Host')), ' ', 1),
         coalesce(m.met_irl_count, 0),
         t.ladies_only
    from public.hangout_tables t
    left join public.intro_cards c on c.user_id = t.host_id
    left join public.member_trust m on m.user_id = t.host_id
   where t.id = p_id and t.status in ('open', 'full') and t.ends_at > now();
$$;

revoke all on function public.public_board(text, integer) from public;
revoke all on function public.public_table(uuid) from public;
grant execute on function public.public_board(text, integer) to anon, authenticated, service_role;
grant execute on function public.public_table(uuid) to anon, authenticated, service_role;

-- 2. Per-city meetup alert subscriptions (server-only via service_role) ----------------------------------------
create table if not exists public.city_alerts (
  id uuid primary key default gen_random_uuid(),
  city text not null check (city in ('cebu-city', 'manila', 'phnom-penh', 'bangkok')),
  email text not null check (char_length(email) between 5 and 254),
  user_id uuid references auth.users(id) on delete set null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  last_sent_at timestamptz,
  unique (city, email)
);

create index if not exists idx_city_alerts_active_city
  on public.city_alerts (city)
  where active;

alter table public.city_alerts enable row level security;
revoke all on public.city_alerts from public, anon, authenticated;
grant all on public.city_alerts to service_role;

commit;
