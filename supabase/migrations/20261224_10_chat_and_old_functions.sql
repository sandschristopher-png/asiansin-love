-- NOT APPLIED YET. FOR REVIEW. Group chat limits, and older functions tightened. No table, column or row changes.
-- Run AFTER the site code that deletes accounts through the server is live: section 3 closes the old way in.
-- Independent of 20261224_08. Safe to run again.
begin;

-- 1. Group chat. Only people on the pass can post (host and approved guests), nothing after the meetup's time slot or on a
--    cancelled or hidden meetup, and up to 60 messages a day, 2 seconds apart (was 20 and 5, set for short notes).
create or replace function public.post_pass_note(p_pass uuid, p_sender uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
  v_last timestamptz;
  v_id uuid;
begin
  if not public.is_pass_participant(p_pass, p_sender) then
    raise exception 'PASS_NOT_FOUND' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.table_passes p join public.hangout_tables t on t.id = p.table_id
     where p.id = p_pass and p.kind = 'table' and (p.ends_at <= now() or t.status in ('cancelled', 'hidden'))
  ) then
    raise exception 'CHAT_ARCHIVED' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtext('passnote:' || p_pass::text || ':' || p_sender::text));

  select count(*), max(created_at) into v_count, v_last from public.pass_notes
   where pass_id = p_pass and sender_id = p_sender and created_at > now() - interval '24 hours';
  if v_count >= 60 then
    raise exception 'NOTE_DAILY_LIMIT' using errcode = 'P0001';
  end if;
  if v_last is not null and v_last > now() - interval '2 seconds' then
    raise exception 'NOTE_TOO_FAST' using errcode = 'P0001';
  end if;

  insert into public.pass_notes (pass_id, sender_id, body) values (p_pass, p_sender, btrim(p_body))
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.post_pass_note(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.post_pass_note(uuid, uuid, text) to service_role;

-- 2. Older functions run with a fixed search path, so nobody can slip a look-alike table or function in front of the real
--    one. Their code does not change. Extension functions are left alone.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig from pg_proc p
     where p.pronamespace = 'public'::regnamespace and p.prokind in ('f', 'p')
       and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')
       and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
  loop
    execute format('alter routine %s set search_path = public, pg_temp', f.sig);
  end loop;
end $$;

-- 3. Accounts are deleted by the site's server only, which cancels Local Pass and gives up seats first. A member calling this
--    directly would skip both.
do $$
begin
  if to_regprocedure('public.delete_user_account()') is not null then
    revoke all on function public.delete_user_account() from public, anon, authenticated;
    grant execute on function public.delete_user_account() to service_role;
  end if;
end $$;

commit;
