// Weekly Board suite: 7-day expiry filter, slot windows, booking window, no-show window and cooldown, chip validation,
// and that lib/markets.ts agrees with the database constraints in the 20261218 migrations.
// Run: node scripts/test-board.mjs
import fs from 'node:fs';
import { loadLib } from './lib/load-ts.mjs';

const expiry = await loadLib('board/expiry');
const noShow = await loadLib('board/noShow');
const markets = await loadLib('markets');
const webp = await loadLib('board/webp');
const place = await loadLib('board/place');
const maps = await loadLib('board/maps');
const search = await loadLib('board/search');

let passed = 0;
const failures = [];
function check(name, ok, detail = '') {
  if (ok) passed++;
  else failures.push(`${name}${detail ? ` -> ${detail}` : ''}`);
}
const at = (iso) => new Date(iso);
const H = 3600 * 1000;
const D = 24 * H;

// --- Meetup search ------------------------------------------------------------------------------------------------
{
  const rows = [
    { id: 'a', title: 'Coffee and board games', place: 'Bonifacio High Street, BGC' },
    { id: 'b', title: 'Friday movie', place: 'Ayala Malls Manila Bay' },
    { id: 'c', title: 'Brunch at a small caf\u00e9', place: 'Makati', note: 'secret table by the door' },
  ];
  const ids = (q) => search.searchMeetups(rows, q).map((r) => r.id).join('');
  check('search: an empty query keeps the whole list', ids('') === 'abc' && ids('   ') === 'abc');
  check('search: title and place, any letter case', ids('MOVIE') === 'b' && ids('bgc') === 'a');
  check('search: every word must match, across title and place', ids('bgc coffee') === 'a' && ids('coffee makati') === '');
  check('search: accents do not matter', ids('cafe') === 'c');
  check('search: private host notes are never searched', ids('secret') === '');
}

// --- Slot windows in local time --------------------------------------------------------------------------------
{
  const w = expiry.slotWindow('cebu-city', '2026-12-18', 'morning');
  check('cebu morning starts 08:00 +08', w.startsAt.toISOString() === '2026-12-18T00:00:00.000Z', w.startsAt.toISOString());
  check('cebu morning ends 12:00 +08', w.endsAt.toISOString() === '2026-12-18T04:00:00.000Z', w.endsAt.toISOString());
  const pp = expiry.slotWindow('phnom-penh', '2026-12-18', 'evening');
  check('phnom penh evening starts 17:00 +07', pp.startsAt.toISOString() === '2026-12-18T10:00:00.000Z', pp.startsAt.toISOString());
  check('phnom penh evening ends 22:00 +07', pp.endsAt.toISOString() === '2026-12-18T15:00:00.000Z', pp.endsAt.toISOString());
  const aft = expiry.slotWindow('manila', '2026-12-31', 'afternoon');
  check('manila afternoon 12:00 to 17:00', aft.startsAt.toISOString() === '2026-12-31T04:00:00.000Z' && aft.endsAt.toISOString() === '2026-12-31T09:00:00.000Z');
}

// --- Local date across the UTC midnight -----------------------------------------------------------------------------
{
  const bk = expiry.slotWindow('bangkok', '2026-12-28', 'morning');
  check('bangkok morning is 8 AM to 12 PM at +07', bk.startsAt.toISOString() === '2026-12-28T01:00:00.000Z' && bk.endsAt.toISOString() === '2026-12-28T05:00:00.000Z' && markets.getMarket('bangkok').timeZone === 'Asia/Bangkok');
}
check('local date in Manila is ahead of UTC late evening', expiry.localDate('manila', at('2026-12-17T17:30:00Z')) === '2026-12-18');
check('local date in Phnom Penh before its midnight', expiry.localDate('phnom-penh', at('2026-12-17T16:30:00Z')) === '2026-12-17');

