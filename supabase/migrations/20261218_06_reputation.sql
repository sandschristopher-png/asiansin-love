-- =====================================================================
-- 20261218_06_reputation.sql        (meetin.asia: Weekly Board + Table Pass)
--
-- Met IRL check-ins and no-shows. Both functions are service-role only: the server route verifies the rotating 60-second
-- HMAC code (lib/pass/token.ts) and computes location_verified (distance to the venue, about 300 m) before calling them.
--
--   confirm_checkin(pass, scanner, shower, location_verified)
--     * both members must be participants of the pass, and different people
--     * now() must be inside the pass's time window (starts_at to ends_at); a table pass whose table was cancelled or
--       hidden is refused
--     * marks both checked in (location_verified is stored for the scanner only, as a boolean)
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

create or replace function public.confirm_checkin(p_pass uuid, p_scanner uuid, p_shower uuid, p_location_verified boolean)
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
     set checked_in_at = coalesce(checked_in_at, now()),
         location_verified = location_verified or coalesce(p_location_verified, false)
   where pass_id = p_pass and user_id = p_scanner;
  update public.pass_participants
     set checked_in_at = coalesce(checked_in_at, now())
   where pass_id = p_pass and user_id = p_shower;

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

revoke all on function public.confirm_checkin(uuid, uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.mark_no_show(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.confirm_checkin(uuid, uuid, uuid, boolean) to service_role;
grant execute on function public.mark_no_show(uuid, uuid, uuid) to service_role;

commit;
