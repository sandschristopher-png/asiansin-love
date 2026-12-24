-- NOT APPLIED YET. Safety guardrails: birth year, the age gap, and the seat cap.
-- Run after 20261223_05 (already live), 06 and 07, and before the code that calls set_birth_year goes live.
-- Safe to run again. No table, column or row is dropped, and members already going keep their seats.
begin;

-- 1. A meetup always holds exactly what its size says: Just 2 = 2, Up to 4 = 4, Up to 6 = 6 (host included).
--    decide_seat() counts against seats_total with the meetup row locked, so two approvals cannot share the last seat.
alter table public.hangout_tables drop constraint if exists hangout_tables_seats_match_group;
alter table public.hangout_tables add constraint hangout_tables_seats_match_group
  check (seats_total = public.seats_for_group(group_size));

-- 2. Save a birth year once. Changing it later goes through support, so nobody can move around the age gap.
create or replace function public.set_birth_year(p_user uuid, p_year integer)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_year is null or p_year < 1900 then
    raise exception 'BIRTH_YEAR_INVALID' using errcode = 'P0001';
  end if;
  if p_year > public.latest_birth_year() then
    raise exception 'ADULTS_ONLY' using errcode = 'P0001';
  end if;
  insert into public.member_checks (user_id, birth_year)
  values (p_user, p_year)
  on conflict (user_id) do update
    set birth_year = excluded.birth_year, updated_at = now()
    where public.member_checks.birth_year is null;
end;
$$;

-- 3. Hosting needs an adult birth year.
create or replace function public.guard_meetup_host_age()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.member_checks
     where user_id = new.host_id and birth_year <= public.latest_birth_year()
  ) then
    raise exception 'BIRTH_YEAR_REQUIRED' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_guard_meetup_host_age on public.hangout_tables;
create trigger trg_guard_meetup_host_age
  before insert on public.hangout_tables
  for each row execute function public.guard_meetup_host_age();

-- 4. Asking for a seat, joining the waitlist and being approved all need two adults within the meetup's age gap (20 years).
--    Moving from the waitlist to pending is not checked again: it happens while someone else gives up a seat, and must not
--    stop them. The approval that follows is checked.
create or replace function public.guard_seat_age()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_host integer;
  v_guest integer;
  v_gap integer;
begin
  if tg_op = 'UPDATE' and not (new.status = 'approved' and old.status is distinct from 'approved') then
    return new;
  end if;
  select c.birth_year, t.max_age_gap into v_host, v_gap
    from public.hangout_tables t
    left join public.member_checks c on c.user_id = t.host_id and c.birth_year <= public.latest_birth_year()
   where t.id = new.table_id;
  select birth_year into v_guest from public.member_checks
   where user_id = new.requester_id and birth_year <= public.latest_birth_year();

  if v_guest is null then
    if tg_op = 'UPDATE' then
      raise exception 'GUEST_AGE_MISSING' using errcode = 'P0001';
    end if;
    raise exception 'BIRTH_YEAR_REQUIRED' using errcode = 'P0001';
  end if;
  if v_host is null then
    raise exception 'HOST_AGE_MISSING' using errcode = 'P0001';
  end if;
  if abs(v_host - v_guest) > coalesce(v_gap, 20) then
    raise exception 'AGE_GAP_TOO_WIDE' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_guard_seat_age on public.seat_requests;
create trigger trg_guard_seat_age
  before insert or update of status on public.seat_requests
  for each row execute function public.guard_seat_age();

-- Only the site's server may save a birth year. The guards run as triggers and are never called directly.
revoke all on function public.set_birth_year(uuid, integer) from public, anon, authenticated;
grant execute on function public.set_birth_year(uuid, integer) to service_role;
revoke all on function public.guard_meetup_host_age() from public, anon, authenticated;
revoke all on function public.guard_seat_age() from public, anon, authenticated;

commit;
