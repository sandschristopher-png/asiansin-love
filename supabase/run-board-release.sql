-- =====================================================================================================================
-- Meet in Asia: Weekly Board release. Paste this whole file into the Supabase SQL editor and run it once.
-- It is 20261218_03 through 20261218_11 in order. Every file is safe to re-run and safe alongside the old site.
-- Do NOT include 20261218_01_archive_legacy.sql here: run that one on its own only after the new site is live.
-- =====================================================================================================================


-- ===== 20261218_03_intro_cards =====

-- =====================================================================
-- 20261218_03_intro_cards.sql        (meetin.asia: Weekly Board + Table Pass)
--
--   intro_cards        one Member Intro Card per member (7 fields + 18+ confirmation). Members only (RLS).
--                      Live on the city board until active_until; "Still around" (still_around()) is the ONLY way to
--                      extend it, to now() + 7 days. The guard trigger resets any other change to active_until, so
--                      neither a client nor a server route can extend a card by writing the column.
--   never_show_again   permanent per-pair block. Either direction hides both members from each other everywhere.
--   member_trust       permanent Met IRL count, no-show count and seat-request cooldown. Read-only for members;
--                      only the security-definer functions in 20261218_06 write it.
--
-- Writes to intro_cards go through the server routes (prepublish filter + Turnstile) with the service role. Members
-- have no insert/update grant at all.
--
-- SAFE BEFORE CUTOVER: new objects only. Reads public.user_blocks (existing) when it exists. Safe to re-run.
-- =====================================================================

begin;

