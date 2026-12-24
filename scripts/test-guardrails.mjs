// Birth year, age gap wiring and the location check. Run: node scripts/test-guardrails.mjs
import fs from 'node:fs';
import { loadLib } from './lib/load-ts.mjs';

const { checkBirthYear, latestBirthYear, ADULTS_ONLY } = await loadLib('birthYear');
const { locationVerdict, COUNTRY_CODE, HOME_DAYS } = await loadLib('safety/locationGate');
const { tierFromIpInfo } = await loadLib('safety/vpnCheck');
const { MARKETS } = await loadLib('markets');
const read = (f) => fs.readFileSync(f, 'utf8');

let passed = 0;
const failures = [];
const check = (name, ok, detail = '') => (ok ? passed++ : failures.push(`${name}${detail ? ` -> ${detail}` : ''}`));

// --- Birth year -------------------------------------------------------------------------------------------------------
const dec = new Date('2026-12-24T00:00:00Z');
const jan = new Date('2027-01-01T00:00:00Z');
check('2007 is the latest year in 2026', latestBirthYear(dec) === 2007 && checkBirthYear('2007', dec).ok);
check('2008 waits for 2027', checkBirthYear('2008', dec).error === ADULTS_ONLY && checkBirthYear(2008, jan).ok);
for (const bad of ['', null, undefined, '94', '1899', '2030', '19 94', '1994-05-01', {}, 1994.5, 'abcd']) check(`refused: ${JSON.stringify(bad)}`, !checkBirthYear(bad, dec).ok);
check('number and text both work', checkBirthYear(1994, dec).year === 1994 && checkBirthYear(' 1994 ', dec).year === 1994);
check('SQL uses the same latest year', read('supabase/migrations/20261223_05_member_checks.sql').includes('extract(year from now())::integer - 19'));

// --- The year never reaches a browser, and both sign-up steps check it on the server -------------------------------------
check('email sign-up checks the year on the server', /checkBirthYear\(b\.birthYear/.test(read('app/api/auth/magic-link/route.ts')));
check('intro card saves the year through set_birth_year', /rpc\('set_birth_year'/.test(read('app/api/intro/route.ts')));
check('My board gets a yes or no only', /askBirthYear=\{!hasYear\}/.test(read('app/me/page.tsx')) && !/birth_year/.test(read('app/me/page.tsx')));

// --- Guard triggers -----------------------------------------------------------------------------------------------------
const sql = read('supabase/migrations/20261224_08_safety_guardrails.sql');
check('hosting and seats are both guarded', /before insert on public\.hangout_tables/.test(sql) && /before insert or update of status on public\.seat_requests/.test(sql));
check('gap defaults to 20', sql.includes('coalesce(v_gap, 20)'));
const api = read('lib/server/api.ts');
for (const [, code] of sql.matchAll(/raise exception '([A-Z_]+)'/g)) check(`member-facing message for ${code}`, new RegExp(`\\b${code}\\b`).test(api));

// --- Location ------------------------------------------------------------------------------------------------------------
const base = { tier: 'clean', trusted: false, country: 'PH', status: 'living_here', home: 'PH', meetup: 'PH', known: false };
const v = (over) => locationVerdict({ ...base, ...over });
const code = (over) => v(over).refuse?.code ?? null;
check('every market has a country code', MARKETS.every((m) => COUNTRY_CODE[m.country]));
check('resident at home, and remembered', code({}) === null && v({}).atHome && !v({}).note);
check('new resident from another country is refused and noted', code({ country: 'NG' }) === 'LOCATION_MISMATCH' && v({ country: 'NG' }).note);
check('known resident on a trip goes ahead, noted', code({ country: 'SG', known: true }) === null && v({ country: 'SG', known: true }).note);
check('resident on a trip joins a meetup there', code({ country: 'TH', meetup: 'TH' }) === null);
check('resident on a VPN goes ahead, noted, never counted as home', code({ tier: 'vpn' }) === null && v({ tier: 'vpn' }).note && !v({ tier: 'vpn' }).atHome);
check('an unchecked connection is not counted as home', !v({ tier: 'unknown' }).atHome);
check('visitor plans from home', code({ status: 'visiting', country: 'US' }) === null && !v({ status: 'visiting', country: 'US' }).note);
check('visitor on a VPN still plans', code({ status: 'visiting', country: 'US', tier: 'vpn' }) === null);
check('Tor or a server is refused for everyone, known or not', ['living_here', 'visiting'].every((status) => code({ tier: 'high', status, known: true }) === 'NETWORK_HIDDEN'));
check('unknown never blocks', code({ tier: 'unknown', country: null }) === null);
check('trusted accounts pass', code({ tier: 'high', country: 'NG', trusted: true }) === null);
check('being seen at home covers six months', HOME_DAYS === 180);
const ip = { isVpn: false, isProxy: false, isTor: false, isDatacenter: true, isAbuser: false, org: null, country: 'PH' };
check('iCloud Private Relay is a VPN, not a server', [36183, 13335, 54113].every((asn) => tierFromIpInfo({ ...ip, asn }) === 'vpn') && tierFromIpInfo({ ...ip, asn: 16509 }) === 'high' && tierFromIpInfo({ ...ip, asn: 13335, isTor: true }) === 'high');
check('home check stays on the server', !/geo_city|geo_verified_at/.test(['app/me/page.tsx', 'app/api/intro/route.ts', 'lib/board/data.ts'].map(read).join('')));
for (const f of ['app/api/tables/route.ts', 'app/api/tables/[id]/seat/route.ts', 'app/api/tables/[id]/waitlist/route.ts']) {
  const s = read(f);
  check(`${f} checks location before writing`, s.indexOf('await checkLocation(') > 0 && s.indexOf('await checkLocation(') < s.indexOf('db.rpc('));
}

console.log(`guardrails: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log('  FAIL', f);
  process.exit(1);
}
