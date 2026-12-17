-- =====================================================================
-- 20261218_02_spots.sql        (meetin.asia: Weekly Board + Table Pass)
--
-- Public venues for the Spot Map and for Open Tables. Only cafes, parks and restaurants. Anyone can read a public spot
-- (the Spot Map is public); nobody writes from the client: staff add spots with the service role or the SQL editor.
--
-- SAFE BEFORE CUTOVER: creates a new table only. Touches no existing object. Safe to re-run.
-- =====================================================================
--
-- ---------------------------------------------------------------------------------------------------------
-- VERIFY BEFORE LAUNCH: every seeded coordinate below is an APPROXIMATE public-area centre point, entered by hand
-- and NOT checked on a map. Each row is seeded with coords_verified = false. Before launch, open each one on a map,
-- correct lat/lng to the public entrance or plaza, then run:
--     update public.spots set coords_verified = true where slug = '<slug>';
-- Names are well-known public places (malls' open-air restaurant rows, plazas and parks). No street addresses are
-- stored or invented. Rows to check:
--   cebu-city   : the-walk-it-park, central-bloc-it-park, ayala-center-terraces, banilad-town-centre,
--                 crossroads-banilad, fuente-osmena-circle, plaza-independencia
--   manila      : ayala-triangle-gardens, greenbelt-park, salcedo-park, legazpi-active-park, burgos-circle,
--                 bonifacio-high-street, track-30th, moa-seaside-boulevard
--   phnom-penh  : street-278-bkk1, independence-monument-park, russian-market-ttp, sisowath-quay-riverside,
--                 wat-botum-park, bassac-lane
-- District for bassac-lane is set to 'Other' on purpose: it sits between BKK1 and Tonle Bassac; confirm it.
-- ---------------------------------------------------------------------------------------------------------

begin;

create table if not exists public.spots (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  city text not null check (city in ('cebu-city', 'manila', 'phnom-penh')),
  district text not null,
  name text not null check (char_length(name) between 2 and 80),
  kind text not null check (kind in ('cafe', 'park', 'restaurant')),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  coords_verified boolean not null default false,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  constraint spots_district_matches_city check (
    (city = 'cebu-city'  and district in ('IT Park', 'Ayala/Lahug', 'Banilad', 'Other')) or
    (city = 'manila'     and district in ('Makati', 'BGC', 'Pasay', 'Other')) or
    (city = 'phnom-penh' and district in ('BKK1', 'Toul Tom Poung', 'Riverside', 'Other'))
  )
);

create index if not exists idx_spots_city on public.spots (city) where is_public;

alter table public.spots enable row level security;

drop policy if exists "Anyone reads public spots" on public.spots;
create policy "Anyone reads public spots" on public.spots
  for select to anon, authenticated using (is_public);

revoke all on public.spots from anon, authenticated;
grant select on public.spots to anon, authenticated;

-- Seed (approximate coordinates, see VERIFY BEFORE LAUNCH above).
insert into public.spots (slug, city, district, name, kind, lat, lng, coords_verified) values
  ('the-walk-it-park',          'cebu-city',  'IT Park',        'The Walk, Cebu IT Park',               'restaurant', 10.3290, 123.9050, false),
  ('central-bloc-it-park',      'cebu-city',  'IT Park',        'Central Bloc, Cebu IT Park',           'restaurant', 10.3302, 123.9058, false),
  ('ayala-center-terraces',     'cebu-city',  'Ayala/Lahug',    'The Terraces, Ayala Center Cebu',      'restaurant', 10.3181, 123.9050, false),
  ('banilad-town-centre',       'cebu-city',  'Banilad',        'Banilad Town Centre',                  'restaurant', 10.3428, 123.9128, false),
  ('crossroads-banilad',        'cebu-city',  'Banilad',        'Crossroads Banilad',                   'restaurant', 10.3380, 123.9120, false),
  ('fuente-osmena-circle',      'cebu-city',  'Other',          'Fuente Osmena Circle',                 'park',       10.3115, 123.8933, false),
  ('plaza-independencia',       'cebu-city',  'Other',          'Plaza Independencia',                  'park',       10.2925, 123.9053, false),
  ('ayala-triangle-gardens',    'manila',     'Makati',         'Ayala Triangle Gardens',               'park',       14.5571, 121.0244, false),
  ('greenbelt-park',            'manila',     'Makati',         'Greenbelt Park',                       'park',       14.5526, 121.0213, false),
  ('salcedo-park',              'manila',     'Makati',         'Salcedo Park',                         'park',       14.5603, 121.0228, false),
  ('legazpi-active-park',       'manila',     'Makati',         'Legazpi Active Park',                  'park',       14.5543, 121.0170, false),
  ('burgos-circle',             'manila',     'BGC',            'Burgos Circle',                        'park',       14.5514, 121.0475, false),
  ('bonifacio-high-street',     'manila',     'BGC',            'Bonifacio High Street',                'restaurant', 14.5510, 121.0510, false),
  ('track-30th',                'manila',     'BGC',            'Track 30th',                           'park',       14.5534, 121.0507, false),
  ('moa-seaside-boulevard',     'manila',     'Pasay',          'Seaside Boulevard, Mall of Asia',      'park',       14.5352, 120.9800, false),
  ('street-278-bkk1',           'phnom-penh', 'BKK1',           'Street 278 cafe row, BKK1',            'cafe',       11.5527, 104.9238, false),
  ('independence-monument-park','phnom-penh', 'BKK1',           'Independence Monument park',           'park',       11.5563, 104.9282, false),
  ('russian-market-ttp',        'phnom-penh', 'Toul Tom Poung', 'Russian Market food stalls',           'restaurant', 11.5380, 104.9180, false),
  ('sisowath-quay-riverside',   'phnom-penh', 'Riverside',      'Sisowath Quay riverside walk',         'park',       11.5700, 104.9310, false),
  ('wat-botum-park',            'phnom-penh', 'Riverside',      'Wat Botum Park',                       'park',       11.5620, 104.9320, false),
  ('bassac-lane',               'phnom-penh', 'Other',          'Bassac Lane',                          'restaurant', 11.5490, 104.9300, false)
on conflict (slug) do nothing;

commit;
