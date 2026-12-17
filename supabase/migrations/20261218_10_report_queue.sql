-- =====================================================================
-- 20261218_10_report_queue.sql          (meetin.asia: Weekly Board + Table Pass)
--
--   Admin queue for content_reports (app/admin/reports). Reports are grouped by target; staff resolve a whole target
--   at once through resolve_content_reports(), called by app/api/admin/content-reports with the service role:
--     restore   un-hides the target (tables come back as open or full, and only if they have not ended yet);
--               its open reports become 'dismissed'.
--     remove    keeps the target hidden (hides it if it was still visible); its open reports become 'actioned'.
--     ban       removes the target and closes every open report against the reported member as 'actioned'.
--               The route then bans the account and calls fraud_ban_contacts() for the fraud_ban notices.
--   Adds resolved_by / resolved_at / resolution to content_reports for the audit trail.
--
-- SAFE BEFORE CUTOVER: additive only. Safe to re-run. Run after 20261218_07.
-- =====================================================================

begin;

alter table public.content_reports add column if not exists resolved_by uuid references auth.users(id) on delete set null;
alter table public.content_reports add column if not exists resolved_at timestamptz;
alter table public.content_reports add column if not exists resolution text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'content_reports_resolution_check') then
    alter table public.content_reports
      add constraint content_reports_resolution_check check (resolution is null or resolution in ('restore', 'remove', 'ban'));
  end if;
end;
$$;

create or replace function public.resolve_content_reports(
  p_admin uuid,
  p_kind text,
  p_target uuid,
  p_action text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reported uuid;
  v_resolved integer := 0;
begin
  if p_kind not in ('intro_card', 'table', 'pass_note', 'member') then
    raise exception 'REPORT_KIND_INVALID' using errcode = 'P0001';
  end if;
  if p_action not in ('restore', 'remove', 'ban') then
    raise exception 'REPORT_ACTION_INVALID' using errcode = 'P0001';
  end if;

  select reported_user_id into v_reported
    from public.content_reports
   where target_kind = p_kind and target_id = p_target
   order by created_at desc
   limit 1;
  if v_reported is null then
    raise exception 'REPORT_TARGET_NOT_FOUND' using errcode = 'P0001';
  end if;

  if p_action = 'restore' then
    if p_kind = 'intro_card' then
      update public.intro_cards set moderation_status = 'active' where user_id = p_target and moderation_status = 'hidden';
    elsif p_kind = 'table' then
      update public.hangout_tables t
         set status = case
               when (select count(*) from public.seat_requests r where r.table_id = t.id and r.status = 'approved') >= t.seats_total - 1
                 then 'full'
               else 'open'
             end
       where t.id = p_target and t.status = 'hidden' and t.ends_at > now();
    elsif p_kind = 'pass_note' then
      update public.pass_notes set status = 'visible' where id = p_target and status = 'hidden';
    elsif p_kind = 'member' then
      update public.intro_cards set moderation_status = 'active' where user_id = p_target and moderation_status = 'hidden';
      update public.hangout_tables t
         set status = case
               when (select count(*) from public.seat_requests r where r.table_id = t.id and r.status = 'approved') >= t.seats_total - 1
                 then 'full'
               else 'open'
             end
       where t.host_id = p_target and t.status = 'hidden' and t.ends_at > now();
    end if;

    update public.content_reports
       set status = 'dismissed', resolved_by = p_admin, resolved_at = now(), resolution = 'restore'
     where target_kind = p_kind and target_id = p_target and status = 'open';
    get diagnostics v_resolved = row_count;
  else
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

    if p_action = 'ban' then
      update public.content_reports
         set status = 'actioned', resolved_by = p_admin, resolved_at = now(), resolution = 'ban'
       where reported_user_id = v_reported and status = 'open';
    else
      update public.content_reports
         set status = 'actioned', resolved_by = p_admin, resolved_at = now(), resolution = 'remove'
       where target_kind = p_kind and target_id = p_target and status = 'open';
    end if;
    get diagnostics v_resolved = row_count;
  end if;

  return jsonb_build_object('reported_user_id', v_reported, 'resolved', v_resolved);
end;
$$;

revoke all on function public.resolve_content_reports(uuid, text, uuid, text) from public, anon, authenticated;
grant execute on function public.resolve_content_reports(uuid, text, uuid, text) to service_role;

commit;
