// Pre-publish filter suite: contact details, handles, payment and scam terms, off-platform pushes, harassment, and
// contact masking in Table Pass notes. Run: node scripts/test-prepublish.mjs
import { loadLib } from './lib/load-ts.mjs';

const { prepublish, maskContacts, MASK } = await loadLib('safety/prepublish');

let passed = 0;
const failures = [];
function check(name, ok, detail = '') {
  if (ok) passed++;
  else failures.push(`${name}${detail ? ` -> ${detail}` : ''}`);
}
const pub = (t, o) => prepublish(t, 'public', o);
const note = (t, o) => prepublish(t, 'pass_note', o);

// --- Clean text passes ---------------------------------------------------------------------------------------------------------
for (const t of [
  'Coffee after work at IT Park, anyone?',
  'New in town, looking for a running buddy and good kare-kare.',
  'Hi, I am Maya from Cebu. Into hiking and slow mornings.',
  'Language exchange: my Khmer for your English.',
  'Wa pa ko kabalo asa ang best nga kape diri.',
  'Walk along the riverside at 5pm, then street food.',
  'I work remotely and love board games.',
]) {
  const r = pub(t);
  check(`clean public: ${t}`, r.ok, r.reason);
}

// --- Contact details and handles are blocked on the board -------------------------------------------------------------------------
for (const t of [
  'email me at tom@example.com',
  'tom at gmail dot com',
  'see https://example.com/me',
  'www.mysite.ph',
  'find me on mysite dot com',
  'my number 0917 123 4567',
  'call +63 917 123 4567',
  'call +855 12 345 678',
  'follow @coffee.tom',
]) {
  const r = pub(t);
  check(`blocks contact: ${t}`, !r.ok && r.category === 'contact', JSON.stringify(r));
}

// --- Payment and scam terms ----------------------------------------------------------------------------------------------------------
for (const t of [
  'send via GCash please',
  'g-cash only',
  'send to my maya account',
  'paymaya is fine',
  'I trade crypto, ask me',
  'USDT investment pays daily',
  'looking for allowance',
  'just wire me the fare',
  'wire transfer first',
  'pa load naman',
  'send me load',
  'can you send money for the taxi',
  'Western Union works',
  'pay via KHQR or Bakong',
  'send pamasahe for grab',
  'transfer to my GoTyme',
]) {
  const r = pub(t);
  check(`blocks payment: ${t}`, !r.ok && r.category === 'payment', JSON.stringify(r));
}
check('"Maya" as a name is fine', pub('Maya and I will be there').ok);

// --- Off-platform pushes ---------------------------------------------------------------------------------------------------------------
for (const t of ['add me on telegram', 'WhatsApp me', 'message me on viber', 'hit me up on IG', 'text me on line app', 'add me on wechat']) {
  const r = pub(t);
  check(`blocks off-platform: ${t}`, !r.ok && r.category === 'off_platform', JSON.stringify(r));
  check(`blocks off-platform in notes too: ${t}`, !note(t).ok);
}

// --- Harassment / adult -----------------------------------------------------------------------------------------------------------------
for (const t of [
  'you look sexy',
  'nice body',
  'what is your bra size',
  'send nudes',
  'looking for a hookup',
  'fwb only',
  'fubu around makati',
  'open for walk tonight',
  'spakol near lahug',
  'iyot ta unya',
  'happy ending massage',
  'barfine included',
  'horny tonight',
  'ជួលស្រីនៅភ្នំពេញ',
]) {
  const r = pub(t);
  check(`blocks harassment/adult: ${t}`, !r.ok && (r.category === 'harassment' || r.category === 'adult'), JSON.stringify(r));
  check(`blocks harassment in notes too: ${t}`, !note(t).ok);
}

// --- Lengths and empties --------------------------------------------------------------------------------------------------------------------
check('empty blocked', pub('   ').category === 'empty');
check('empty allowed when optional', pub('', { allowEmpty: true }).ok);
check('too long', pub('a'.repeat(161), { maxLength: 160 }).category === 'too_long');
check('whitespace normalized', pub('  coffee   at  noon ').text === 'coffee at noon');
check('zero-width characters removed before matching', !pub('g\u200Bcash').ok);

// --- Pass notes: contacts masked, not rejected ---------------------------------------------------------------------------------------------------
{
  const r = note('Running late, my number is 0917 123 4567, table by the window');
  check('pass note with a number is allowed', r.ok, JSON.stringify(r));
  check('number masked', r.text.includes(MASK) && !/0917/.test(r.text), r.text);
  const e = note('Or email tom@example.com');
  check('email masked', e.ok && !e.text.includes('@example') && e.text.includes(MASK), e.text);
  const h = note('I am @coffee.tom there');
  check('handle masked', h.ok && !h.text.includes('@coffee'), h.text);
  const u = note('menu: https://example.com/menu');
  check('link masked', u.ok && !u.text.includes('example.com'), u.text);
  check('money still blocked in notes', !note('send gcash for the table').ok);
  check('plain plan untouched', note('See you at the corner table at 6').text === 'See you at the corner table at 6');
  const direct = maskContacts('ping +63 917 123 4567');
  check('maskContacts direct', direct.startsWith('ping') && direct.includes(MASK) && !/\d/.test(direct), direct);
}

console.log(`prepublish: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log('  FAIL', f);
  process.exit(1);
}
