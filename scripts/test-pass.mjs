// Meetup Pass suite: rotating 60-second check-in codes (HMAC), secret handling, no location, and the Met IRL
// anti-farming rule. Run: node scripts/test-pass.mjs
import { loadLib } from './lib/load-ts.mjs';
import fs from 'node:fs';

const token = await loadLib('pass/token');
const checkin = await loadLib('pass/checkin');

let passed = 0;
const failures = [];
function check(name, ok, detail = '') {
  if (ok) passed++;
  else failures.push(`${name}${detail ? ` -> ${detail}` : ''}`);
}

const SECRET = 'x'.repeat(48);
const PASS = '11111111-1111-4111-8111-111111111111';
const HOST = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const GUEST = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const OTHER = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const t0 = Date.parse('2026-12-18T09:00:10Z');
const b0 = token.bucketAt(t0);

// --- Code shape and rotation ---------------------------------------------------------------------------------------------
{
  const code = token.codeFor(SECRET, PASS, HOST, b0);
  check('6 characters from the alphabet', code.length === 6 && [...code].every((c) => token.CODE_ALPHABET.includes(c)), code);
  check('deterministic', token.codeFor(SECRET, PASS, HOST, b0) === code);
  check('rotates every bucket', token.codeFor(SECRET, PASS, HOST, b0 + 1) !== code);
  check('differs per member', token.codeFor(SECRET, PASS, GUEST, b0) !== code);
  check('differs per pass', token.codeFor(SECRET, '22222222-2222-4222-8222-222222222222', HOST, b0) !== code);
  check('differs per secret', token.codeFor('y'.repeat(48), PASS, HOST, b0) !== code);
  check('bucket is 60 seconds', token.bucketAt(t0 + 60_000) === b0 + 1 && token.bucketAt(t0 - 10_001) === b0 - 1);
  check('ms until rotation', token.msUntilRotation(t0) === 50_000, String(token.msUntilRotation(t0)));
}

// --- Verification ------------------------------------------------------------------------------------------------------------
{
  const hostCode = token.codeFor(SECRET, PASS, HOST, b0);
  check('current code verifies to its owner', token.verifyCode(SECRET, PASS, [HOST, OTHER], hostCode, t0) === HOST);
  check('lower case and spaces accepted', token.verifyCode(SECRET, PASS, [HOST], hostCode.toLowerCase().replace(/(...)/, '$1 '), t0) === HOST);
  check('previous window still accepted (rotated mid-scan)', token.verifyCode(SECRET, PASS, [HOST], hostCode, t0 + 60_000) === HOST);
  check('two windows later rejected (stale screenshot)', token.verifyCode(SECRET, PASS, [HOST], hostCode, t0 + 120_000) === null);
  check('future code rejected', token.verifyCode(SECRET, PASS, [HOST], token.codeFor(SECRET, PASS, HOST, b0 + 1), t0) === null);
  check('scanner cannot use own code (not a candidate)', token.verifyCode(SECRET, PASS, [GUEST], hostCode, t0) === null);
  check('code from another pass rejected', token.verifyCode(SECRET, '22222222-2222-4222-8222-222222222222', [HOST], hostCode, t0) === null);
  check('code signed with another secret rejected', token.verifyCode(SECRET, PASS, [HOST], token.codeFor('z'.repeat(48), PASS, HOST, b0), t0) === null);
  check('garbage rejected', token.verifyCode(SECRET, PASS, [HOST], 'O0I1L!', t0) === null && token.verifyCode(SECRET, PASS, [HOST], '', t0) === null);
  check('wrong length rejected', token.verifyCode(SECRET, PASS, [HOST], hostCode.slice(0, 5), t0) === null);
}

