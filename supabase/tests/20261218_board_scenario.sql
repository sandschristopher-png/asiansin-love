\set ON_ERROR_STOP 1
create or replace function pg_temp.expect_err(sql text, code text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'EXPECTED % but succeeded: %', code, sql;
exception when others then
  if sqlerrm not like code || '%' then raise exception 'EXPECTED % got %', code, sqlerrm; end if;
  raise notice 'ok error %', code;
end $$;

insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-00000000000c'),('00000000-0000-0000-0000-00000000000d');
insert into public.intro_cards (user_id, display_name, city, district, status, looking_for, languages, intro, is_adult_confirmed, active_until)
select id, 'Member '||right(id::text,1), 'cebu-city', 'IT Park', 'living_here', array['coffee_hangouts'], array['English'], 'Hello there', true, now() + interval '90 days' from auth.users;

do $$ declare v timestamptz; begin
  select active_until into v from intro_cards where user_id='00000000-0000-0000-0000-00000000000a';
  assert v < now() + interval '7 days 1 minute' and v > now() + interval '6 days 23 hours', 'insert forced active_until';
  update intro_cards set active_until = now() + interval '1 year', intro='edited' where user_id='00000000-0000-0000-0000-00000000000a';
  select active_until into v from intro_cards where user_id='00000000-0000-0000-0000-00000000000a';
  assert v < now() + interval '8 days', 'direct update cannot extend';
  update intro_cards set active_until = now() - interval '1 hour' where user_id='00000000-0000-0000-0000-00000000000d';
  select active_until into v from intro_cards where user_id='00000000-0000-0000-0000-00000000000d';
  assert v > now(), 'direct update cannot shorten either';
  raise notice 'ok active_until guard';
end $$;

select pg_temp.expect_err($q$insert into intro_cards (user_id, display_name, city, district, status, looking_for, languages, intro, is_adult_confirmed) values ('00000000-0000-0000-0000-00000000000a','x','cebu-city','IT Park','living_here',array['open_to_dating'],array['English'],'x',true)$q$, 'new row for relation "intro_cards" violates');

-- still_around via authenticated role
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
set role authenticated;
select pg_temp.expect_err($q$update public.intro_cards set intro='hack' where user_id = auth.uid()$q$, 'permission denied');
select pg_temp.expect_err($q$insert into public.member_trust (user_id, met_irl_count) values (auth.uid(), 99)$q$, 'permission denied');
select pg_temp.expect_err($q$insert into public.subscriptions (user_id, stripe_customer_id, status) values (auth.uid(), 'cus_x', 'active')$q$, 'permission denied');
select pg_temp.expect_err($q$select public.has_local_pass(auth.uid())$q$, 'permission denied');
select pg_temp.expect_err($q$select public.create_hangout_table(auth.uid(), null, 'x', current_date, 'morning', 'one_on_one', 'coffee_hangouts', null)$q$, 'permission denied');
select (public.still_around() > now() + interval '6 days') as still_around_ok;
reset role;
set role anon;
select pg_temp.expect_err('select * from public.intro_cards', 'permission denied');
select pg_temp.expect_err('select * from public.hangout_tables', 'permission denied');
select count(*) >= 0 as anon_board_ok from public.public_board('cebu-city');
select count(*) = 7 as anon_spots_ok from public.spots where city='cebu-city';
reset role;

-- tables
do $$ declare t hangout_tables; s uuid; m uuid; begin
  select id into s from spots where slug='the-walk-it-park';
  select id into m from spots where slug='burgos-circle';
  t := create_hangout_table('00000000-0000-0000-0000-00000000000a', s, 'Coffee after work', ((now() at time zone 'Asia/Manila')::date + 1), 'morning', 'small_3_4', 'coffee_hangouts', null);
  assert t.code ~ '^IT-', 'code prefix';
  assert t.starts_at = (((now() at time zone 'Asia/Manila')::date + 1) + time '08:00') at time zone 'Asia/Manila', 'starts 08:00 local';
  perform set_config('test.table', t.id::text, false);
  perform set_config('test.spot', s::text, false);
  perform set_config('test.mspot', m::text, false);
  raise notice 'ok table % % %', t.code, t.starts_at, t.ends_at;
end $$;
select pg_temp.expect_err(format($q$select create_hangout_table('00000000-0000-0000-0000-00000000000a', %L, 'Second', current_date + 2, 'evening', 'one_on_one', 'coffee_hangouts', null)$q$, current_setting('test.spot')), 'ONE_ACTIVE_TABLE');
select pg_temp.expect_err(format($q$select create_hangout_table('00000000-0000-0000-0000-00000000000b', %L, 'Manila one', current_date + 2, 'evening', 'one_on_one', 'coffee_hangouts', null)$q$, current_setting('test.mspot')), 'TABLE_HOME_CITY_ONLY');
select pg_temp.expect_err(format($q$select create_hangout_table('00000000-0000-0000-0000-00000000000b', %L, 'Too far', current_date + 20, 'evening', 'one_on_one', 'coffee_hangouts', null)$q$, current_setting('test.spot')), 'TABLE_BAD_DATE');

-- local pass lifts limits
insert into subscriptions (user_id, stripe_customer_id, stripe_subscription_id, status, plan, current_period_end) values ('00000000-0000-0000-0000-00000000000a', 'cus_A1', 'sub_A1', 'active', 'monthly', now() + interval '20 days');
select (create_hangout_table('00000000-0000-0000-0000-00000000000a', current_setting('test.mspot')::uuid, 'Manila coffee', ((now() at time zone 'Asia/Manila')::date + 2), 'evening', 'one_on_one', 'new_in_town', null)).code as local_pass_second_table;
update subscriptions set status = 'canceled' where user_id = '00000000-0000-0000-0000-00000000000a';

-- seats
select request_seat('00000000-0000-0000-0000-00000000000b', current_setting('test.table')::uuid) as req_b \gset
select request_seat('00000000-0000-0000-0000-00000000000c', current_setting('test.table')::uuid) as req_c \gset
select pg_temp.expect_err(format($q$select request_seat('00000000-0000-0000-0000-00000000000b', %L)$q$, current_setting('test.table')), 'SEAT_ALREADY_REQUESTED');
select pg_temp.expect_err(format($q$select request_seat('00000000-0000-0000-0000-00000000000a', %L)$q$, current_setting('test.table')), 'OWN_TABLE');
select pg_temp.expect_err(format($q$select decide_seat('00000000-0000-0000-0000-00000000000b', %L, true)$q$, :'req_b'), 'NOT_HOST');
select decide_seat('00000000-0000-0000-0000-00000000000a', :'req_b', true) as pass \gset
select decide_seat('00000000-0000-0000-0000-00000000000a', :'req_c', true) = :'pass'::uuid as same_pass;
select seats_taken = 3 as seats_ok from public_board('cebu-city') where id = current_setting('test.table')::uuid;

-- checkin outside window
select pg_temp.expect_err(format($q$select confirm_checkin(%L, '00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a', true)$q$, :'pass'), 'CHECKIN_OUTSIDE_WINDOW');
update table_passes set starts_at = now() - interval '1 hour', ends_at = now() + interval '1 hour' where id = :'pass';
select pg_temp.expect_err(format($q$select confirm_checkin(%L, '00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000a', true)$q$, :'pass'), 'CHECKIN_NOT_PARTICIPANT');
select pg_temp.expect_err(format($q$select confirm_checkin(%L, '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', true)$q$, :'pass'), 'CHECKIN_SAME_MEMBER');
select confirm_checkin(:'pass', '00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a', true) as first_checkin;
select confirm_checkin(:'pass', '00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a', false) as repeat_checkin;
select user_id, met_irl_count from member_trust order by user_id;
select location_verified as b_location_verified from pass_participants where pass_id = :'pass' and user_id = '00000000-0000-0000-0000-00000000000b';

-- same pair, new intro pass within 7 days: no credit
select send_say_hi('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b', 'coffee_this_week', 'see you') as intro \gset
select respond_say_hi('00000000-0000-0000-0000-00000000000b', :'intro', true) as ipass \gset
select pg_temp.expect_err(format($q$select confirm_checkin(%L, '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b', true)$q$, :'ipass'), 'CHECKIN_OUTSIDE_WINDOW');
update table_passes set starts_at = now() - interval '1 hour', ends_at = now() + interval '1 hour', spot_id = current_setting('test.spot')::uuid where id = :'ipass';
select (confirm_checkin(:'ipass', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b', true)->>'credited') = 'false' as farming_blocked;

-- no-show
select pg_temp.expect_err(format($q$select mark_no_show(%L, '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000c')$q$, :'pass'), 'NO_SHOW_OUTSIDE_WINDOW');
update table_passes set starts_at = now() - interval '3 hour', ends_at = now() - interval '1 hour' where id = :'pass';
select pg_temp.expect_err(format($q$select mark_no_show(%L, '00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000c')$q$, :'pass'), 'NOT_HOST');
select pg_temp.expect_err(format($q$select mark_no_show(%L, '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b')$q$, :'pass'), 'NO_SHOW_CHECKED_IN');
select mark_no_show(:'pass', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000c') as first_no_show;
select pg_temp.expect_err(format($q$select mark_no_show(%L, '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000c')$q$, :'pass'), 'NO_SHOW_ALREADY_MARKED');
-- second no-show on another table hosted by D
do $$ declare t hangout_tables; r uuid; p uuid; begin
  t := create_hangout_table('00000000-0000-0000-0000-00000000000d', current_setting('test.spot')::uuid, 'Walk', ((now() at time zone 'Asia/Manila')::date + 3), 'afternoon', 'one_on_one', 'activities_walks', null);
  r := request_seat('00000000-0000-0000-0000-00000000000c', t.id);
  p := decide_seat('00000000-0000-0000-0000-00000000000d', r, true);
  update table_passes set starts_at = now() - interval '5 hour', ends_at = now() - interval '2 hour' where id = p;
  raise notice 'second no-show: %', mark_no_show(p, '00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000c');
  assert (select status from hangout_tables where id = t.id) = 'full', 'one_on_one full after 1 approval';
end $$;
select cooldown_until > now() + interval '6 days' as cooldown_set from member_trust where user_id = '00000000-0000-0000-0000-00000000000c';
do $$ declare t hangout_tables; begin
  t := create_hangout_table('00000000-0000-0000-0000-00000000000b', current_setting('test.spot')::uuid, 'Lunch', ((now() at time zone 'Asia/Manila')::date + 4), 'afternoon', 'small_5_6', 'friends_locals', null);
  perform set_config('test.btable', t.id::text, false);
end $$;
select pg_temp.expect_err(format($q$select request_seat('00000000-0000-0000-0000-00000000000c', %L)$q$, current_setting('test.btable')), 'SEAT_COOLDOWN');

-- say hi daily limit (D sends 3, 4th fails)
select send_say_hi('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000a', 'favorite_spots', null) is not null;
select send_say_hi('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000b', 'favorite_spots', null) is not null;
select pg_temp.expect_err($q$select send_say_hi('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000b', 'favorite_spots', null)$q$, 'INTRO_ALREADY_OPEN');
select send_say_hi('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000c', 'favorite_spots', null) is not null;
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000e');
insert into intro_cards (user_id, display_name, city, district, status, looking_for, languages, intro, is_adult_confirmed) values ('00000000-0000-0000-0000-00000000000e','Eve','manila','BGC','visiting',array['new_in_town','activities_walks'],array['English','Tagalog'],'hi',true);
select pg_temp.expect_err($q$select send_say_hi('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000e', 'favorite_spots', null)$q$, 'INTRO_DAILY_LIMIT');

-- pass notes rate limit
select post_pass_note(:'pass', '00000000-0000-0000-0000-00000000000a', 'Grabbing the corner table') is not null as note1;
select pg_temp.expect_err(format($q$select post_pass_note(%L, '00000000-0000-0000-0000-00000000000a', 'again')$q$, :'pass'), 'NOTE_TOO_FAST');
select pg_temp.expect_err(format($q$select post_pass_note(%L, '00000000-0000-0000-0000-00000000000d', 'not mine')$q$, :'pass'), 'PASS_NOT_FOUND');

-- reports: 2 unique reporters hide
select report_content('00000000-0000-0000-0000-00000000000b', 'intro_card', '00000000-0000-0000-0000-00000000000e', 'scam_or_money', null, false)->>'hidden' as h1;
select report_content('00000000-0000-0000-0000-00000000000b', 'intro_card', '00000000-0000-0000-0000-00000000000e', 'scam_or_money', null, false)->>'hidden' as h1_dup;
select report_content('00000000-0000-0000-0000-00000000000c', 'intro_card', '00000000-0000-0000-0000-00000000000e', 'harassment', null, true)->>'hidden' as h2;
select moderation_status from intro_cards where user_id='00000000-0000-0000-0000-00000000000e';
select is_pair_blocked('00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-00000000000c') as pair_blocked;
select count(*) as fraud_contacts from fraud_ban_contacts('00000000-0000-0000-0000-00000000000c');
select tables_open, people_around, tables_wrapped from board_counts('cebu-city');

-- admin queue (20261218_10): restore, remove, ban
select (resolve_content_reports('00000000-0000-0000-0000-00000000000d', 'intro_card', '00000000-0000-0000-0000-00000000000e', 'restore')->>'resolved')::int = 2 as restore_closed_both;
select moderation_status = 'active' as restored from intro_cards where user_id='00000000-0000-0000-0000-00000000000e';
select count(*) = 2 as dismissed from content_reports where target_id='00000000-0000-0000-0000-00000000000e' and status='dismissed' and resolution='restore';
select pg_temp.expect_err($q$select resolve_content_reports('00000000-0000-0000-0000-00000000000d', 'intro_card', '00000000-0000-0000-0000-00000000000e', 'nuke')$q$, 'REPORT_ACTION_INVALID');
select pg_temp.expect_err($q$select resolve_content_reports('00000000-0000-0000-0000-00000000000d', 'table', gen_random_uuid(), 'remove')$q$, 'REPORT_TARGET_NOT_FOUND');
select id as note_id from pass_notes order by created_at limit 1 \gset
select report_content('00000000-0000-0000-0000-00000000000b', 'pass_note', :'note_id', 'off_platform_push', null, false)->>'hidden' as note_report;
select report_content('00000000-0000-0000-0000-00000000000b', 'member', '00000000-0000-0000-0000-00000000000a', 'scam_or_money', null, false)->>'hidden' as member_report;
select (resolve_content_reports('00000000-0000-0000-0000-00000000000d', 'pass_note', :'note_id', 'ban')->>'resolved')::int = 2 as ban_closed_all_against_member;
select status = 'hidden' as note_hidden from pass_notes where id = :'note_id';
select count(*) = 0 as none_open_against_a from content_reports where reported_user_id='00000000-0000-0000-0000-00000000000a' and status='open';
set role authenticated;
select pg_temp.expect_err($q$select resolve_content_reports(auth.uid(), 'member', auth.uid(), 'restore')$q$, 'permission denied');
reset role;

-- RLS: B sees own pass, D does not
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
set role authenticated;
select count(*) = 1 as b_sees_pass from table_passes where id = :'pass';
select count(*) as b_sees_notes from pass_notes;
reset role;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000d';
set role authenticated;
select count(*) = 0 as d_cannot_see_pass from table_passes where id = :'pass';
reset role;