// --- Table expiry: removed from the board when the slot ends ----------------------------------------------------------
{
  const now = at('2026-12-18T03:59:00Z'); // 11:59 in Cebu
  const tables = [
    { id: 'live', status: 'open', starts_at: '2026-12-18T00:00:00Z', ends_at: '2026-12-18T04:00:00Z' },
    { id: 'ended', status: 'open', starts_at: '2026-12-17T09:00:00Z', ends_at: '2026-12-17T14:00:00Z' },
    { id: 'full', status: 'full', starts_at: '2026-12-19T09:00:00Z', ends_at: '2026-12-19T14:00:00Z' },
    { id: 'hidden', status: 'hidden', starts_at: '2026-12-19T09:00:00Z', ends_at: '2026-12-19T14:00:00Z' },
    { id: 'cancelled', status: 'cancelled', starts_at: '2026-12-19T09:00:00Z', ends_at: '2026-12-19T14:00:00Z' },
  ];
  const live = expiry.liveTables(tables, now).map((t) => t.id).join(',');
  check('live tables keep open and full, drop ended / hidden / cancelled', live === 'live,full', live);
  const later = expiry.liveTables(tables, at('2026-12-18T04:00:00Z')).map((t) => t.id).join(',');
  check('a table leaves the board exactly at its slot end', later === 'full', later);
  const wrapped = expiry.recentlyWrapped(tables, now).map((t) => t.id).join(',');
  check('ended tables stay in the archive summary', wrapped === 'ended', wrapped);
  check('today dot only for today', expiry.isToday(tables[0], 'cebu-city', now) && !expiry.isToday(tables[2], 'cebu-city', now));
}

// --- Down to 2: only after a guest left, with exactly two going, before anyone met, and before the end -----------------
{
  const { isDownToTwo } = expiry;
  const now = at('2026-12-18T03:00:00Z');
  const t = { status: 'open', ends_at: '2026-12-18T04:00:00Z', dropped_to_two_at: '2026-12-17T00:00:00Z' };
  check('down to 2 shows after a guest left', isDownToTwo(t, 2, false, now));
  check('no notice when a new meetup simply has 2 so far', !isDownToTwo({ ...t, dropped_to_two_at: null }, 2, false, now));
  check('no notice at 3, after check in, once over, or cancelled', !isDownToTwo(t, 3, false, now) && !isDownToTwo(t, 2, true, now) && !isDownToTwo(t, 2, false, at('2026-12-18T04:00:00Z')) && !isDownToTwo({ ...t, status: 'cancelled' }, 2, false, now));
  check('no notice once it has started', isDownToTwo({ ...t, starts_at: '2026-12-18T03:30:00Z' }, 2, false, now) && !isDownToTwo({ ...t, starts_at: '2026-12-18T03:00:00Z' }, 2, false, now));
  check('only days that exist', expiry.isRealDate('2028-02-29') && !['2027-02-29', '2027-02-31', '2027-13-01', '2027-1-1', '', null].some((d) => expiry.isRealDate(d)));
  const fixes = fs.readFileSync('supabase/migrations/20261223_06_seat_fixes.sql', 'utf8');
  check('replaced seat functions stay for the server only', ['leave_seat', 'decide_seat', 'reschedule_meetup'].every((f) => new RegExp(`revoke all on function public.${f}[^;]+from public, anon, authenticated`).test(fixes)));
  const sql = fs.readFileSync('supabase/migrations/20261223_01_leave_seat_waitlist.sql', 'utf8');
  check('seat functions are for the server only', ['join_waitlist', 'leave_seat', 'reschedule_meetup'].every((f) => new RegExp(`revoke all on function public.${f}[^;]+from public, anon, authenticated`).test(sql) && new RegExp(`grant execute on function public.${f}[^;]+to service_role;`).test(sql)));
}

// --- Old member data stays locked --------------------------------------------------------------------------------------
{
  const sql = fs.readFileSync('supabase/migrations/20261223_03_lock_member_data.sql', 'utf8');
  check('profiles: own row only', /for select to authenticated using \(\(select auth\.uid\(\)\) = id\)/.test(sql) && !/using \(true\)/.test(sql));
  check('visiting_pass_until is guarded', /protected_cols text\[\] := array\[[^\]]*'visiting_pass_until'/.test(sql));
  check('nothing is deleted', !/\bdrop (table|column|schema)|\btruncate\b|\bdelete from\b/i.test(sql.replace(/drop table public\.%I/, '')));
}

// --- Intro cards: 7 days, then hidden until "Still around" -------------------------------------------------------------
{
  const created = at('2026-12-10T08:00:00Z');
  const card = { moderation_status: 'active', active_until: new Date(created.getTime() + 7 * D).toISOString() };
  check('intro live on day 6', expiry.isIntroLive(card, new Date(created.getTime() + 6 * D)));
  check('intro hidden after 7 days', !expiry.isIntroLive(card, new Date(created.getTime() + 7 * D + 1000)));
  const until = expiry.stillAroundUntil(new Date(created.getTime() + 9 * D));
  check('still around = now + 7 days', until.getTime() === created.getTime() + 16 * D);
  check('hidden card is never live', !expiry.isIntroLive({ moderation_status: 'hidden', active_until: until }, created));
  const cards = [card, { moderation_status: 'active', active_until: '2026-12-01T00:00:00Z' }];
  check('liveIntros filters expired', expiry.liveIntros(cards, created).length === 1);
  check('days left rounds up', expiry.daysLeft(card, new Date(created.getTime() + 6.5 * D)) === 1);
}