// --- Secret: fail closed in production, no hardcoded fallback ----------------------------------------------------------------------
{
  let threw = false;
  try {
    token.passSecret({ NODE_ENV: 'production' });
  } catch (e) {
    threw = e instanceof token.PassSecretMissingError;
  }
  check('production without PASS_TOKEN_SECRET throws', threw);
  let shortThrew = false;
  try {
    token.passSecret({ NODE_ENV: 'production', PASS_TOKEN_SECRET: 'short' });
  } catch {
    shortThrew = true;
  }
  check('production with a short secret throws', shortThrew);
  const said = [];
  const log = console.error;
  console.error = (...a) => said.push(a.join(' '));
  const refused = [undefined, '', ' '.repeat(40), 'only-20-characters-xx'].every((s) => {
    try {
      token.passSecret({ NODE_ENV: 'production', PASS_TOKEN_SECRET: s });
      return false;
    } catch (e) {
      return e instanceof token.PassSecretMissingError;
    }
  });
  console.error = log;
  check('a missing, blank or short secret is refused and logged, never its value', refused && said.length === 4 && said[0].includes('is not set') && said[3].includes('shorter than 32') && !said.some((l) => l.includes('only-20')));
  check('a bad secret is reported when the server starts', fs.readFileSync('instrumentation.ts', 'utf8').includes('passSecret()'));
  const view = fs.readFileSync('app/pass/[id]/PassView.tsx', 'utf8');
  check('checked-in wording depends on who is still missing', ["You're both checked in.", 'Everyone is checked in.', 'Show your code if another guest arrives.', "res.status === 503"].every((t) => view.includes(t)) && !view.includes('so others can check in too'));
  check('production with a real secret returns it', token.passSecret({ NODE_ENV: 'production', PASS_TOKEN_SECRET: SECRET }) === SECRET);
  const dev1 = token.passSecret({ NODE_ENV: 'development' });
  const dev2 = token.passSecret({ NODE_ENV: 'development' });
  check('dev secret is random, stable per process, long', dev1 === dev2 && dev1.length === 64 && dev1 !== SECRET);
}

// --- No location: check-in is the rotating code only ---------------------------------------------------------------------
{
  check('no location helpers are exported', !('locationVerified' in checkin) && !('distanceMeters' in checkin));
  const fs = await import('node:fs');
  const sql = fs.readFileSync('supabase/migrations/20261218_06_reputation.sql', 'utf8') + fs.readFileSync('supabase/migrations/20261218_05_intros_passes.sql', 'utf8');
  check('confirm_checkin takes no location', /confirm_checkin\(p_pass uuid, p_scanner uuid, p_shower uuid\)/.test(sql) && !/location_verified|p_lat|p_lng/.test(sql));
}

// --- Window and anti-farming --------------------------------------------------------------------------------------------------------
{
  const s = new Date('2026-12-18T00:00:00Z');
  const e = new Date('2026-12-18T04:00:00Z');
  check('inside window', checkin.insideWindow(s, e, new Date('2026-12-18T02:00:00Z')));
  check('before window', !checkin.insideWindow(s, e, new Date('2026-12-17T23:59:00Z')));
  check('after window', !checkin.insideWindow(s, e, new Date('2026-12-18T04:00:01Z')));
  check('no plan yet', !checkin.insideWindow(null, null, s));

  const now = new Date('2026-12-18T02:00:00Z');
  check('first meeting credits', checkin.shouldCreditPair('p1', [], now));
  check('same pass never twice', !checkin.shouldCreditPair('p1', [{ passId: 'p1', creditedAt: new Date('2026-11-01T00:00:00Z') }], now));
  check('same pair within 7 days on another pass: no credit', !checkin.shouldCreditPair('p2', [{ passId: 'p1', creditedAt: new Date('2026-12-14T00:00:00Z') }], now));
  check('same pair after 7 days: credit', checkin.shouldCreditPair('p3', [{ passId: 'p1', creditedAt: new Date('2026-12-10T00:00:00Z') }], now));
  const [a, b] = checkin.pairKey(GUEST, HOST);
  check('pair key ordered', a === HOST && b === GUEST);
}

console.log(`pass: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log('  FAIL', f);
  process.exit(1);
}
