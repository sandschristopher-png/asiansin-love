// Meetup emails: wording, escaping, the off link, retries and limits. Sends nothing. Run: node scripts/test-email-alerts.mjs
import fs from 'node:fs';
import { loadLib } from './lib/load-ts.mjs';

const { EMAIL_TYPES, DAILY_TOTAL, buildEmail, isEmailType, meetupEmailsOn, offToken, offTokenOk, sendEmail } = await loadLib('email/alerts');
const read = (f) => fs.readFileSync(f, 'utf8');
let passed = 0;
const failures = [];
const check = (name, ok, detail = '') => (ok ? passed++ : failures.push(`${name}${detail ? ` -> ${detail}` : ''}`));

const U = '11111111-1111-4111-8111-111111111111';
const offUrl = `https://meetin.asia/api/email/off?u=${U}&t=abc`;
const meetup = { title: 'Morning coffee', place: 'Ayala Center', event_date: '2026-12-27', time_slot: 'morning' };
const mk = (type, over = {}) => buildEmail(type, { who: 'Ben', link: '/me#requests', meetup, offUrl, ...over });

check('exactly the agreed kinds, never chat or hellos', EMAIL_TYPES.join() === 'seat_request,seat_approved,waitlist_open,meetup_moved,meetup_cancelled' && !isEmailType('pass_note') && !isEmailType('say_hi'));
for (const t of EMAIL_TYPES) {
  const m = mk(t);
  check(`${t}: says which meetup, when and where`, [m.html, m.text].every((x) => x.includes('Morning coffee') && x.includes('Ayala Center') && x.includes('8')) && m.subject.includes('Morning coffee'));
  check(`${t}: has an off link in both versions`, m.html.includes('Turn off meetup emails') && m.text.includes(offUrl));
  check(`${t}: no long dashes or arrows`, !/[\u2013\u2014\u2190-\u21ff]/.test(m.html + m.text + m.subject));
  check(`${t}: no images or trackers`, !/<img|<script|http:/i.test(m.html));
}
const evil = mk('seat_request', { who: '<b>Eve</b>', meetup: { ...meetup, title: 'Hi\r\nBcc: x@y.z <script>', place: '"><img src=x>' } });
check('member text is escaped', !/<script>|<img|<b>Eve/.test(evil.html));
check('a subject is one line', !/[\r\n]/.test(evil.subject));
check('links stay on the site', !mk('seat_approved', { link: '//evil.test' }).html.includes('evil.test') && !mk('seat_approved', { link: 'https://evil.test' }).html.includes('evil.test'));

const tok = offToken(U, 'secret-one');
check('off link works for its own member', offTokenOk(U, tok, 'secret-one'));
check('off link fails for anyone else', !offTokenOk('22222222-2222-4222-8222-222222222222', tok, 'secret-one') && !offTokenOk(U, tok, 'secret-two') && !offTokenOk(U, null, 'secret-one') && !offTokenOk(U, 'x'.repeat(32), 'secret-one'));
check('no secret, no link', offToken(U, '') === null && !offTokenOk(U, '', ''));

const mail = { ...mk('seat_request'), offUrl };
async function run(answers) {
  const calls = [];
  const r = await sendEmail('a@example.test', 'k1', mail, { apiKey: 'test', wait: async () => {}, fetchImpl: async (url, init) => {
    calls.push({ url, ...init });
    const a = answers[calls.length - 1];
    if (a === 'down') throw new Error('timeout');
    return { ok: a === 200, status: a };
  } });
  return { r, calls };
}
const warn = console.warn;
const logs = [];
console.warn = (...a) => logs.push(a.join(' '));
let x = await run([200]);
check('sends once when it works', x.r === 'sent' && x.calls.length === 1);
check('mail apps get one-click unsubscribe', JSON.parse(x.calls[0].body).headers['List-Unsubscribe-Post'] === 'List-Unsubscribe=One-Click');
x = await run([503, 'down', 200]);
check('retries with the same key', x.r === 'sent' && x.calls.length === 3 && x.calls.every((c) => c.headers['Idempotency-Key'] === 'k1'));
x = await run([429, 429, 429]);
check('gives up after three tries', x.r === 'failed' && x.calls.length === 3);
x = await run([422]);
check('does not retry a refused email', x.r === 'failed' && x.calls.length === 1);
check('logs never hold an address', logs.length > 0 && !logs.join().includes('@'));
console.warn = warn;
check('no key, nothing sent', (await sendEmail('a@example.test', 'k', mail, { apiKey: '', fetchImpl: () => { throw new Error('sent'); } })) === 'off');