-- 1. Pair blocks -------------------------------------------------------------------------------------------
create table if not exists public.never_show_again (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index if not exists idx_never_show_again_blocked on public.never_show_again (blocked_id);

alter table public.never_show_again enable row level security;

drop policy if exists "Members read the blocks they made" on public.never_show_again;
create policy "Members read the blocks they made" on public.never_show_again
  for select to authenticated using (blocker_id = auth.uid());

revoke all on public.never_show_again from anon, authenticated;
grant select on public.never_show_again to authenticated;

-- True when either member blocked the other (new pair blocks, plus the legacy user_blocks table if present).
create or replace function public.is_pair_blocked(p_a uuid, p_b uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_blocked boolean;
begin
  if p_a is null or p_b is null then
    return false;
  end if;
  select exists (
    select 1 from public.never_show_again n
     where (n.blocker_id = p_a and n.blocked_id = p_b) or (n.blocker_id = p_b and n.blocked_id = p_a)
  ) into v_blocked;
  if v_blocked then
    return true;
  end if;
  if to_regclass('public.user_blocks') is not null then
    execute 'select exists (select 1 from public.user_blocks b
              where (b.blocker_id = $1 and b.blocked_id = $2) or (b.blocker_id = $2 and b.blocked_id = $1))'
      into v_blocked using p_a, p_b;
  end if;
  return coalesce(v_blocked, false);
end;
$$;

revoke all on function public.is_pair_blocked(uuid, uuid) from public, anon;
grant execute on function public.is_pair_blocked(uuid, uuid) to authenticated, service_role;

-- 2. Trust (Met IRL / no-shows / cooldown) --------------------------------------------------------------------
create table if not exists public.member_trust (
  user_id uuid primary key references auth.users(id) on delete cascade,
  met_irl_count integer not null default 0 check (met_irl_count >= 0),
  no_show_count integer not null default 0 check (no_show_count >= 0),
  cooldown_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.member_trust enable row level security;

drop policy if exists "Members read trust counts" on public.member_trust;
create policy "Members read trust counts" on public.member_trust
  for select to authenticated using (true);

revoke all on public.member_trust from anon, authenticated;
grant select on public.member_trust to authenticated;

-- 3. Intro cards ----------------------------------------------------------------------------------------------
create table if not exists public.intro_cards (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 20),
  city text not null check (city in ('cebu-city', 'manila', 'phnom-penh')),
  district text not null,
  status text not null check (status in ('living_here', 'visiting')),
  visiting_month date check (visiting_month is null or extract(day from visiting_month) = 1),
  looking_for text[] not null check (
    cardinality(looking_for) between 1 and 2
    and looking_for <@ array['coffee_hangouts', 'friends_locals', 'new_in_town', 'activities_walks']::text[]
  ),
  languages text[] not null check (
    cardinality(languages) between 1 and 3
    and languages <@ array['English', 'Tagalog', 'Cebuano', 'Khmer', 'Other']::text[]
  ),
  intro text not null check (char_length(intro) between 1 and 160),
  photo_url text check (photo_url is null or photo_url ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]+\.webp$'),
  is_adult_confirmed boolean not null check (is_adult_confirmed),
  moderation_status text not null default 'active' check (moderation_status in ('active', 'hidden')),
  active_until timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint intro_cards_district_matches_city check (
    (city = 'cebu-city'  and district in ('IT Park', 'Ayala/Lahug', 'Banilad', 'Other')) or
    (city = 'manila'     and district in ('Makati', 'BGC', 'Pasay', 'Other')) or
    (city = 'phnom-penh' and district in ('BKK1', 'Toul Tom Poung', 'Riverside', 'Other'))
  ),
  constraint intro_cards_visiting_month_only_when_visiting check (status = 'visiting' or visiting_month is null)
);

create index if not exists idx_intro_cards_board on public.intro_cards (city, active_until desc) where moderation_status = 'active';

-- active_until: set on insert to now() + 7 days; afterwards only still_around() may change it.
create or replace function public.guard_intro_card_active_until()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if TG_OP = 'INSERT' then
    NEW.active_until := now() + interval '7 days';
    NEW.created_at := now();
  elsif NEW.active_until is distinct from OLD.active_until
        and coalesce(current_setting('app.still_around', true), '') <> 'on' then
    NEW.active_until := OLD.active_until;
  end if;
  NEW.updated_at := now();
  return NEW;
end;
$$;

drop trigger if exists trg_guard_intro_card_active_until on public.intro_cards;
create trigger trg_guard_intro_card_active_until
  before insert or update on public.intro_cards
  for each row execute function public.guard_intro_card_active_until();

alter table public.intro_cards enable row level security;

drop policy if exists "Members read live intro cards" on public.intro_cards;
create policy "Members read live intro cards" on public.intro_cards
  for select to authenticated
  using (
    user_id = auth.uid()
    or (
      moderation_status = 'active'
      and active_until > now()
      and not public.is_pair_blocked(auth.uid(), user_id)
    )
  );

-- No insert / update / delete grant: the server routes write with the service role after screening.
revoke all on public.intro_cards from anon, authenticated;
grant select on public.intro_cards to authenticated;

-- One tap "Still around": the only way to extend a card. Returns the new active_until (null when the member has no card).
create or replace function public.still_around()
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_until timestamptz;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  perform set_config('app.still_around', 'on', true);
  update public.intro_cards
     set active_until = now() + interval '7 days'
   where user_id = v_uid and moderation_status = 'active'
  returning active_until into v_until;
  perform set_config('app.still_around', 'off', true);
  return v_until;
end;
$$;

revoke all on function public.still_around() from public, anon;
grant execute on function public.still_around() to authenticated;

-- Public live counts (no member data): "N people around" for a city.
create or replace function public.people_around_count(p_city text)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::integer from public.intro_cards
   where city = p_city and moderation_status = 'active' and active_until > now();
$$;

revoke all on function public.people_around_count(text) from public;
grant execute on function public.people_around_count(text) to anon, authenticated, service_role;

-- 4. Storage: member photos (private bucket; served through short-lived signed URLs to signed-in members only).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('intro-photos', 'intro-photos', false, 1048576, array['image/webp'])
on conflict (id) do update set public = false, file_size_limit = 1048576, allowed_mime_types = array['image/webp'];

commit;

-- ===== 20261218_04_tables =====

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
--   * event_date within the next 14 days (local)
--   * place is free text (a public place or neighborhood, 3 to 60 characters) and the host must confirm it is public:
--     the server route rejects contact details and private venues (homes, hotel rooms) before calling in here
--   * seat requests refused during a no-show cooldown, for blocked pairs, own tables, ended or full tables
--
-- Public reads (anon allowed) go through public_board() / public_table() / board_counts(): meetup, place, host first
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
  place text not null check (char_length(btrim(place)) between 3 and 60),
  public_place_confirmed boolean not null check (public_place_confirmed),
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

-- Short meetup code: city prefix + 2 characters, unique among meetups that have not ended.
create or replace function public.new_table_code(p_city text)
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
  v_prefix := case p_city when 'cebu-city' then 'CB' when 'manila' then 'MN' else 'PP' end;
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
  p_city text,
  p_place text,
  p_public_place_confirmed boolean,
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
    group_size, seats_total, intent_tag, note
  ) values (
    public.new_table_code(p_city), p_host, p_city, btrim(p_place), true, btrim(p_title), p_event_date,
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
    insert into public.table_passes (kind, table_id, city, place, starts_at, ends_at)
    values ('table', v_table.id, v_table.city, v_table.place, v_table.starts_at, v_table.ends_at)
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

revoke all on function public.create_hangout_table(uuid, text, text, boolean, text, date, text, text, text, text) from public, anon, authenticated;
revoke all on function public.request_seat(uuid, uuid) from public, anon, authenticated;
revoke all on function public.decide_seat(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.create_hangout_table(uuid, text, text, boolean, text, date, text, text, text, text) to service_role;
grant execute on function public.request_seat(uuid, uuid) to service_role;
grant execute on function public.decide_seat(uuid, uuid, boolean) to service_role;

-- 5. Public board reads (anon allowed). No member ids, photos or member notes. ----------------------------------------
create or replace function public.public_board(p_city text default null, p_limit integer default 60)
returns table (
  id uuid, code text, city text, title text, event_date date, time_slot text, starts_at timestamptz, ends_at timestamptz,
  group_size text, seats_total integer, seats_taken integer, intent_tag text, status text,
  place text,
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
         t.place,
         split_part(btrim(coalesce(c.display_name, 'Host')), ' ', 1),
         coalesce(m.met_irl_count, 0)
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
         t.place,
         split_part(btrim(coalesce(c.display_name, 'Host')), ' ', 1),
         coalesce(m.met_irl_count, 0)
    from public.hangout_tables t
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

-- ===== 20261218_05_intros_passes =====

-- =====================================================================
-- 20261218_05_intros_passes.sql        (meetin.asia: Weekly Board + Table Pass)
--
--   say_hi_intros      "Say hi": one of 3 preset openers + an optional 140-character note. No thread exists until the
--                      recipient accepts. One pending intro per pair at a time. Sending (with the 3 per day limit) is
--                      send_say_hi() in 20261218_08.
--   table_passes       the shared Table Pass (/pass/[id]): one per table (created when the host approves the first seat)
--                      or one per accepted intro. Holds the public place (free text) and time window the check-in is
--                      valid for.
--   pass_participants  who is on the pass; check-in state (by the rotating code only, no location); no-show flag.
--   pass_notes         the short coordination thread on the pass. Written only by post_pass_note() (20261218_08) after the
--                      server's prepublish filter has masked contact details.
--
-- SAFE BEFORE CUTOVER: new objects only. Safe to re-run.
-- =====================================================================

begin;

create table if not exists public.say_hi_intros (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  opener text not null check (opener in ('coffee_this_week', 'favorite_spots', 'join_a_table')),
  note text check (note is null or char_length(note) <= 140),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (sender_id <> recipient_id)
);

create unique index if not exists uq_say_hi_pending_pair
  on public.say_hi_intros (least(sender_id, recipient_id), greatest(sender_id, recipient_id))
  where status = 'pending';
create index if not exists idx_say_hi_recipient on public.say_hi_intros (recipient_id, created_at desc);
create index if not exists idx_say_hi_sender on public.say_hi_intros (sender_id, created_at desc);

create table if not exists public.table_passes (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('table', 'intro')),
  table_id uuid unique references public.hangout_tables(id) on delete cascade,
  intro_id uuid unique references public.say_hi_intros(id) on delete cascade,
  city text check (city is null or city in ('cebu-city', 'manila', 'phnom-penh')),
  place text check (place is null or char_length(btrim(place)) between 3 and 60),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  check ((kind = 'table' and table_id is not null) or (kind = 'intro' and intro_id is not null)),
  check (starts_at is null or ends_at > starts_at)
);

create table if not exists public.pass_participants (
  pass_id uuid not null references public.table_passes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('host', 'guest', 'member')),
  joined_at timestamptz not null default now(),
  checked_in_at timestamptz,
  no_show boolean not null default false,
  primary key (pass_id, user_id)
);

create index if not exists idx_pass_participants_user on public.pass_participants (user_id, joined_at desc);

create table if not exists public.pass_notes (
  id uuid primary key default gen_random_uuid(),
  pass_id uuid not null references public.table_passes(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 280),
  status text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at timestamptz not null default now()
);

create index if not exists idx_pass_notes_pass on public.pass_notes (pass_id, created_at);
create index if not exists idx_pass_notes_sender on public.pass_notes (sender_id, pass_id, created_at desc);

-- Participant check used by RLS (definer so the policy can read pass_participants under its own RLS).
create or replace function public.is_pass_participant(p_pass uuid, p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.pass_participants where pass_id = p_pass and user_id = p_user);
$$;

revoke all on function public.is_pass_participant(uuid, uuid) from public, anon;
grant execute on function public.is_pass_participant(uuid, uuid) to authenticated, service_role;

alter table public.say_hi_intros enable row level security;
alter table public.table_passes enable row level security;
alter table public.pass_participants enable row level security;
alter table public.pass_notes enable row level security;

drop policy if exists "Senders and recipients read intros" on public.say_hi_intros;
create policy "Senders and recipients read intros" on public.say_hi_intros
  for select to authenticated using (sender_id = auth.uid() or recipient_id = auth.uid());

drop policy if exists "Participants read their passes" on public.table_passes;
create policy "Participants read their passes" on public.table_passes
  for select to authenticated using (public.is_pass_participant(id, auth.uid()));

drop policy if exists "Participants read who is on their passes" on public.pass_participants;
create policy "Participants read who is on their passes" on public.pass_participants
  for select to authenticated using (public.is_pass_participant(pass_id, auth.uid()));

drop policy if exists "Participants read visible notes" on public.pass_notes;
create policy "Participants read visible notes" on public.pass_notes
  for select to authenticated
  using (
    public.is_pass_participant(pass_id, auth.uid())
    and (status = 'visible' or sender_id = auth.uid())
    and not public.is_pair_blocked(auth.uid(), sender_id)
  );

revoke all on public.say_hi_intros, public.table_passes, public.pass_participants, public.pass_notes from anon, authenticated;
grant select on public.say_hi_intros, public.table_passes, public.pass_participants, public.pass_notes to authenticated;

-- Recipient answers a "Say hi". Accept opens a two-member intro pass; returns its id (null on decline).
create or replace function public.respond_say_hi(p_user uuid, p_intro uuid, p_accept boolean)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_intro public.say_hi_intros;
  v_pass uuid;
begin
  select * into v_intro from public.say_hi_intros where id = p_intro for update;
  if v_intro.id is null or v_intro.recipient_id <> p_user or v_intro.status <> 'pending' then
    raise exception 'INTRO_GONE' using errcode = 'P0001';
  end if;
  if not p_accept then
    update public.say_hi_intros set status = 'declined', responded_at = now() where id = p_intro;
    return null;
  end if;
  if public.is_pair_blocked(v_intro.sender_id, v_intro.recipient_id) then
    raise exception 'INTRO_GONE' using errcode = 'P0001';
  end if;

  update public.say_hi_intros set status = 'accepted', responded_at = now() where id = p_intro;
  insert into public.table_passes (kind, intro_id) values ('intro', p_intro) returning id into v_pass;
  insert into public.pass_participants (pass_id, user_id, role) values
    (v_pass, v_intro.sender_id, 'member'),
    (v_pass, v_intro.recipient_id, 'member');
  return v_pass;
end;
$$;

-- Intro passes have no table: either member sets the public place (free text, already checked by the server route) and
-- time slot, in the city of the member's Intro Card. Locked once anyone has checked in.
create or replace function public.set_pass_plan(p_user uuid, p_pass uuid, p_place text, p_date date, p_slot text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pass public.table_passes;
  v_city text;
  v_bounds record;
  v_today date;
begin
  select * into v_pass from public.table_passes where id = p_pass for update;
  if v_pass.id is null or v_pass.kind <> 'intro' or not public.is_pass_participant(p_pass, p_user) then
    raise exception 'PASS_NOT_FOUND' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.pass_participants where pass_id = p_pass and checked_in_at is not null) then
    raise exception 'PASS_LOCKED' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(p_place, ''))) not between 3 and 60 then
    raise exception 'TABLE_BAD_PLACE' using errcode = 'P0001';
  end if;
  select city into v_city from public.intro_cards where user_id = p_user and moderation_status = 'active';
  if v_city is null then
    raise exception 'INTRO_CARD_REQUIRED' using errcode = 'P0001';
  end if;
  v_today := (now() at time zone public.city_time_zone(v_city))::date;
  if p_date < v_today or p_date > v_today + 13 then
    raise exception 'TABLE_BAD_DATE' using errcode = 'P0001';
  end if;
  select * into v_bounds from public.slot_bounds(p_date, p_slot, v_city);
  if v_bounds.ends_at <= now() then
    raise exception 'TABLE_SLOT_PASSED' using errcode = 'P0001';
  end if;
  update public.table_passes
     set city = v_city, place = btrim(p_place), starts_at = v_bounds.starts_at, ends_at = v_bounds.ends_at
   where id = p_pass;
