-- Add Bangkok as a live city. Safe to run again. No table, column or row is dropped or changed.
begin;

alter table public.intro_cards drop constraint if exists intro_cards_city_check;
alter table public.intro_cards add constraint intro_cards_city_check
  check (city in ('cebu-city', 'manila', 'phnom-penh', 'bangkok'));

alter table public.intro_cards drop constraint if exists intro_cards_district_matches_city;
alter table public.intro_cards add constraint intro_cards_district_matches_city check (
  (city = 'cebu-city' and district in ('IT Park', 'Ayala/Lahug', 'Banilad', 'Other')) or
  (city = 'manila' and district in ('Makati', 'BGC', 'Pasay', 'Other')) or
  (city = 'phnom-penh' and district in ('BKK1', 'Toul Tom Poung', 'Riverside', 'Other')) or
  (city = 'bangkok' and district in ('Asok / Phrom Phong', 'Ari', 'Silom / Sathorn', 'Other'))
);

alter table public.intro_cards drop constraint if exists intro_cards_languages_check;
alter table public.intro_cards add constraint intro_cards_languages_check
  check (cardinality(languages) between 1 and 3
         and languages <@ array['English', 'Tagalog', 'Cebuano', 'Khmer', 'Thai', 'Other']);

alter table public.hangout_tables drop constraint if exists hangout_tables_city_check;
alter table public.hangout_tables add constraint hangout_tables_city_check
  check (city in ('cebu-city', 'manila', 'phnom-penh', 'bangkok'));

alter table public.table_passes drop constraint if exists table_passes_city_check;
alter table public.table_passes add constraint table_passes_city_check
  check (city is null or city in ('cebu-city', 'manila', 'phnom-penh', 'bangkok'));

-- Stays security invoker, as it is live. The empty search_path keeps the Supabase security advisor clean.
create or replace function public.city_time_zone(p_city text)
returns text
language sql
immutable
security invoker
set search_path = ''
as $$
  select case p_city
    when 'cebu-city' then 'Asia/Manila'
    when 'manila' then 'Asia/Manila'
    when 'phnom-penh' then 'Asia/Phnom_Penh'
    when 'bangkok' then 'Asia/Bangkok'
  end;
$$;

-- Same function as today, plus the BK prefix. Without it, Bangkok codes would start with PP.
create or replace function public.new_table_code(p_city text)
returns text
language plpgsql
volatile
security invoker
set search_path = public
as $$
declare
  v_prefix text;
  v_alpha constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code text;
  i int := 0;
begin
  v_prefix := case p_city when 'cebu-city' then 'CB' when 'manila' then 'MN' when 'bangkok' then 'BK' else 'PP' end;
  loop
    v_code := v_prefix || '-'
      || substr(v_alpha, 1 + floor(random() * length(v_alpha))::int, 1)
      || substr(v_alpha, 1 + floor(random() * length(v_alpha))::int, 1);
    exit when not exists (select 1 from public.hangout_tables where code = v_code and ends_at > now());
    i := i + 1;
    if i > 50 then
      raise exception 'TABLE_CODE_EXHAUSTED' using errcode = 'P0001';
    end if;
  end loop;
  return v_code;
end;
$$;

commit;