// --- Booking window: next 14 local days, slot not ended ----------------------------------------------------------------
{
  const now = at('2026-12-18T05:00:00Z'); // 13:00 in Cebu
  check('cannot book a slot that already ended today', !expiry.isBookable('cebu-city', '2026-12-18', 'morning', now));
  check('can book the rest of today', expiry.isBookable('cebu-city', '2026-12-18', 'afternoon', now));
  check('day 14 (today + 13) is bookable', expiry.isBookable('cebu-city', '2026-12-31', 'evening', now));
  check('day 15 is not', !expiry.isBookable('cebu-city', '2027-01-01', 'morning', now));
  check('14 bookable dates', expiry.bookableDates('manila', now).length === 14);
}

// --- No-show window and cooldown ------------------------------------------------------------------------------------------
{
  const endsAt = at('2026-12-18T04:00:00Z');
  const base = { passKind: 'table', callerIsHost: true, targetRole: 'guest', targetApproved: true, targetCheckedIn: false, alreadyMarked: false, endsAt };
  const r = (patch) => noShow.canMarkNoShow({ ...base, now: new Date(endsAt.getTime() + H), ...patch });
  check('host may mark an approved guest after the window', r({}).ok === true);
  check('not before the window ends', r({ now: new Date(endsAt.getTime() - 60 * 1000) }).reason === 'too_early');
  check('not after 48 hours', r({ now: new Date(endsAt.getTime() + 49 * H) }).reason === 'too_late');
  check('never a guest who checked in', r({ targetCheckedIn: true }).reason === 'checked_in');
  check('only the host', r({ callerIsHost: false }).reason === 'not_host');
  check('only guests', r({ targetRole: 'host' }).reason === 'not_guest');
  check('only approved guests', r({ targetApproved: false }).reason === 'not_approved');
  check('not on intro passes', r({ passKind: 'intro' }).reason === 'not_table_pass');
  check('once per guest per pass', r({ alreadyMarked: true }).reason === 'already_marked');

  const now = at('2026-12-18T10:00:00Z');
  check('1 no-show: no cooldown', noShow.cooldownAfter([now], now) === null);
  const cd = noShow.cooldownAfter([new Date(now.getTime() - 10 * D), now], now);
  check('2 no-shows in 30 days: 7-day cooldown', cd && cd.getTime() === now.getTime() + 7 * D);
  check('2 no-shows 40 days apart: no cooldown', noShow.cooldownAfter([new Date(now.getTime() - 40 * D), now], now) === null);
  const longer = new Date(now.getTime() + 10 * D);
  check('a longer running cooldown is kept', noShow.cooldownAfter([now, now], now, longer).getTime() === longer.getTime());
  check('in cooldown', noShow.inCooldown(cd, now) && !noShow.inCooldown(cd, new Date(cd.getTime() + 1)));
}

// --- Non-dating chips ---------------------------------------------------------------------------------------------------------
{
  const keys = markets.CHIPS.map((c) => c.key).join(',');
  check('chip set is exactly the 4 non-dating chips', keys === 'coffee_hangouts,friends_locals,new_in_town,activities_walks', keys);
  const labels = markets.CHIPS.map((c) => c.label).join('|');
  check('chip labels', labels === 'Hangouts|Group events|New in town|Activities', labels);
  check('open_to_dating is rejected', !markets.validChipList(['open_to_dating'], 2));
  check('dating label nowhere in chips', !/dating/i.test(labels));
  check('max 2 looking_for', !markets.validChipList(['coffee_hangouts', 'friends_locals', 'new_in_town'], 2));
  check('no duplicates', !markets.validChipList(['coffee_hangouts', 'coffee_hangouts'], 2));
  check('valid pair', markets.validChipList(['new_in_town', 'activities_walks'], 2));
  check('languages max 3', !markets.validLanguages(['English', 'Tagalog', 'Cebuano', 'Khmer']) && markets.validLanguages(['Khmer']));
  check('hosts pick up to 6 (default) or up to 4, and 1 on 1 is retired but still labelled', markets.GROUP_SIZES.map((g) => `${g.key}:${g.seats}`).join(',') === 'small_5_6:6,small_3_4:4' && !markets.isGroupSize('one_on_one') && markets.label.group('one_on_one') === '2 people');
  check('launch cities only', markets.CITY_SLUGS.join(',') === 'manila,cebu-city,phnom-penh,bangkok,chiang-mai');
  check('district belongs to city', markets.isDistrictOf('cebu-city', 'IT Park') && !markets.isDistrictOf('manila', 'IT Park'));
  check('no coworking wording in chips', !/cowork/i.test(keys + labels));
}

