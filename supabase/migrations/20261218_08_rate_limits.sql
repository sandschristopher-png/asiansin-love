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
