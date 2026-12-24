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

// --- Ordinary words that are also money or solicitation words ---------------------------------------------------------
for (const t of [
  'Just a short time in Bangkok', 'Long time in Manila, new to Cebu', 'Take a Grab to BGC', 'Angkas or MoveIt from Makati works', 'JoyRide drops you at the door',
  'BTS to Ari, then a short walk', 'Bolt is cheap at night here', 'PassApp or a tuk-tuk to Riverside', 'A wise friend told me about this cafe',
  'I work at a hospital in Cebu', 'Coffee with no sugar please', 'The museum has a new wing', 'Send photos of the new wing to my friend', 'The kayak place takes a deposit',
  'We each pay the deposit to the kayak place first', 'My room faces the park, so I know the area', 'Come to my favorite cafe', 'Come to the escape room with us', 'There is room for two more',
  'Not looking for a girlfriend, just friends', 'Looking for a gift for my girlfriend', 'My girlfriend and I are looking for board game friends', 'Looking for running friends',
]) {
  const r = pub(t);
  check(`normal words pass: ${t}`, r.ok, r.category);
}
for (const [t, category] of [
  ['Transfer to my ABA', 'payment'], ['Send it to my Wing', 'payment'], ['Pay the deposit to me first', 'payment'], ['Send me money through Wise', 'payment'],
  ['Come to my room', 'adult'], ['come over to my hotel room', 'adult'], ['Short time in my hotel', 'adult'], ['short time 1500', 'adult'],
  ['Looking for a girlfriend', 'dating'], ['looking for a serious boyfriend', 'dating'],
]) {
  check(`blocked as ${category}: ${t}`, pub(t).category === category, JSON.stringify(pub(t)));
  check(`blocked in notes too: ${t}`, !note(t).ok);
}

// --- Payment apps, paid company, and disclaimers ----------------------------------------------------------------------------
for (const t of [
  'PayPal me', 'pay pal ok', 'Venmo is easiest', 'cash app ok', 'zelle works', 'Revolut works', 'LINE Pay ok', 'gkash accepted', 'tip $mike22', 'USDC only', 'Metamask',
  'send to 0x52908400098527886E0F7030069857D2E4169EE7', 'TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE', 'my wallet address is below', 'bank transfer first', 'send gift cards', 'help me pay my rent',
  'No GCash, PayPal me', 'No GCash but PayPal works', 'No PayPal, just send GCash', 'No GCash? Venmo then', 'No GCash, PayPal or Venmo works', 'No crypto. Send money to me', 'No money no meet, GCash first', 'No problem, send money',
]) {
  check(`blocks payment: ${t}`, pub(t).category === 'payment', JSON.stringify(pub(t)));
  check(`blocks payment in notes too: ${t}`, !note(t).ok);
}
for (const t of ['DM for rates', 'message me about my services', 'my rate is 2k', 'rates apply', 'paid companion', 'companion for the night', 'rent a girlfriend', 'No hookups, sex only', 'No escorts, hookup tonight']) {
  check(`blocks solicitation: ${t}`, ['adult', 'harassment'].includes(pub(t).category), JSON.stringify(pub(t)));
  check(`blocks solicitation in notes too: ${t}`, !note(t).ok);
}
for (const t of [
  'No GCash please', 'No payments, no GCash, no crypto.', 'No GCash, PayPal or Venmo.', 'Not looking for sponsors', 'No hookups, just friends', 'Never send money to anyone', "Please don't send money to anyone", 'No solicitation please',
  'No money needed, just show up', 'Not here for hookups. Coffee and board games!', 'Everyone pays for their own coffee', 'Split the bill', 'Bring cash for the ferry', 'Cash only cafe', 'Entrance is 100 pesos',
  'I lost my wallet here once', 'Wallet friendly lunch', 'Foot massage place after the hike', 'Just 2 of us for coffee', 'Ask for rates at the kayak shop', 'Bring $20 for lunch', 'Night market and drinks', 'My bank is near the park',
]) {
  check(`disclaimer or normal plan passes: ${t}`, pub(t).ok, pub(t).category);
  check(`and in notes: ${t}`, note(t).ok, note(t).category);
}
check('a disclaimer does not hide a handle', pub('No GCash. Find me @coffee.tom').category === 'contact');
check('a disclaimer is stored as written', pub('No GCash please').text === 'No GCash please');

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
