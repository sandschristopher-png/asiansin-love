-- Seat fixes. Replaces three functions, changes no table and no row. Safe to run again.
-- 1. No "down to 2" notice after the group emptied and someone new joined.
-- 2. A guest cannot give up a seat once the meetup has started.
-- 3. A waitlisted member who blocked the host, or was blocked by them, is not handed to the host.
-- 4. Moving a meetup to the time it already has is refused, so nobody is told twice.
begin;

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
  -- Once it has started the seat stays theirs, so the host can still mark a no-show.
  if v_table.starts_at <= now() then
    raise exception 'SEAT_STARTED' using errcode = 'P0001';
  end if;

  update public.seat_requests set status = 'withdrawn', decided_at = now()
   where table_id = p_table and requester_id = p_user and status = 'approved';
  if not found then
    raise exception 'NO_SEAT_TO_LEAVE' using errcode = 'P0001';
  end if;
  delete from public.pass_participants where pass_id = v_pass and user_id = p_user and role = 'guest';

  -- Anyone who blocked the host, or was blocked by them, while waiting drops off quietly.
  update public.seat_requests set status = 'withdrawn', decided_at = now()
   where table_id = p_table and status = 'waitlisted' and public.is_pair_blocked(requester_id, v_table.host_id);

  with moved as (
    update public.seat_requests set status = 'pending'
     where table_id = p_table and status = 'waitlisted'
    returning requester_id
  )
  select coalesce(array_agg(requester_id), '{}') into v_promoted from moved;

  select 1 + count(*) into v_going from public.seat_requests where table_id = p_table and status = 'approved';
  update public.hangout_tables
     set status = 'open',
         dropped_to_two_at = case when v_going = 2 then now() end
   where id = p_table;

  return jsonb_build_object('going', v_going, 'host_id', v_table.host_id, 'promoted', to_jsonb(v_promoted));
end;
$$;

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

  -- Someone joined, so an earlier "down to 2" mark no longer describes this group.
  update public.hangout_tables set dropped_to_two_at = null where id = v_table.id and dropped_to_two_at is not null;

  if v_approved + 1 >= v_table.seats_total - 1 then
    update public.hangout_tables set status = 'full' where id = v_table.id;
  end if;

  return v_pass;
end;
$$;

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
  if p_event_date = v_table.event_date and p_time_slot = v_table.time_slot then
    raise exception 'TABLE_SAME_TIME' using errcode = 'P0001';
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
revoke all on function public.leave_seat(uuid, uuid) from public, anon, authenticated;
grant execute on function public.leave_seat(uuid, uuid) to service_role;
revoke all on function public.decide_seat(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.decide_seat(uuid, uuid, boolean) to service_role;
revoke all on function public.reschedule_meetup(uuid, uuid, date, text) from public, anon, authenticated;
grant execute on function public.reschedule_meetup(uuid, uuid, date, text) to service_role;

commit;
