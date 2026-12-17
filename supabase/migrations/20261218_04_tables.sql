-- =====================================================================
-- 20261218_04_tables.sql        (meetin.asia: Weekly Board + Table Pass)
--
--   hangout_tables   Open Tables. A table lives on the board until ends_at (the end of its time slot in the city's own
--                    time zone), then drops off by itself: every board read filters on ends_at > now(), so no cron job is
--                    needed for expiry. Past tables stay as rows (the archive) and are summarised, never deleted.
--   seat_requests    one request per (table, member). The host approves or declines.
--
-- Time slots (local time): morning 08:00 to 12:00, afternoon 12:00 to 17:00, evening 17:00 to 22:00. Mirrored in
-- lib/board/expiry.ts (unit tested).
--
-- Rules enforced here (service-role functions, called by the server routes after the prepublish filter and Turnstile):
--   * one active table per host at a time (3 with an active Local Pass, see 20261218_09)
--   * free hosts post in their Intro Card city; Local Pass hosts may post in any launch city
--   * event_date within the next 14 days (local), spot must be a public cafe, park or restaurant in the same city
--   * seat requests refused during a no-show cooldown, for blocked pairs, own tables, ended or full tables
--
-- Public reads (anon allowed) go through public_board() / public_table() / board_counts(): table, venue, host first
-- name and Met IRL count only. No member ids, photos or notes from members leave through them.
--
-- SAFE BEFORE CUTOVER: new objects only. Safe to re-run.
-- =====================================================================

begin;

