-- NOT APPLIED YET. FOR REVIEW. Shared rate limits, and tighter rules on old storage folders and retired tables.
-- Safe to run again. No table, row or file is removed. Sections 2 and 3 only take away access the current site does not use.
begin;

-- 1. One counter per member, action and window. Server only.
create table if not exists public.rate_limits (
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null check (char_length(action) <= 40),
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (user_id, action)
);
alter table public.rate_limits enable row level security;
revoke all on table public.rate_limits from public, anon, authenticated;
grant select, insert, update, delete on table public.rate_limits to service_role;

create or replace function public.hit_rate_limit(p_user uuid, p_action text, p_max integer, p_seconds integer)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  insert into public.rate_limits as r (user_id, action, window_start, hits)
  values (p_user, p_action, now(), 1)
  on conflict (user_id, action) do update
    set hits = case when r.window_start <= now() - make_interval(secs => p_seconds) then 1 else r.hits + 1 end,
        window_start = case when r.window_start <= now() - make_interval(secs => p_seconds) then now() else r.window_start end
  returning r.hits <= p_max;
$$;
revoke all on function public.hit_rate_limit(uuid, text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(uuid, text, integer, integer) to service_role;

-- 2. Old storage rules that let any signed-in member write into anyone's folder, or change any avatar. Rules limited to a
--    member's own folder stay. The site uploads Intro Card photos through its server, which these rules never applied to.
drop policy if exists "Allow users to update own avatar" on storage.objects;
drop policy if exists "Allow authenticated users to upload avatar" on storage.objects;
drop policy if exists "Authenticated users can upload avatars" on storage.objects;
drop policy if exists "Allow authenticated uploads" on storage.objects;
drop policy if exists "Authenticated users can upload voice notes" on storage.objects;

-- 3. Retired chat, sparks, calls and reviews. Members could still write rows directly, past every filter, and read every
--    message reaction. Reading their own old rows still works.
do $$
declare t text;
begin
  foreach t in array array['messages', 'conversations', 'message_reactions', 'sparks', 'call_logs', 'date_reviews'] loop
    if to_regclass('public.' || t) is not null then
      execute format('revoke insert, update, delete on public.%I from anon, authenticated', t);
    end if;
  end loop;
  if to_regclass('public.message_reactions') is not null then
    drop policy if exists message_reactions_select_participants on public.message_reactions;
    drop policy if exists message_reactions_select_own on public.message_reactions;
    create policy message_reactions_select_own on public.message_reactions for select to authenticated using (auth.uid() = user_id);
  end if;
end $$;

commit;
