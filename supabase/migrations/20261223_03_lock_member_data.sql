-- Lock old member data. Safe to run again. No table, column, row or file is deleted.

-- 1. profiles: members read and edit only their own row. The site reads other rows with the service role.
drop policy if exists "Members can view profiles" on public.profiles;
drop policy if exists "Public profiles are viewable by authenticated users" on public.profiles;
drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
drop policy if exists "Public profiles are viewable when active or own profile" on public.profiles;
drop policy if exists "Members read their own profile" on public.profiles;
create policy "Members read their own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- 2. Old functions that return other members' details. Nothing on the site calls them.
revoke all on function public.get_discover_profiles(integer, integer) from public, anon, authenticated;
revoke all on function public.get_sparked_you_profiles() from public, anon, authenticated;
revoke all on function public.get_visited_you_profiles() from public, anon, authenticated;

-- 3. Old private messages: server only, and off the live feed. The rows stay.
revoke all on table public.messages from public, anon, authenticated;
revoke all on table public.message_reactions from public, anon, authenticated;
do $$
declare
  t text;
begin
  foreach t in array array['messages', 'message_reactions'] loop
    if exists (select 1 from pg_publication_tables
                where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime drop table public.%I', t);
    end if;
  end loop;
end;
$$;

-- 4. Members cannot set their own visiting_pass_until. Same function as before with one column added.
create or replace function public.guard_profile_protected_columns()
returns trigger
language plpgsql
security invoker
set search_path to 'public'
as $function$
declare
  protected_cols text[] := array[
    'is_admin','is_plus','plus_enabled','membership_tier',
    'is_verified','verification_status','verified_at',
    'avatar_status','avatar_approved_at',
    'reputation_score','reputation_tier',
    'travel_city','travel_country',
    'location_verified_at',
    'visiting_pass_until'
  ];
  fallback_defaults jsonb := jsonb_build_object(
    'is_admin', false, 'is_plus', false, 'plus_enabled', false,
    'is_verified', false, 'reputation_score', 100, 'reputation_tier', 'Standard'
  );
  new_j jsonb := to_jsonb(NEW);
  old_j jsonb;
  col text;
  expr text;
  val jsonb;
begin
  -- Trusted contexts: no end-user JWT, or the service role.
  if auth.uid() is null or coalesce(auth.role(), '') = 'service_role' then
    return NEW;
  end if;

  if TG_OP = 'UPDATE' then
    old_j := to_jsonb(OLD);
    foreach col in array protected_cols loop
      if new_j ? col then
        new_j := jsonb_set(new_j, array[col], coalesce(old_j -> col, 'null'::jsonb));
      end if;
    end loop;

    -- 'gps_verified' can only be granted by the server.
    if new_j ? 'location_source'
       and new_j ->> 'location_source' = 'gps_verified'
       and (old_j ->> 'location_source') is distinct from 'gps_verified' then
      new_j := jsonb_set(new_j, '{location_source}',
                         coalesce(old_j -> 'location_source', '"self_reported"'::jsonb));
    end if;
  else
    -- INSERT by a member: protected columns start from their safe defaults.
    foreach col in array protected_cols loop
      if new_j ? col then
        select pg_get_expr(d.adbin, d.adrelid) into expr
          from pg_attrdef d
          join pg_attribute a on a.attrelid = d.adrelid and a.attnum = d.adnum
         where d.adrelid = 'public.profiles'::regclass and a.attname = col;
        if expr is not null then
          execute format('select to_jsonb(%s)', expr) into val;
        else
          val := coalesce(fallback_defaults -> col, 'null'::jsonb);
        end if;
        new_j := jsonb_set(new_j, array[col], coalesce(val, 'null'::jsonb));
      end if;
    end loop;

    if new_j ? 'location_source' and new_j ->> 'location_source' = 'gps_verified' then
      new_j := jsonb_set(new_j, '{location_source}', '"self_reported"'::jsonb);
    end if;
  end if;

  NEW := jsonb_populate_record(NEW, new_j);
  return NEW;
end;
$function$;

-- 5. Old photo and voice buckets become private, so their public links stop working. Every file stays.
update storage.buckets set public = false
 where id in ('photos', 'user_photos', 'moment-photos', 'avatars', 'profile-photos', 'voice-intros') and public;
drop policy if exists "Public read photos" on storage.objects;
drop policy if exists "public read user photos" on storage.objects;
drop policy if exists "Moment photos are publicly readable" on storage.objects;
drop policy if exists "Photo bucket public viewing" on storage.objects;
drop policy if exists "Allow public read access to avatars" on storage.objects;
drop policy if exists "Public avatars are viewable by everyone" on storage.objects;

-- 6. Old travel plans: any member could read everyone's. The member's own policy stays.
drop policy if exists "Public trips are viewable by everyone" on public.user_trips;