// --- TS lists agree with the SQL constraints --------------------------------------------------------------------------------
{
  const sql = ['20261218_03_intro_cards', '20261218_04_tables', '20261223_02_bangkok', '20261231_02_chiang_mai'].map((f) => fs.readFileSync(`supabase/migrations/${f}.sql`, 'utf8')).join('\n');
  for (const c of markets.CHIPS) check(`SQL lists chip ${c.key}`, sql.includes(`'${c.key}'`));
  check('SQL has no open_to_dating', !sql.includes('open_to_dating'));
  check('SQL 03/04 drop the old coworking chip', !sql.includes('coworking_walks'));
  {
    const m11 = fs.readFileSync('supabase/migrations/20261218_11_activities_walks.sql', 'utf8');
    for (const c of markets.CHIPS) check(`rename migration lists chip ${c.key}`, m11.includes(`'${c.key}'`));
  }
  for (const m of markets.MARKETS) for (const d of m.districts) check(`SQL lists district ${m.slug}/${d}`, sql.includes(`'${d}'`));
  for (const l of markets.LANGUAGES) check(`SQL lists language ${l}`, sql.includes(`'${l}'`));
}

// --- Public place: free text, public places only ----------------------------------------------------------------------------
{
  for (const ok of ['IT Park', 'The Walk, Cebu IT Park', 'Ayala Triangle Gardens', 'BKK1', 'Coffee House on Mango Ave', 'Bonifacio High Street, BGC', 'Benjakitti Park', 'Lumphini Park, MRT Si Lom Exit 1', 'Cafe on Soi Ari 1', 'Terminal 21, BTS Asok']) {
    const r = place.checkPlace(ok);
    check(`public place accepted: ${ok}`, r.ok && r.place === ok, JSON.stringify(r));
  }
  check('spacing is collapsed', place.checkPlace('  IT   Park ').place === 'IT Park');
  check('too short is refused', !place.checkPlace('ab').ok);
  check('too long is refused', !place.checkPlace('x'.repeat(61)).ok && place.PLACE_MAX === 60);
  check('non-text is refused', !place.checkPlace(null).ok && !place.checkPlace(42).ok);
  for (const bad of ['my place', 'Your condo in Lahug', 'at home', 'Hotel lobby, Mango Ave', 'Airbnb near IT Park', 'Unit 12B, Avida Towers', 'Room 304', 'Tower 2 #45', 'staycation in BGC', 'Blk 4 Lot 12, Pasay', 'Borey Peng Huoth, Phnom Penh', 'Sogo Makati', 'House No. 42, St 310', 'call 0917 123 4567']) {
    check(`private or contact place refused: ${bad}`, !place.checkPlace(bad).ok);
  }
  check('placeholder names three public areas', place.PLACE_PLACEHOLDER === 'IT Park, Ayala Triangle, or BKK1');
  check('confirmation bans homes and hotel rooms', /private homes/i.test(place.PUBLIC_PLACE_CONFIRMATION) && /hotel rooms/i.test(place.PUBLIC_PLACE_CONFIRMATION));
  const sql = fs.readFileSync('supabase/migrations/20261218_04_tables.sql', 'utf8');
  check('SQL requires the public place confirmation', /public_place_confirmed boolean not null check \(public_place_confirmed\)/.test(sql));
  check('SQL caps the place at 60', /char_length\(btrim\(place\)\) between 3 and 60/.test(sql));
  check('no spots table or spot_id left in the board SQL', !fs.existsSync('supabase/migrations/20261218_02_spots.sql') && !/spot_id|public\.spots/.test(sql));
}

// --- Camille stays editorial: never on the city cards, always captioned on the sample card ---------------------------------
{
  for (const m of markets.MARKETS) {
    check(`city card ${m.slug} has a photo slot in public/cities/`, m.image === `/cities/${m.slug === 'cebu-city' ? 'cebu' : m.slug}.webp` && (m.imageSize === null || fs.existsSync(`public${m.image}`)));
    check(`city card ${m.slug} is not a Camille photo`, !m.image.includes('camille'));
    check(`city card ${m.slug} has a real photo with alt text and a license credit`, Array.isArray(m.imageSize) && fs.existsSync(`public${m.image}`) && m.imageAlt.length > 10 && Boolean(m.imageCredit?.author && /^CC (BY|BY-SA) [\d.]+$/.test(m.imageCredit.license) && m.imageCredit.source.startsWith('https://commons.wikimedia.org/wiki/File:')));
  }
  const home = fs.readFileSync('app/page.tsx', 'utf8');
  check('the footer says photos feature our editorial host and friends, not member profiles; no photo carries a repeated caption', fs.readFileSync('components/site/SiteFooter.tsx', 'utf8').includes('Photos feature our editorial host and friends, not member profiles.') && !/caption=|<figcaption/.test(home));
  const cardSrc = fs.readFileSync('components/board/MeetupCard.tsx', 'utf8');
  check('meetup cards only ever show the host\'s own photo, never an editorial one', !/\/images\/|camille/i.test(cardSrc) && [...cardSrc.matchAll(/src=\{([^}]+)\}/g)].every((m) => m[1] === 'meetup.host_photo'));
}

