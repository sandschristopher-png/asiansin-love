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