end;
$$;

revoke all on function public.respond_say_hi(uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.set_pass_plan(uuid, uuid, text, date, text) from public, anon, authenticated;
grant execute on function public.respond_say_hi(uuid, uuid, boolean) to service_role;
grant execute on function public.set_pass_plan(uuid, uuid, text, date, text) to service_role;

commit;

-- ===== 20261218_06_reputation =====

-- =====================================================================
-- 20261218_06_reputation.sql        (meetin.asia: Weekly Board + Table Pass)
--
-- Met IRL check-ins and no-shows. Both functions are service-role only: the server route verifies the rotating 60-second
-- HMAC code (lib/pass/token.ts) before calling them. No location is used: places are free text, with no coordinates.
--
--   confirm_checkin(pass, scanner, shower)
--     * both members must be participants of the pass, and different people
--     * now() must be inside the pass's time window (starts_at to ends_at); a table pass whose table was cancelled or
--       hidden is refused
--     * marks both checked in
--     * credits met_irl_count to BOTH members at most once per pass per pair, and at most once per 7 days for the same
--       pair across all passes (anti-farming). Mirrored in lib/pass/checkin.ts (unit tested).
--
--   mark_no_show(pass, host, target)
--     * table passes only; the caller must be the table's host; the target must be an approved guest on the pass
--     * only after the time window has ENDED (so the guest could still have checked in until then), and within 48 hours
--     * never for a guest who checked in; at most once per guest per pass
--     * 2 no-shows within 30 days put the guest in a 7-day cooldown on seat requests. Mirrored in lib/board/noShow.ts.
--
-- SAFE BEFORE CUTOVER: new objects only. Safe to re-run.
-- =====================================================================

begin;

create table if not exists public.met_pairs (
  id uuid primary key default gen_random_uuid(),
  pass_id uuid not null references public.table_passes(id) on delete cascade,
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  credited_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (pass_id, user_a, user_b)
);

create index if not exists idx_met_pairs_pair on public.met_pairs (user_a, user_b, credited_at desc);

create table if not exists public.no_show_marks (
  pass_id uuid not null references public.table_passes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  marked_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (pass_id, user_id)
);

create index if not exists idx_no_show_marks_user on public.no_show_marks (user_id, created_at desc);

alter table public.met_pairs enable row level security;
alter table public.no_show_marks enable row level security;

drop policy if exists "Members read their own met pairs" on public.met_pairs;
create policy "Members read their own met pairs" on public.met_pairs
  for select to authenticated using (user_a = auth.uid() or user_b = auth.uid());

drop policy if exists "Members read no-shows on their passes" on public.no_show_marks;
create policy "Members read no-shows on their passes" on public.no_show_marks
  for select to authenticated using (user_id = auth.uid() or marked_by = auth.uid());

revoke all on public.met_pairs, public.no_show_marks from anon, authenticated;
grant select on public.met_pairs, public.no_show_marks to authenticated;

create or replace function public.confirm_checkin(p_pass uuid, p_scanner uuid, p_shower uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pass public.table_passes;
  v_table_status text;
  v_a uuid;
  v_b uuid;
  v_credited boolean := false;
  v_count integer;
begin
  if p_scanner is null or p_shower is null or p_scanner = p_shower then
    raise exception 'CHECKIN_SAME_MEMBER' using errcode = 'P0001';
  end if;

  select * into v_pass from public.table_passes where id = p_pass for update;
  if v_pass.id is null then
    raise exception 'PASS_NOT_FOUND' using errcode = 'P0001';
  end if;
  if not public.is_pass_participant(p_pass, p_scanner) or not public.is_pass_participant(p_pass, p_shower) then
    raise exception 'CHECKIN_NOT_PARTICIPANT' using errcode = 'P0001';
  end if;
  if v_pass.kind = 'table' then
    select status into v_table_status from public.hangout_tables where id = v_pass.table_id;
    if v_table_status is null or v_table_status not in ('open', 'full') then
      raise exception 'CHECKIN_TABLE_CLOSED' using errcode = 'P0001';
    end if;
  end if;
  if v_pass.starts_at is null or now() < v_pass.starts_at or now() > v_pass.ends_at then
    raise exception 'CHECKIN_OUTSIDE_WINDOW' using errcode = 'P0001';
  end if;

  update public.pass_participants
     set checked_in_at = coalesce(checked_in_at, now())
   where pass_id = p_pass and user_id in (p_scanner, p_shower);

  v_a := least(p_scanner, p_shower);
  v_b := greatest(p_scanner, p_shower);
  perform pg_advisory_xact_lock(hashtext('metpair:' || v_a::text || ':' || v_b::text));

  if not exists (select 1 from public.met_pairs where pass_id = p_pass and user_a = v_a and user_b = v_b)
     and not exists (
       select 1 from public.met_pairs
        where user_a = v_a and user_b = v_b and credited_at > now() - interval '7 days'
     ) then
    insert into public.met_pairs (pass_id, user_a, user_b) values (p_pass, v_a, v_b);
    insert into public.member_trust (user_id, met_irl_count) values (v_a, 1), (v_b, 1)
    on conflict (user_id) do update
      set met_irl_count = public.member_trust.met_irl_count + 1, updated_at = now();
    v_credited := true;
  end if;

  select met_irl_count into v_count from public.member_trust where user_id = p_scanner;
  return jsonb_build_object('credited', v_credited, 'met_irl_count', coalesce(v_count, 0));
end;
$$;

create or replace function public.mark_no_show(p_pass uuid, p_host uuid, p_target uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pass public.table_passes;
  v_host uuid;
  v_target public.pass_participants;
  v_recent integer;
  v_cooldown timestamptz;
begin
  select * into v_pass from public.table_passes where id = p_pass for update;
  if v_pass.id is null or v_pass.kind <> 'table' then
    raise exception 'NO_SHOW_NOT_ALLOWED' using errcode = 'P0001';
  end if;
  select host_id into v_host from public.hangout_tables where id = v_pass.table_id;
  if v_host is distinct from p_host then
    raise exception 'NOT_HOST' using errcode = 'P0001';
  end if;
  select * into v_target from public.pass_participants where pass_id = p_pass and user_id = p_target;
  if v_target.user_id is null or v_target.role <> 'guest' or p_target = p_host then
    raise exception 'NO_SHOW_NOT_ALLOWED' using errcode = 'P0001';
  end if;
  if not exists (
    select 1 from public.seat_requests
     where table_id = v_pass.table_id and requester_id = p_target and status = 'approved'
  ) then
    raise exception 'NO_SHOW_NOT_ALLOWED' using errcode = 'P0001';
  end if;
  if v_target.checked_in_at is not null then
    raise exception 'NO_SHOW_CHECKED_IN' using errcode = 'P0001';
  end if;
  if now() < v_pass.ends_at or now() > v_pass.ends_at + interval '48 hours' then
    raise exception 'NO_SHOW_OUTSIDE_WINDOW' using errcode = 'P0001';
  end if;

  insert into public.no_show_marks (pass_id, user_id, marked_by) values (p_pass, p_target, p_host)
  on conflict do nothing;
  if not found then
    raise exception 'NO_SHOW_ALREADY_MARKED' using errcode = 'P0001';
  end if;

  update public.pass_participants set no_show = true where pass_id = p_pass and user_id = p_target;

  insert into public.member_trust (user_id, no_show_count) values (p_target, 1)
  on conflict (user_id) do update
    set no_show_count = public.member_trust.no_show_count + 1, updated_at = now();

  select count(*) into v_recent from public.no_show_marks
   where user_id = p_target and created_at > now() - interval '30 days';
  if v_recent >= 2 then
    update public.member_trust
       set cooldown_until = greatest(coalesce(cooldown_until, now()), now() + interval '7 days'), updated_at = now()
     where user_id = p_target
    returning cooldown_until into v_cooldown;
  end if;

  return jsonb_build_object('recent_no_shows', v_recent, 'cooldown_until', v_cooldown);
end;
$$;

revoke all on function public.confirm_checkin(uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function public.mark_no_show(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.confirm_checkin(uuid, uuid, uuid) to service_role;
grant execute on function public.mark_no_show(uuid, uuid, uuid) to service_role;

commit;

-- ===== 20261218_07_reports_blocks =====

-- =====================================================================
-- 20261218_07_reports_blocks.sql        (meetin.asia: Weekly Board + Table Pass)
--
--   content_reports   one row per (reporter, target). Targets: an intro card, a table, a pass note, or a member.
--                     report_content() hides the target automatically once 2 DIFFERENT members have reported it
--                     (intro card / table / note -> status 'hidden'; a member report hides their intro card and their
--                     live tables). The server route then alerts admins (lib/adminNotify.ts).
--                     With p_block = true the reporter also adds a permanent never_show_again pair block.
--   fraud_ban_contacts()  the members a banned account shared a pass or a "Say hi" with, for the fraud_ban notification
--                     hook (app/api/admin/fraud-ban). It also hides the banned member's card and tables.
--
-- SAFE BEFORE CUTOVER: new objects only. Safe to re-run.
-- =====================================================================

begin;

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_kind text not null check (target_kind in ('intro_card', 'table', 'pass_note', 'member')),
  target_id uuid not null,
  reported_user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('scam_or_money', 'off_platform_push', 'harassment', 'fake_or_impersonation', 'underage', 'no_show_or_unsafe', 'other')),
  details text check (details is null or char_length(details) <= 300),
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  created_at timestamptz not null default now(),
  unique (reporter_id, target_kind, target_id),
  check (reporter_id <> reported_user_id)
);

create index if not exists idx_content_reports_target on public.content_reports (target_kind, target_id);
create index if not exists idx_content_reports_open on public.content_reports (created_at desc) where status = 'open';

alter table public.content_reports enable row level security;

drop policy if exists "Reporters read their own reports" on public.content_reports;
create policy "Reporters read their own reports" on public.content_reports
  for select to authenticated using (reporter_id = auth.uid());

revoke all on public.content_reports from anon, authenticated;
grant select on public.content_reports to authenticated;

create or replace function public.report_content(
  p_reporter uuid,
  p_kind text,
  p_target uuid,
  p_reason text,
  p_details text,
  p_block boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_reporters integer;
  v_hidden boolean := false;
begin
  v_owner := case p_kind
    when 'intro_card' then (select user_id from public.intro_cards where user_id = p_target)
    when 'table' then (select host_id from public.hangout_tables where id = p_target)
    when 'pass_note' then (
      select n.sender_id from public.pass_notes n
       where n.id = p_target and public.is_pass_participant(n.pass_id, p_reporter)
    )
    when 'member' then (select id from auth.users where id = p_target)
  end;
  if v_owner is null then
    raise exception 'REPORT_TARGET_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_owner = p_reporter then
    raise exception 'REPORT_SELF' using errcode = 'P0001';
  end if;

  insert into public.content_reports (reporter_id, target_kind, target_id, reported_user_id, reason, details)
  values (p_reporter, p_kind, p_target, v_owner, p_reason, nullif(btrim(coalesce(p_details, '')), ''))
  on conflict (reporter_id, target_kind, target_id) do nothing;

  if coalesce(p_block, false) then
    insert into public.never_show_again (blocker_id, blocked_id) values (p_reporter, v_owner)
    on conflict do nothing;
  end if;

  select count(distinct reporter_id) into v_reporters
    from public.content_reports where target_kind = p_kind and target_id = p_target;

  if v_reporters >= 2 then
    v_hidden := true;
    if p_kind = 'intro_card' then
      update public.intro_cards set moderation_status = 'hidden' where user_id = p_target;
    elsif p_kind = 'table' then
      update public.hangout_tables set status = 'hidden' where id = p_target and status in ('open', 'full');
    elsif p_kind = 'pass_note' then
      update public.pass_notes set status = 'hidden' where id = p_target;
    elsif p_kind = 'member' then
      update public.intro_cards set moderation_status = 'hidden' where user_id = p_target;
      update public.hangout_tables set status = 'hidden' where host_id = p_target and status in ('open', 'full');
    end if;
  end if;

  return jsonb_build_object('reported_user_id', v_owner, 'reporters', v_reporters, 'hidden', v_hidden);
end;
$$;

-- Everyone the banned member shared a pass with or exchanged a "Say hi" with. Also hides their card and live tables.
create or replace function public.fraud_ban_contacts(p_banned uuid)
returns table (contact_id uuid)
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.intro_cards set moderation_status = 'hidden' where user_id = p_banned;
  update public.hangout_tables set status = 'hidden' where host_id = p_banned and status in ('open', 'full');

  return query
    select distinct x.uid from (
      select pp.user_id as uid
        from public.pass_participants pp
       where pp.pass_id in (select pass_id from public.pass_participants where user_id = p_banned)
      union
      select case when s.sender_id = p_banned then s.recipient_id else s.sender_id end
        from public.say_hi_intros s
       where s.sender_id = p_banned or s.recipient_id = p_banned
      union
      select r.requester_id
        from public.seat_requests r
        join public.hangout_tables t on t.id = r.table_id
       where t.host_id = p_banned and r.status = 'approved'
    ) x
    where x.uid <> p_banned;
end;
$$;

revoke all on function public.report_content(uuid, text, uuid, text, text, boolean) from public, anon, authenticated;
revoke all on function public.fraud_ban_contacts(uuid) from public, anon, authenticated;
grant execute on function public.report_content(uuid, text, uuid, text, text, boolean) to service_role;
grant execute on function public.fraud_ban_contacts(uuid) to service_role;

commit;

-- ===== 20261218_08_rate_limits =====

-- =====================================================================
-- 20261218_08_rate_limits.sql        (meetin.asia: Weekly Board + Table Pass)
--
-- Posting functions that carry their own rate limits, so two parallel requests cannot both slip past a count:
--
--   send_say_hi(sender, recipient, opener, note)
--     * max 3 "Say hi" intros per sender per rolling 24 hours (pg_advisory_xact_lock per sender)
--     * sender and recipient both need a live Intro Card; never for a blocked pair; one pending intro per pair
--   post_pass_note(pass, sender, body)
--     * participants only; body already screened and contact-masked by lib/safety/prepublish.ts on the server
--     * per pass: max 20 notes per sender per rolling 24 hours, and at least 5 seconds between two notes
--
-- (One active table per host is enforced in create_hangout_table, 20261218_04.)
--
-- SAFE BEFORE CUTOVER: new functions only. Safe to re-run.
-- =====================================================================

begin;

create or replace function public.send_say_hi(p_sender uuid, p_recipient uuid, p_opener text, p_note text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sent integer;
  v_id uuid;
begin
  if p_sender = p_recipient then
    raise exception 'INTRO_SELF' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtext('sayhi:' || p_sender::text));

  if not exists (select 1 from public.intro_cards where user_id = p_sender and moderation_status = 'active') then
    raise exception 'INTRO_CARD_REQUIRED' using errcode = 'P0001';
  end if;
  if not exists (
    select 1 from public.intro_cards
     where user_id = p_recipient and moderation_status = 'active' and active_until > now()
  ) or public.is_pair_blocked(p_sender, p_recipient) then
    raise exception 'INTRO_RECIPIENT_UNAVAILABLE' using errcode = 'P0001';
  end if;

  select count(*) into v_sent from public.say_hi_intros
   where sender_id = p_sender and created_at > now() - interval '24 hours';
  if v_sent >= 3 then
    raise exception 'INTRO_DAILY_LIMIT' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.say_hi_intros
     where status in ('pending', 'accepted')
       and ((sender_id = p_sender and recipient_id = p_recipient) or (sender_id = p_recipient and recipient_id = p_sender))
  ) then
    raise exception 'INTRO_ALREADY_OPEN' using errcode = 'P0001';
  end if;

  insert into public.say_hi_intros (sender_id, recipient_id, opener, note)
  values (p_sender, p_recipient, p_opener, nullif(btrim(coalesce(p_note, '')), ''))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.post_pass_note(p_pass uuid, p_sender uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
  v_last timestamptz;
  v_id uuid;
begin
  if not public.is_pass_participant(p_pass, p_sender) then
    raise exception 'PASS_NOT_FOUND' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtext('passnote:' || p_pass::text || ':' || p_sender::text));

  select count(*), max(created_at) into v_count, v_last from public.pass_notes
   where pass_id = p_pass and sender_id = p_sender and created_at > now() - interval '24 hours';
  if v_count >= 20 then
    raise exception 'NOTE_DAILY_LIMIT' using errcode = 'P0001';
  end if;
  if v_last is not null and v_last > now() - interval '5 seconds' then
    raise exception 'NOTE_TOO_FAST' using errcode = 'P0001';
  end if;

  insert into public.pass_notes (pass_id, sender_id, body) values (p_pass, p_sender, btrim(p_body))
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.send_say_hi(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.post_pass_note(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.send_say_hi(uuid, uuid, text, text) to service_role;
grant execute on function public.post_pass_note(uuid, uuid, text) to service_role;

commit;

-- ===== 20261218_09_subscriptions =====

-- =====================================================================
-- 20261218_09_subscriptions.sql        (meetin.asia: Local Pass via Stripe)
--
--   subscriptions          one row per member: their Stripe customer, subscription and its status. Written ONLY by
--                          /api/stripe/webhook (service role) after the Stripe signature has been verified. Members can
--                          read their own row and nothing else; there is no insert / update / delete grant for any
--                          client role, so entitlement columns cannot be written from the browser.
--   stripe_webhook_events  processed Stripe event ids (idempotency: a replayed event changes nothing).
--   has_local_pass(uid)    true while the subscription is active or trialing and the paid period has not ended.
--
-- Local Pass is a convenience layer. It never touches Met IRL counts, no-shows or any trust signal. Core features stay
-- free: browsing, 1 active table, "Say hi", check-ins and Met IRL.
--
-- SAFE BEFORE CUTOVER: new objects only. Safe to re-run.
-- =====================================================================

begin;

create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text not null unique check (stripe_customer_id ~ '^cus_[A-Za-z0-9]+$'),
  stripe_subscription_id text unique check (stripe_subscription_id is null or stripe_subscription_id ~ '^sub_[A-Za-z0-9]+$'),
  status text not null check (status in ('incomplete', 'incomplete_expired', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused')),
  plan text check (plan is null or plan in ('monthly', 'annual')),
  price_id text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.stripe_webhook_events (
  id text primary key check (id ~ '^evt_[A-Za-z0-9]+$'),
  type text not null,
  received_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;
alter table public.stripe_webhook_events enable row level security;

drop policy if exists "Members read their own subscription" on public.subscriptions;
create policy "Members read their own subscription" on public.subscriptions
  for select to authenticated using (user_id = auth.uid());

revoke all on public.subscriptions, public.stripe_webhook_events from anon, authenticated;
grant select on public.subscriptions to authenticated;

create or replace function public.has_local_pass(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.subscriptions
     where user_id = p_user
       and status in ('active', 'trialing')
       and (current_period_end is null or current_period_end > now())
  );
$$;

revoke all on function public.has_local_pass(uuid) from public, anon, authenticated;
grant execute on function public.has_local_pass(uuid) to service_role;

commit;

-- ===== 20261218_10_report_queue =====

-- =====================================================================
-- 20261218_10_report_queue.sql          (meetin.asia: Weekly Board + Table Pass)
--
--   Admin queue for content_reports (app/admin/reports). Reports are grouped by target; staff resolve a whole target
--   at once through resolve_content_reports(), called by app/api/admin/content-reports with the service role:
--     restore   un-hides the target (tables come back as open or full, and only if they have not ended yet);
--               its open reports become 'dismissed'.
--     remove    keeps the target hidden (hides it if it was still visible); its open reports become 'actioned'.
--     ban       removes the target and closes every open report against the reported member as 'actioned'.
--               The route then bans the account and calls fraud_ban_contacts() for the fraud_ban notices.
--   Adds resolved_by / resolved_at / resolution to content_reports for the audit trail.
--
-- SAFE BEFORE CUTOVER: additive only. Safe to re-run. Run after 20261218_07.
-- =====================================================================

begin;

alter table public.content_reports add column if not exists resolved_by uuid references auth.users(id) on delete set null;
alter table public.content_reports add column if not exists resolved_at timestamptz;
alter table public.content_reports add column if not exists resolution text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'content_reports_resolution_check') then
    alter table public.content_reports
      add constraint content_reports_resolution_check check (resolution is null or resolution in ('restore', 'remove', 'ban'));
  end if;
end;
$$;

create or replace function public.resolve_content_reports(
  p_admin uuid,
  p_kind text,
  p_target uuid,
  p_action text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reported uuid;
  v_resolved integer := 0;
begin
  if p_kind not in ('intro_card', 'table', 'pass_note', 'member') then
    raise exception 'REPORT_KIND_INVALID' using errcode = 'P0001';
  end if;
  if p_action not in ('restore', 'remove', 'ban') then
    raise exception 'REPORT_ACTION_INVALID' using errcode = 'P0001';
  end if;

  select reported_user_id into v_reported
    from public.content_reports
   where target_kind = p_kind and target_id = p_target
   order by created_at desc
   limit 1;
  if v_reported is null then
    raise exception 'REPORT_TARGET_NOT_FOUND' using errcode = 'P0001';
  end if;

  if p_action = 'restore' then
    if p_kind = 'intro_card' then
      update public.intro_cards set moderation_status = 'active' where user_id = p_target and moderation_status = 'hidden';
    elsif p_kind = 'table' then
      update public.hangout_tables t
         set status = case
               when (select count(*) from public.seat_requests r where r.table_id = t.id and r.status = 'approved') >= t.seats_total - 1
                 then 'full'
               else 'open'
             end
       where t.id = p_target and t.status = 'hidden' and t.ends_at > now();
    elsif p_kind = 'pass_note' then
      update public.pass_notes set status = 'visible' where id = p_target and status = 'hidden';
    elsif p_kind = 'member' then
      update public.intro_cards set moderation_status = 'active' where user_id = p_target and moderation_status = 'hidden';
      update public.hangout_tables t
         set status = case
               when (select count(*) from public.seat_requests r where r.table_id = t.id and r.status = 'approved') >= t.seats_total - 1
                 then 'full'
               else 'open'
             end
       where t.host_id = p_target and t.status = 'hidden' and t.ends_at > now();
    end if;

    update public.content_reports
       set status = 'dismissed', resolved_by = p_admin, resolved_at = now(), resolution = 'restore'
     where target_kind = p_kind and target_id = p_target and status = 'open';
    get diagnostics v_resolved = row_count;
  else
    if p_kind = 'intro_card' then
      update public.intro_cards set moderation_status = 'hidden' where user_id = p_target;
    elsif p_kind = 'table' then
      update public.hangout_tables set status = 'hidden' where id = p_target and status in ('open', 'full');
    elsif p_kind = 'pass_note' then
      update public.pass_notes set status = 'hidden' where id = p_target;
    elsif p_kind = 'member' then
      update public.intro_cards set moderation_status = 'hidden' where user_id = p_target;
      update public.hangout_tables set status = 'hidden' where host_id = p_target and status in ('open', 'full');
    end if;

    if p_action = 'ban' then
      update public.content_reports
         set status = 'actioned', resolved_by = p_admin, resolved_at = now(), resolution = 'ban'
       where reported_user_id = v_reported and status = 'open';
    else
      update public.content_reports
         set status = 'actioned', resolved_by = p_admin, resolved_at = now(), resolution = 'remove'
       where target_kind = p_kind and target_id = p_target and status = 'open';
    end if;
    get diagnostics v_resolved = row_count;
  end if;

  return jsonb_build_object('reported_user_id', v_reported, 'resolved', v_resolved);
end;
$$;

revoke all on function public.resolve_content_reports(uuid, text, uuid, text) from public, anon, authenticated;
grant execute on function public.resolve_content_reports(uuid, text, uuid, text) to service_role;

commit;

-- ===== 20261218_11_activities_walks =====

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
