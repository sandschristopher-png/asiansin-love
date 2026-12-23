-- Phase 1B: give up a seat, waitlist, "down to 2" notice, reschedule, unused traveler pass column.
-- Safe to run again. No table or column is dropped and no existing row changes.
begin;

-- TODO: members can edit their own profiles row. Lock visiting_pass_until against direct member edits
-- (add it to a guard trigger on profiles) before it is ever used to gate access. Unused today.
alter table public.profiles
  add column if not exists visiting_pass_until timestamptz;

alter table public.hangout_tables
  add column if not exists waitlist_slots integer not null default 2,
  add column if not exists dropped_to_two_at timestamptz;

alter table public.hangout_tables drop constraint if exists hangout_tables_waitlist_slots_check;
alter table public.hangout_tables add constraint hangout_tables_waitlist_slots_check
  check (waitlist_slots between 0 and 2);

alter table public.seat_requests drop constraint if exists seat_requests_status_check;
alter table public.seat_requests add constraint seat_requests_status_check
  check (status in ('pending', 'approved', 'declined', 'withdrawn', 'waitlisted'));

-- Join the waitlist of a full meetup. Same checks as asking for a seat.
create or replace function public.join_waitlist(p_user uuid, p_table uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_table public.hangout_tables;
  v_id uuid;
begin
  select * into v_table from public.hangout_tables where id = p_table for update;
  if v_table.id is null or v_table.status <> 'full' or v_table.ends_at <= now()
     or public.is_pair_blocked(p_user, v_table.host_id) then
    raise exception 'WAITLIST_NOT_OPEN' using errcode = 'P0001';
  end if;
  if v_table.host_id = p_user then
    raise exception 'OWN_TABLE' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.intro_cards where user_id = p_user and moderation_status = 'active') then
    raise exception 'INTRO_CARD_REQUIRED' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.member_trust where user_id = p_user and cooldown_until > now()) then
    raise exception 'SEAT_COOLDOWN' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.seat_requests
              where table_id = p_table and requester_id = p_user and status <> 'withdrawn') then
    raise exception 'SEAT_ALREADY_REQUESTED' using errcode = 'P0001';
  end if;
  if (select count(*) from public.seat_requests where table_id = p_table and status = 'waitlisted')
     >= v_table.waitlist_slots then
    raise exception 'WAITLIST_FULL' using errcode = 'P0001';
  end if;

  insert into public.seat_requests (table_id, requester_id, status)
  values (p_table, p_user, 'waitlisted')
  on conflict (table_id, requester_id) do update
    set status = 'waitlisted', created_at = now(), decided_at = null
  returning id into v_id;
  return v_id;
end;
$$;

-- An approved guest gives up the seat. The seat reopens, and anyone waitlisted becomes a normal
-- request, so the host still approves every guest.
create or replace function public.leave_seat(p_user uuid, p_table uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_table public.hangout_tables;
  v_pass uuid;
  v_going integer;
  v_promoted uuid[];
begin
  select * into v_table from public.hangout_tables where id = p_table for update;
  if v_table.id is null or v_table.status not in ('open', 'full') or v_table.ends_at <= now() then
    raise exception 'TABLE_NOT_OPEN' using errcode = 'P0001';
  end if;
  select id into v_pass from public.table_passes where table_id = p_table;
  if exists (select 1 from public.pass_participants
              where pass_id = v_pass and user_id = p_user and checked_in_at is not null) then
    raise exception 'SEAT_CHECKED_IN' using errcode = 'P0001';
  end if;

  update public.seat_requests set status = 'withdrawn', decided_at = now()
   where table_id = p_table and requester_id = p_user and status = 'approved';
  if not found then
    raise exception 'NO_SEAT_TO_LEAVE' using errcode = 'P0001';
  end if;
  delete from public.pass_participants where pass_id = v_pass and user_id = p_user and role = 'guest';

  with moved as (
    update public.seat_requests set status = 'pending'
     where table_id = p_table and status = 'waitlisted'
    returning requester_id
  )
  select coalesce(array_agg(requester_id), '{}') into v_promoted from moved;

  select 1 + count(*) into v_going from public.seat_requests where table_id = p_table and status = 'approved';
  update public.hangout_tables
     set status = 'open',
         dropped_to_two_at = case when v_going = 2 then now() else dropped_to_two_at end
   where id = p_table;

  return jsonb_build_object('going', v_going, 'host_id', v_table.host_id, 'promoted', to_jsonb(v_promoted));
end;
$$;

-- The host moves a meetup to another day or time. The pass and its check in window move with it.
create or replace function public.reschedule_meetup(p_host uuid, p_table uuid, p_event_date date, p_time_slot text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_table public.hangout_tables;
  v_today date;
  v_bounds record;
begin
  select * into v_table from public.hangout_tables where id = p_table for update;
  if v_table.id is null or v_table.status not in ('open', 'full') or v_table.ends_at <= now() then
    raise exception 'TABLE_NOT_OPEN' using errcode = 'P0001';
  end if;
  if v_table.host_id <> p_host then
    raise exception 'NOT_HOST' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.pass_participants pp join public.table_passes tp on tp.id = pp.pass_id
              where tp.table_id = p_table and pp.checked_in_at is not null) then
    raise exception 'PASS_LOCKED' using errcode = 'P0001';
  end if;
  v_today := (now() at time zone public.city_time_zone(v_table.city))::date;
  if p_event_date is null or p_event_date < v_today or p_event_date > v_today + 13 then
    raise exception 'TABLE_BAD_DATE' using errcode = 'P0001';
  end if;
  select * into v_bounds from public.slot_bounds(p_event_date, p_time_slot, v_table.city);
  if v_bounds.ends_at <= now() then
    raise exception 'TABLE_SLOT_PASSED' using errcode = 'P0001';
  end if;

  update public.hangout_tables
     set event_date = p_event_date, time_slot = p_time_slot,
         starts_at = v_bounds.starts_at, ends_at = v_bounds.ends_at, dropped_to_two_at = null
   where id = p_table;
  update public.table_passes
     set starts_at = v_bounds.starts_at, ends_at = v_bounds.ends_at
   where table_id = p_table;
end;
$$;

-- Only the site's server may call these.
revoke all on function public.join_waitlist(uuid, uuid) from public, anon, authenticated;
revoke all on function public.leave_seat(uuid, uuid) from public, anon, authenticated;
revoke all on function public.reschedule_meetup(uuid, uuid, date, text) from public, anon, authenticated;
grant execute on function public.join_waitlist(uuid, uuid) to service_role;
grant execute on function public.leave_seat(uuid, uuid) to service_role;
grant execute on function public.reschedule_meetup(uuid, uuid, date, text) to service_role;

commit;
