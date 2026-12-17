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
