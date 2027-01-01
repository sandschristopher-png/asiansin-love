-- =====================================================================
-- 20270101_01_local_pass_perks.sql
--
--   1. hangout_tables.is_private   Local Pass unlisted invite-only meetups.
--      Hidden from public_board() and board_counts(), accessible via direct
--      /meetups/<id> link through public_table(). Server enforces Local Pass.
--   2. city_alerts.district        Optional neighborhood/district filter for
--      Local Pass instant district alerts (null = whole-city alert).
--
-- Safe to re-run. No existing rows or data are dropped.
-- =====================================================================

begin;

-- 1. Private invite-only meetups (Local Pass) -----------------------------------------------------------------
alter table public.hangout_tables
  add column if not exists is_private boolean not null default false;

drop function if exists public.create_hangout_table(uuid, text, text, boolean, text, date, text, text, text, text, boolean);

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
  p_ladies_only boolean default false,
  p_is_private boolean default false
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
  if coalesce(p_is_private, false) and not coalesce(v_local_pass, false) then
    raise exception 'LOCAL_PASS_REQUIRED' using errcode = 'P0001';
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
    group_size, seats_total, intent_tag, note, ladies_only, is_private
  ) values (
    public.new_table_code(p_city), p_host, p_city, btrim(p_place), true, btrim(p_title), p_event_date,
    p_time_slot, v_bounds.starts_at, v_bounds.ends_at, p_group_size, public.seats_for_group(p_group_size),
    p_intent_tag, nullif(btrim(coalesce(p_note, '')), ''), coalesce(p_ladies_only, false), coalesce(p_is_private, false)
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.create_hangout_table(uuid, text, text, boolean, text, date, text, text, text, text, boolean, boolean) from public, anon, authenticated;
grant execute on function public.create_hangout_table(uuid, text, text, boolean, text, date, text, text, text, text, boolean, boolean) to service_role;

-- Public board excludes private invite-only meetups; direct link (public_table) includes is_private flag.
drop function if exists public.public_board(text, integer);
drop function if exists public.public_table(uuid);

create or replace function public.public_board(p_city text default null, p_limit integer default 60)
returns table (
  id uuid, code text, city text, title text, event_date date, time_slot text, starts_at timestamptz, ends_at timestamptz,
  group_size text, seats_total integer, seats_taken integer, intent_tag text, status text,
  place text,
  host_first_name text, host_met_irl integer, ladies_only boolean, is_private boolean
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
         t.ladies_only,
         t.is_private
    from public.hangout_tables t
    left join public.intro_cards c on c.user_id = t.host_id
    left join public.member_trust m on m.user_id = t.host_id
   where t.status in ('open', 'full')
     and t.ends_at > now()
     and not t.is_private
     and (p_city is null or t.city = p_city)
   order by t.starts_at asc, t.created_at asc
   limit greatest(1, least(coalesce(p_limit, 60), 200));
$$;

create or replace function public.public_table(p_id uuid)
returns table (
  id uuid, code text, city text, title text, event_date date, time_slot text, starts_at timestamptz, ends_at timestamptz,
  group_size text, seats_total integer, seats_taken integer, intent_tag text, status text,
  place text,
  host_first_name text, host_met_irl integer, ladies_only boolean, is_private boolean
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
         t.ladies_only,
         t.is_private
    from public.hangout_tables t
    left join public.intro_cards c on c.user_id = t.host_id
    left join public.member_trust m on m.user_id = t.host_id
   where t.id = p_id and t.status in ('open', 'full') and t.ends_at > now();
$$;

create or replace function public.board_counts(p_city text)
returns table (tables_open integer, people_around integer, tables_wrapped integer)
language sql
stable
security definer
set search_path = public
as $$
  select
    (select count(*)::integer from public.hangout_tables t
      where t.city = p_city and t.status in ('open', 'full') and t.ends_at > now()
        and not t.is_private
        and t.starts_at < now() + interval '7 days'),
    public.people_around_count(p_city),
    (select count(*)::integer from public.hangout_tables t
      where t.city = p_city and t.status in ('open', 'full') and t.ends_at <= now()
        and not t.is_private
        and t.ends_at > now() - interval '7 days');
$$;

revoke all on function public.public_board(text, integer) from public;
revoke all on function public.public_table(uuid) from public;
revoke all on function public.board_counts(text) from public;
grant execute on function public.public_board(text, integer) to anon, authenticated, service_role;
grant execute on function public.public_table(uuid) to anon, authenticated, service_role;
grant execute on function public.board_counts(text) to anon, authenticated, service_role;

-- 2. Instant district alerts on city_alerts (Local Pass) ------------------------------------------------------
alter table public.city_alerts
  add column if not exists district text;

alter table public.city_alerts
  drop constraint if exists city_alerts_city_email_key;

create unique index if not exists idx_city_alerts_unique_scope
  on public.city_alerts (city, email, coalesce(district, ''));

commit;