create table if not exists public.hangout_tables (
  id uuid primary key default gen_random_uuid(),
  code text not null check (code ~ '^[A-Z]{2}-[A-Z0-9]{2}$'),
  host_id uuid not null references auth.users(id) on delete cascade,
  city text not null check (city in ('cebu-city', 'manila', 'phnom-penh')),
  spot_id uuid not null references public.spots(id),
  title text not null check (char_length(btrim(title)) between 3 and 50),
  event_date date not null,
  time_slot text not null check (time_slot in ('morning', 'afternoon', 'evening')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  group_size text not null check (group_size in ('one_on_one', 'small_3_4', 'small_5_6')),
  seats_total integer not null check (seats_total in (2, 4, 6)),
  intent_tag text not null check (intent_tag in ('coffee_hangouts', 'friends_locals', 'new_in_town', 'activities_walks')),
  note text check (note is null or char_length(note) <= 140),
  status text not null default 'open' check (status in ('open', 'full', 'cancelled', 'hidden')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index if not exists idx_hangout_tables_board on public.hangout_tables (city, ends_at) where status in ('open', 'full');
create index if not exists idx_hangout_tables_host on public.hangout_tables (host_id, ends_at desc);

create table if not exists public.seat_requests (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references public.hangout_tables(id) on delete cascade,
  requester_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'withdrawn')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (table_id, requester_id)
);

create index if not exists idx_seat_requests_requester on public.seat_requests (requester_id, created_at desc);

-- 1. Helpers ---------------------------------------------------------------------------------------------------
create or replace function public.city_time_zone(p_city text)
returns text
language sql
immutable
as $$
  select case p_city
    when 'cebu-city' then 'Asia/Manila'
    when 'manila' then 'Asia/Manila'
    when 'phnom-penh' then 'Asia/Phnom_Penh'
  end;
$$;

create or replace function public.slot_bounds(p_date date, p_slot text, p_city text, out starts_at timestamptz, out ends_at timestamptz)
language plpgsql
stable
as $$
declare
  v_tz text := public.city_time_zone(p_city);
  v_start int;
  v_end int;
begin
  if v_tz is null then
    raise exception 'TABLE_BAD_CITY' using errcode = 'P0001';
  end if;
  case p_slot
    when 'morning' then v_start := 8; v_end := 12;
    when 'afternoon' then v_start := 12; v_end := 17;
    when 'evening' then v_start := 17; v_end := 22;
    else raise exception 'TABLE_BAD_SLOT' using errcode = 'P0001';
  end case;
  starts_at := (p_date + make_time(v_start, 0, 0)) at time zone v_tz;
  ends_at := (p_date + make_time(v_end, 0, 0)) at time zone v_tz;
end;
$$;

create or replace function public.seats_for_group(p_group text)
returns integer
language sql
immutable
as $$
  select case p_group when 'one_on_one' then 2 when 'small_3_4' then 4 when 'small_5_6' then 6 end;
$$;

-- Short table code: district prefix + 2 characters, unique among tables that have not ended.
create or replace function public.new_table_code(p_city text, p_district text)
returns text
language plpgsql
volatile
set search_path = public
as $$
declare
  v_prefix text;
  v_alpha constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code text;
  i int := 0;
begin
  v_prefix := case p_district
    when 'IT Park' then 'IT' when 'Ayala/Lahug' then 'AL' when 'Banilad' then 'BN'
    when 'Makati' then 'MK' when 'BGC' then 'BG' when 'Pasay' then 'PS'
    when 'BKK1' then 'BK' when 'Toul Tom Poung' then 'TT' when 'Riverside' then 'RS'
    else case p_city when 'cebu-city' then 'CB' when 'manila' then 'MN' else 'PP' end
  end;
  loop
    v_code := v_prefix || '-'
      || substr(v_alpha, 1 + floor(random() * length(v_alpha))::int, 1)
      || substr(v_alpha, 1 + floor(random() * length(v_alpha))::int, 1);
    exit when not exists (select 1 from public.hangout_tables where code = v_code and ends_at > now());
    i := i + 1;
    if i > 50 then
      raise exception 'TABLE_CODE_EXHAUSTED' using errcode = 'P0001';
    end if;
  end loop;
  return v_code;
end;
$$;

-- 2. RLS -------------------------------------------------------------------------------------------------------
alter table public.hangout_tables enable row level security;
alter table public.seat_requests enable row level security;

drop policy if exists "Members read live tables and their own" on public.hangout_tables;
create policy "Members read live tables and their own" on public.hangout_tables
  for select to authenticated
  using (
    host_id = auth.uid()
    or (status in ('open', 'full') and ends_at > now() and not public.is_pair_blocked(auth.uid(), host_id))
  );

drop policy if exists "Requesters and hosts read seat requests" on public.seat_requests;
create policy "Requesters and hosts read seat requests" on public.seat_requests
  for select to authenticated
  using (
    requester_id = auth.uid()
    or exists (select 1 from public.hangout_tables t where t.id = table_id and t.host_id = auth.uid())
  );

revoke all on public.hangout_tables, public.seat_requests from anon, authenticated;
grant select on public.hangout_tables, public.seat_requests to authenticated;

-- 3. Create a table (service role only) ----------------------------------------------------------------------------
create or replace function public.create_hangout_table(
  p_host uuid,
  p_spot_id uuid,
  p_title text,
  p_event_date date,
  p_time_slot text,
  p_group_size text,
  p_intent_tag text,
  p_note text
)
returns public.hangout_tables
language plpgsql
security definer
set search_path = public
as $$
declare
  v_spot public.spots;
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

  -- Local Pass (20261218_09_subscriptions.sql) lifts two convenience limits: up to 3 active tables, and posting in any
  -- launch city. Resolved dynamically so this file runs on its own; without 09 everyone gets the free limits.
  if to_regprocedure('public.has_local_pass(uuid)') is not null then
    execute 'select public.has_local_pass($1)' into v_local_pass using p_host;
  end if;

  select * into v_spot from public.spots where id = p_spot_id and is_public;
  if v_spot.id is null or v_spot.kind not in ('cafe', 'park', 'restaurant') then
    raise exception 'TABLE_BAD_SPOT' using errcode = 'P0001';
  end if;
  if v_spot.city <> v_home_city and not coalesce(v_local_pass, false) then
    raise exception 'TABLE_HOME_CITY_ONLY' using errcode = 'P0001';
  end if;

  v_today := (now() at time zone public.city_time_zone(v_spot.city))::date;
  if p_event_date < v_today or p_event_date > v_today + 13 then
    raise exception 'TABLE_BAD_DATE' using errcode = 'P0001';
  end if;

  select * into v_bounds from public.slot_bounds(p_event_date, p_time_slot, v_spot.city);
  if v_bounds.ends_at <= now() then
    raise exception 'TABLE_SLOT_PASSED' using errcode = 'P0001';
  end if;

  select count(*) into v_active from public.hangout_tables
   where host_id = p_host and status in ('open', 'full') and ends_at > now();
  if v_active >= (case when coalesce(v_local_pass, false) then 3 else 1 end) then
    raise exception 'ONE_ACTIVE_TABLE' using errcode = 'P0001';
  end if;

  insert into public.hangout_tables (
    code, host_id, city, spot_id, title, event_date, time_slot, starts_at, ends_at,
    group_size, seats_total, intent_tag, note
  ) values (
    public.new_table_code(v_spot.city, v_spot.district), p_host, v_spot.city, v_spot.id, btrim(p_title), p_event_date,
    p_time_slot, v_bounds.starts_at, v_bounds.ends_at, p_group_size, public.seats_for_group(p_group_size),
    p_intent_tag, nullif(btrim(coalesce(p_note, '')), '')
  )
  returning * into v_row;

  return v_row;
end;
$$;

-- 4. Seat requests (service role only) -----------------------------------------------------------------------------
create or replace function public.request_seat(p_user uuid, p_table uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_table public.hangout_tables;
  v_cooldown timestamptz;
  v_id uuid;
begin
  select * into v_table from public.hangout_tables where id = p_table for update;
  if v_table.id is null or v_table.status <> 'open' or v_table.ends_at <= now() then
    raise exception 'TABLE_NOT_OPEN' using errcode = 'P0001';
  end if;
  if v_table.host_id = p_user then
    raise exception 'OWN_TABLE' using errcode = 'P0001';
  end if;
  if public.is_pair_blocked(p_user, v_table.host_id) then
    raise exception 'TABLE_NOT_OPEN' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.intro_cards where user_id = p_user and moderation_status = 'active') then
    raise exception 'INTRO_CARD_REQUIRED' using errcode = 'P0001';
  end if;
  select cooldown_until into v_cooldown from public.member_trust where user_id = p_user;
  if v_cooldown is not null and v_cooldown > now() then
    raise exception 'SEAT_COOLDOWN' using errcode = 'P0001';
  end if;

  insert into public.seat_requests (table_id, requester_id)
  values (p_table, p_user)
  on conflict (table_id, requester_id) do update
    set status = 'pending', created_at = now(), decided_at = null
    where public.seat_requests.status = 'withdrawn'
  returning id into v_id;

  if v_id is null then
    raise exception 'SEAT_ALREADY_REQUESTED' using errcode = 'P0001';
  end if;
  return v_id;
end;
$$;

-- Host decision. On approval the table's shared Table Pass is created (or reused) and both members join it.
-- Returns the pass id on approval, null on decline. table_passes / pass_participants come from 20261218_05.
create or replace function public.decide_seat(p_host uuid, p_request uuid, p_approve boolean)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.seat_requests;
  v_table public.hangout_tables;
  v_approved integer;
  v_pass uuid;
begin
  select * into v_req from public.seat_requests where id = p_request for update;
  if v_req.id is null or v_req.status <> 'pending' then
    raise exception 'SEAT_REQUEST_GONE' using errcode = 'P0001';
  end if;
  select * into v_table from public.hangout_tables where id = v_req.table_id for update;
  if v_table.host_id is distinct from p_host then
    raise exception 'NOT_HOST' using errcode = 'P0001';
  end if;

  if not p_approve then
    update public.seat_requests set status = 'declined', decided_at = now() where id = p_request;
    return null;
  end if;

  if v_table.status not in ('open', 'full') or v_table.ends_at <= now() then
    raise exception 'TABLE_NOT_OPEN' using errcode = 'P0001';
  end if;
  select count(*) into v_approved from public.seat_requests where table_id = v_table.id and status = 'approved';
  if v_approved >= v_table.seats_total - 1 then
    raise exception 'TABLE_FULL' using errcode = 'P0001';
  end if;

  update public.seat_requests set status = 'approved', decided_at = now() where id = p_request;

  select id into v_pass from public.table_passes where table_id = v_table.id;
  if v_pass is null then
    insert into public.table_passes (kind, table_id, spot_id, starts_at, ends_at)
    values ('table', v_table.id, v_table.spot_id, v_table.starts_at, v_table.ends_at)
    returning id into v_pass;
    insert into public.pass_participants (pass_id, user_id, role) values (v_pass, v_table.host_id, 'host')
    on conflict do nothing;
  end if;
  insert into public.pass_participants (pass_id, user_id, role) values (v_pass, v_req.requester_id, 'guest')
  on conflict do nothing;

  if v_approved + 1 >= v_table.seats_total - 1 then
    update public.hangout_tables set status = 'full' where id = v_table.id;
  end if;

  return v_pass;
end;
$$;

revoke all on function public.create_hangout_table(uuid, uuid, text, date, text, text, text, text) from public, anon, authenticated;
revoke all on function public.request_seat(uuid, uuid) from public, anon, authenticated;
revoke all on function public.decide_seat(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.create_hangout_table(uuid, uuid, text, date, text, text, text, text) to service_role;
grant execute on function public.request_seat(uuid, uuid) to service_role;
grant execute on function public.decide_seat(uuid, uuid, boolean) to service_role;

-- 5. Public board reads (anon allowed). No member ids, photos or member notes. ----------------------------------------
create or replace function public.public_board(p_city text default null, p_limit integer default 60)
returns table (
  id uuid, code text, city text, title text, event_date date, time_slot text, starts_at timestamptz, ends_at timestamptz,
  group_size text, seats_total integer, seats_taken integer, intent_tag text, status text,
  spot_id uuid, spot_name text, spot_kind text, district text, lat double precision, lng double precision,
  host_first_name text, host_met_irl integer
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
         s.id, s.name, s.kind, s.district, s.lat, s.lng,
         split_part(btrim(coalesce(c.display_name, 'Host')), ' ', 1),
         coalesce(m.met_irl_count, 0)
    from public.hangout_tables t
    join public.spots s on s.id = t.spot_id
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
  spot_id uuid, spot_name text, spot_kind text, district text, lat double precision, lng double precision,
  host_first_name text, host_met_irl integer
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
         s.id, s.name, s.kind, s.district, s.lat, s.lng,
         split_part(btrim(coalesce(c.display_name, 'Host')), ' ', 1),
         coalesce(m.met_irl_count, 0)
    from public.hangout_tables t
    join public.spots s on s.id = t.spot_id
    left join public.intro_cards c on c.user_id = t.host_id
    left join public.member_trust m on m.user_id = t.host_id
   where t.id = p_id and t.status in ('open', 'full') and t.ends_at > now();
$$;

-- Live header counts: tables open this week (not ended, starting within 7 days), people around, and tables that wrapped
-- in the last 7 days (the archived summary line).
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
        and t.starts_at < now() + interval '7 days'),
    public.people_around_count(p_city),
    (select count(*)::integer from public.hangout_tables t
      where t.city = p_city and t.status in ('open', 'full') and t.ends_at <= now()
        and t.ends_at > now() - interval '7 days');
$$;

revoke all on function public.public_board(text, integer) from public;
revoke all on function public.public_table(uuid) from public;
revoke all on function public.board_counts(text) from public;
grant execute on function public.public_board(text, integer) to anon, authenticated, service_role;
grant execute on function public.public_table(uuid) to anon, authenticated, service_role;
grant execute on function public.board_counts(text) to anon, authenticated, service_role;

commit;
