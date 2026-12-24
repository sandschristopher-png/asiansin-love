// The 24-hour pause: what counts as a clear ask for money or sex, and what must never count. Run: node scripts/test-clear-ask.mjs
import fs from 'node:fs';
import { loadLib } from './lib/load-ts.mjs';

const { clearAsk } = await loadLib('safety/clearAsk');
const { prepublish } = await loadLib('safety/prepublish');
const read = (f) => fs.readFileSync(f, 'utf8');
let passed = 0;
const failures = [];
const check = (name, ok, detail = '') => (ok ? passed++ : failures.push(`${name}${detail ? ` -> ${detail}` : ''}`));

for (const [t, kind] of [
  ['Send me GCash first', 'money'], ['send me 500 pesos load', 'money'], ['pay me via PayPal', 'money'], ['No money no meet', 'money'], ['GCash first before we meet', 'money'],
  ['help me pay my rent', 'money'], ['need sponsor for tuition', 'money'], ['my rate is 2k', 'money'], ['send gift card', 'money'], ['lend me money please', 'money'],
  ['No GCash, but pay me via PayPal', 'money'], ['short time 1500', 'sex'], ['ST/LT available', 'sex'], ['incall outcall Makati', 'sex'], ['open for booking dm me', 'sex'],
  ['looking for a sugar daddy', 'sex'], ['send nudes', 'sex'], ['looking for a hookup', 'sex'], ['walk rate 2k', 'sex'],
]) {
  check(`clear ${kind}: ${t}`, clearAsk(t, 'public') === kind, String(clearAsk(t, 'public')));
  check(`and the filter refuses it: ${t}`, !prepublish(t, 'public').ok);
}
// Refused by the filter or not, none of these may count towards a pause.
for (const t of [
  'you look sexy', 'crypto', 'I trade crypto, ask me', 'allowance', 'add me on telegram', 'my number 0917 123 4567', 'come to my apartment', 'looking for a date tonight', 'DM for rates', 'bank transfer first',
  'Western Union works', 'hot body', 'naughty fun', 'Never send me money', "Don't send me GCash, just show up", 'If anyone says send me money, report them', 'Scammers ask you to pay them via GCash',
  'No hookups please', 'Not looking for a hookup', 'A movie with a happy ending', 'Overnight hike, tents for 6', 'Long time in Manila', 'My rate of walking is slow', 'Pay at the gate before we meet the guide',
  'Send me photos of the cafe', 'We each pay the deposit to the kayak place first', 'Everyone pays for their own coffee', 'Open for booking a badminton court', 'Bring cash for the ferry', 'horny',
]) check(`never counts: ${t}`, clearAsk(t, 'public') === null, String(clearAsk(t, 'public')));
for (const t of ['Send me your share by GCash, 350 each for the tickets', 'send me 200 pesos for the boat', 'I will pay you via GCash']) check(`a shared cost in a note never counts: ${t}`, clearAsk(t, 'pass_note') === null);
check('money before meeting counts in notes too', clearAsk('GCash first before we meet', 'pass_note') === 'money');
// Every everyday phrase in the filter suite is safe here too.
const suite = read('scripts/test-prepublish.mjs');
const everyday = suite.slice(suite.indexOf('--- Everyday plans pass'), suite.indexOf('everyday plan passes:'));
const phrases = [...everyday.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
check('found the everyday phrases', phrases.length > 100);
for (const t of phrases) check(`never counts: ${t}`, clearAsk(t, 'public') === null);

const helper = read('lib/server/textPause.ts');
check('a retry of the same text is not a second ask', helper.indexOf('if (same?.length)') > 0 && helper.indexOf('if (same?.length)') < helper.indexOf("rpc('record_text_flag'"));
check('staff hear about every pause', helper.includes('notifyAdmins({') && helper.includes('was paused for 24 hours'));
for (const f of ['tables', 'tables/[id]/seat', 'tables/[id]/waitlist', 'say-hi', 'pass/[id]/notes']) check(`paused members cannot use: ${f}`, read(`app/api/${f}/route.ts`).includes('await pausedNow(db, user.id)'));
for (const f of ['tables', 'say-hi', 'pass/[id]/notes', 'intro']) check(`clear asks are recorded from: ${f}`, read(`app/api/${f}/route.ts`).includes('refuseText(db, user.id'));
for (const f of ['tables/[id]', 'tables/[id]/leave', 'report', 'account/delete']) check(`a pause never stops: ${f}`, !read(`app/api/${f}/route.ts`).includes('pausedNow'));

console.log(`clear ask: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log('  FAIL', f);
  process.exit(1);
}
