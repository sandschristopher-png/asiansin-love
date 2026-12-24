// Birth year, age gap wiring and the location check. Run: node scripts/test-guardrails.mjs
import fs from 'node:fs';
import { loadLib } from './lib/load-ts.mjs';

const { checkBirthYear, latestBirthYear, ADULTS_ONLY } = await loadLib('birthYear');
const { locationGate, COUNTRY_CODE } = await loadLib('safety/locationGate');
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
const base = { tier: 'clean', trusted: false, country: 'PH', status: 'living_here', allowed: ['PH', 'PH'] };
const code = (over) => locationGate({ ...base, ...over })?.code ?? null;
check('every market has a country code', MARKETS.every((m) => COUNTRY_CODE[m.country]));
check('resident at home', code({}) === null);
check('resident from another country', code({ country: 'NG' }) === 'LOCATION_MISMATCH');
check('resident on a trip joins a meetup there', code({ country: 'TH', allowed: ['PH', 'TH'] }) === null);
check('resident on a VPN', code({ tier: 'vpn' }) === 'NETWORK_HIDDEN');
check('visitor plans from home', code({ status: 'visiting', country: 'US' }) === null);
check('visitor on a VPN still plans', code({ status: 'visiting', country: 'US', tier: 'vpn' }) === null);
check('Tor or a server is refused for everyone', code({ tier: 'high' }) === 'NETWORK_HIDDEN' && code({ tier: 'high', status: 'visiting' }) === 'NETWORK_HIDDEN');
check('unknown never blocks', code({ tier: 'unknown', country: null }) === null);
check('trusted accounts pass', code({ tier: 'high', country: 'NG', trusted: true }) === null);
for (const f of ['app/api/tables/route.ts', 'app/api/tables/[id]/seat/route.ts', 'app/api/tables/[id]/waitlist/route.ts']) {
  const s = read(f);
  check(`${f} checks location before writing`, s.indexOf('await checkLocation(') > 0 && s.indexOf('await checkLocation(') < s.indexOf('db.rpc('));
}

console.log(`guardrails: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log('  FAIL', f);
  process.exit(1);
}