// --- Photo upload guard: WebP only, no EXIF / XMP chunk ---------------------------------------------------------------------
{
  const chunk = (fourcc, payload) => {
    const b = Buffer.alloc(8 + payload.length + (payload.length % 2));
    b.write(fourcc, 0, 'ascii');
    b.writeUInt32LE(payload.length, 4);
    Buffer.from(payload).copy(b, 8);
    return b;
  };
  const riff = (...chunks) => {
    const body = Buffer.concat([Buffer.from('WEBP', 'ascii'), ...chunks]);
    const head = Buffer.alloc(8);
    head.write('RIFF', 0, 'ascii');
    head.writeUInt32LE(body.length, 4);
    return new Uint8Array(Buffer.concat([head, body]));
  };
  const vp8 = chunk('VP8 ', Buffer.alloc(11, 1));
  check('plain WebP accepted', webp.cleanWebp(riff(vp8)));
  check('WebP with EXIF rejected', !webp.cleanWebp(riff(chunk('VP8X', Buffer.alloc(10)), vp8, chunk('EXIF', Buffer.from('Exif\0\0GPS')))));
  check('WebP with XMP rejected', !webp.cleanWebp(riff(vp8, chunk('XMP ', Buffer.from('<x:xmpmeta/>')))));
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  check('JPEG rejected', !webp.cleanWebp(jpeg));
  const { toStoredWebp } = await loadLib('server/introPhoto');
  const { default: sharp } = await import('sharp');
  const pic = sharp({ create: { width: 1600, height: 800, channels: 3, background: '#a87' } });
  const phone = await pic.clone().jpeg().withExif({ IFD0: { Make: 'Phone' }, IFD3: { GPSLatitudeRef: 'N' } }).withMetadata({ orientation: 6 }).toBuffer();
  const stored = await toStoredWebp(new Uint8Array(phone));
  const meta = stored && (await sharp(stored).metadata());
  check('Safari JPEG becomes an upright 1080px WebP without EXIF', !!stored && webp.cleanWebp(stored) && meta.format === 'webp' && meta.width === 540 && meta.height === 1080 && !meta.exif, JSON.stringify(meta && [meta.format, meta.width, meta.height]));
  check('PNG accepted', webp.cleanWebp((await toStoredWebp(new Uint8Array(await pic.clone().png().toBuffer()))) ?? new Uint8Array()));
  const good = new Uint8Array(await pic.clone().webp().toBuffer());
  check('clean WebP kept as it is', (await toStoredWebp(good)) === good);
  check('GIF, SVG and junk refused', !(await toStoredWebp(new Uint8Array(await pic.clone().gif().toBuffer()))) && !(await toStoredWebp(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'))) && !(await toStoredWebp(new Uint8Array(64))));
  check('tiny buffer rejected', !webp.cleanWebp(new Uint8Array(4)));
}

// --- Dynamic native map & GPS links (zero venue database) ------------------------------------------------------------------
{
  const u = maps.venueMapUrls("Denny's BGC", 'manila');
  check('map query appends city and country cleanly', u.query === "Denny's BGC, Metro Manila, Philippines", u.query);
  check('map query avoids duplicating city name', maps.venueMapQuery('Ayala Triangle, Manila', 'manila') === 'Ayala Triangle, Manila, Philippines');
  check('Google Maps search and directions URLs are encoded', u.googleSearch.startsWith('https://www.google.com/maps/search/?api=1&query=') && u.googleDirections.startsWith('https://www.google.com/maps/dir/?api=1&destination=') && u.googleDirections.includes('Denny'));
  check('Apple Maps search and directions URLs are encoded', u.appleSearch.startsWith('https://maps.apple.com/?q=') && u.appleDirections.startsWith('https://maps.apple.com/?daddr='));
}

console.log(`board: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log('  FAIL', f);
  process.exit(1);
}
