-- Admin "confirm report" and the network risk check call apply_moderation_penalty with five named values. Two versions
-- accept those five, so Postgres refuses the call as "not unique" and no penalty is ever applied.
-- 1. Keeps the version that can also record who acted, and removes its near copy.
-- 2. The guard on profiles only reads the older request.jwt.claim.role setting. When the API sends the newer one, the guard
--    takes the server for a member and puts the old score back. It now asks auth.role(), which reads both. Members stay blocked.
-- No table or row changes. Safe to run again.
begin;

create or replace function public.apply_moderation_penalty(
  p_user_id uuid,
  p_deduction integer,
  p_action text,
  p_category text,
  p_flagged text,
  p_actor_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_points integer := greatest(0, coalesce(p_deduction, 0));
begin
  insert into public.moderation_log (user_id, actor_id, category, action, flagged_text, points_deducted)
  values (p_user_id, p_actor_id, coalesce(p_category, 'general'), coalesce(p_action, 'warn'), p_flagged, v_points);

  update public.profiles
     set reputation_score = greatest(0, coalesce(reputation_score, 100) - v_points)
   where id = p_user_id;
end;
$$;

drop function if exists public.apply_moderation_penalty(uuid, integer, text, text, text);

create or replace function public.protect_profile_moderation_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' and session_user not in ('postgres', 'supabase_admin') then
    new.solicitation_strikes := old.solicitation_strikes;
    new.reputation_score := old.reputation_score;
    new.visibility_status := old.visibility_status;
    new.edit_locked_until := old.edit_locked_until;
    new.vpn_flagged := old.vpn_flagged;
  end if;
  return new;
end;
$$;

-- Only the site's server may call this.
revoke all on function public.apply_moderation_penalty(uuid, integer, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.apply_moderation_penalty(uuid, integer, text, text, text, uuid) to service_role;

notify pgrst, 'reload schema';

commit;
