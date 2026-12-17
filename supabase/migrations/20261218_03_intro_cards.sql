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