process.env.RESEND_API_KEY = 're_test';
process.env.MEETUP_EMAILS = '';
check('a Resend key alone sends no meetup email', !meetupEmailsOn());
process.env.MEETUP_EMAILS = 'on';
check('both switches on: emails may go out', meetupEmailsOn());
process.env.RESEND_API_KEY = '';
check('no key: off', !meetupEmailsOn());
check('sign-in codes keep part of the 100 a day', DAILY_TOTAL <= 70);
const send = read('lib/email/send.ts');
check('respects the switch, confirmed address and both limits', ['if (!meetupEmailsOn()) return;', 'EMAIL_PREF', 'email_confirmed_at', 'DAILY_TOTAL', "'alert_email'"].every((s) => send.includes(s)));
for (const [f, n] of [['app/api/tables/[id]/seat/route.ts', 1], ['app/api/seats/[id]/route.ts', 1], ['lib/board/seatChanges.ts', 4]]) check(`${f} passes the meetup`, (read(f).match(/\btableId(?:: (?:id|r\.table_id as string))?,? ?[}\n]/g) ?? []).length >= n);
const off = read('app/api/email/off/route.ts');
check('opening the off link changes nothing', !/update\(|serviceDb\(/.test(off.slice(off.indexOf('async function GET'), off.indexOf('async function POST'))));

// City and district alert emails: token binding, district matching, escaping, Ladies only note, and no long dashes.
const { buildCityAlertEmail, cityAlertOffToken, cityAlertOffTokenOk, districtMatchesMeetup } = await loadLib('email/cityAlerts');
const cityTok = cityAlertOffToken('bangkok', 'guest@example.test', 'secret-one');
check('city alert off token works for exact (city, email)', cityAlertOffTokenOk('bangkok', 'guest@example.test', cityTok, 'secret-one'));
check('city alert off token fails for another city or email', !cityAlertOffTokenOk('manila', 'guest@example.test', cityTok, 'secret-one') && !cityAlertOffTokenOk('bangkok', 'other@example.test', cityTok, 'secret-one'));
const distTok = cityAlertOffToken('bangkok', 'guest@example.test', 'secret-one', 'Ari');
check('district alert off token is scoped to district', cityAlertOffTokenOk('bangkok', 'guest@example.test', distTok, 'secret-one', 'Ari') && !cityAlertOffTokenOk('bangkok', 'guest@example.test', distTok, 'secret-one', null) && !cityAlertOffTokenOk('bangkok', 'guest@example.test', distTok, 'secret-one', 'Silom / Sathorn'));
check('district matcher matches place text, slash parts, and aliases', districtMatchesMeetup('bangkok', 'Asok / Phrom Phong', 'Cafe near BTS Phrom Phong') && districtMatchesMeetup('phnom-penh', 'Toul Tom Poung', 'Noodles near Tuol Tom Poung market') && districtMatchesMeetup('manila', 'BGC', 'Bonifacio High Street'));
check('district matcher avoids substring false positives', !districtMatchesMeetup('bangkok', 'Ari', 'Safari World Cafe', 'Silom / Sathorn'));
check('district matcher falls back to host district unless place names another district', districtMatchesMeetup('bangkok', 'Ari', 'Quiet neighborhood roastery', 'Ari') && !districtMatchesMeetup('bangkok', 'Ari', 'Lumphini Park near Silom', 'Ari'));
const cityMail = buildCityAlertEmail({ cityLabel: 'Bangkok', meetup: { ...meetup, ladies_only: true }, link: '/meetups/abc', offUrl });
check('city alert email includes city, meetup details, Ladies only, and off link', [cityMail.html, cityMail.text].every((x) => x.includes('Bangkok') && x.includes('Morning coffee') && x.includes('Ladies only')) && cityMail.text.includes(offUrl) && !/[\u2013\u2014\u2190-\u21ff]/.test(cityMail.html + cityMail.text + cityMail.subject));
const distMail = buildCityAlertEmail({ cityLabel: 'Bangkok', districtLabel: 'Ari', meetup, link: '/meetups/abc', offUrl });
check('district alert email includes district and district off label', [distMail.html, distMail.text].every((x) => x.includes('Ari, Bangkok') && x.includes('Turn off district alerts')));
const cityOff = read('app/api/city-alerts/off/route.ts');
check('city alert GET off link changes nothing', !/update\(|serviceDb\(/.test(cityOff.slice(cityOff.indexOf('async function GET'), cityOff.indexOf('async function POST'))));

console.log(`email alerts: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log('  FAIL', f);
  process.exit(1);
}
