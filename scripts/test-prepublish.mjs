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

// --- Everyday plans pass, and the same words used to push, sell or flirt do not ----------------------------------------------
for (const t of [
  'Just a casual hangout, no hookups please', 'No solicitation please, just coffee', 'No GCash, no sponsors, just friends', 'Not looking for sponsors', 'Casual hangout at the mall', 'Split the bill, everyone pays their own',
  'Bring cash for the ferry', 'Bring some cash, stalls do not take cards', 'Entrance fee is 200 pesos per person', 'Free walk, no fee', 'Line up outside at 5pm', 'Lets meet at the ATM next to Starbucks',
  'My room mate is coming too', 'Massage chairs at the mall then coffee', 'Escape room at 7', 'Happy hour drinks at a rooftop bar', 'Lets watch a movie, popcorn on me', 'Two of us from Makati, one night in Cebu',
  'Bar crawl with friends', 'Looking for friends to explore the city', 'Not here to date, just friends', 'No romance, just new friends', 'Trip to Wing Chun class', 'Trying the new massage place? no, just coffee',
  'Bring your wallet and water', 'Basketball game, meet by the body shop', 'Sexual jokes not welcome', 'Sushi date with friends', 'Dates and nuts at the market', 'Any ladies and gents welcome',
  'Swimming at the beach, bring a towel', 'Lets eat balut and drink beer', 'Book club: Crypto by Steven Levy', 'Bitcoin Pizza Day trivia', 'Working in finance, love investment podcasts', 'Board games and boba',
  'Ons and offs, slow week', 'Cocktail making class', 'Cockfight museum tour', 'Hot pot dinner', 'Hot yoga then smoothies', 'Meet at the Western Union on Ayala',
  'Message me here if you are late', 'Meet at gate 2, 10:30', 'Riverside walk 5.30 pm 24 12 2026', 'Pay for your own food', 'No payment needed', 'No money needed, free event',
  'Girls night, no drama', 'Walk rate slow, about 4 km', 'Open for booking badminton court together', 'Maya and I will be there', 'Ask me about my hometown', 'My service dog comes too',
  'My services are at church on Sunday', 'IG spots around BGC', 'Photo walk for your instagram', 'Facebook marketplace tips', 'I hire bikes for the group', 'The bill is split, no allowance for late people',
  'Tita bakes the best cake', 'Eth no food tour', 'Signal Hill walk', 'Ice cream and a chat', 'Sunday Mass then lunch', 'Karaoke night in Makati, terrible singers welcome',
  'Early bird breakfast at Salcedo Market', 'One night in Bangkok, want street food company', 'Try-ons at the ukay-ukay', 'Add-ons are extra at the samgyup place', 'Instagrammable cafes in Lahug', 'Insta-worthy sunset at the riverside',
  'Rainy day board games', 'We can meet at the condo lobby then walk', 'Learning Khmer, teach me five words', 'Anyone up for badminton? Open for booking a court at 7', 'Documentary about bitcoin then coffee', 'I am an investment banker who bakes',
  'Meet by the Cebuana Lhuillier on Colon', 'Tickets are 350 each, pay at the gate', 'Bring 500 pesos for the boat', 'Finding a date that works for everyone', 'Looking for a date and time that suits us', 'Dates: 24-12-2026',
  'Naughty or nice Christmas party', 'My favorite place to read', 'Come to my favorite place for halo-halo', 'Meet at my place of work, the cafe downstairs', 'Photos for the gram', 'No selfies for tiktok please',
  'Rate my playlist', 'Free museum day', 'I run the FB marketplace stall', 'Hiking Osmena Peak, leaving 4 am', 'Beginner salsa class', 'Dog friendly walk',
  'Coworking, then ramen', 'Movie night: Dune Part Two', 'Can we do Sunday 9 am instead?', 'Baggage allowance tips for Cebu Pacific', 'Teaching knife skills', 'Hotel lobby cafe at Raffles',
  'Massage chair race lol', 'Swap books, keep the good ones', 'Fun run 5k', 'I teach yoga, my classes are on Sunday', 'Volleyball, need two more', 'Pay at the counter, no minimum',
  'Bank holiday brunch',
]) {
  check(`everyday plan passes: ${t}`, pub(t).ok, pub(t).category);
}
for (const t of [
  'Pay me via PayPal', 'GCash first before meet', 'send gift card', 'my rates are 2000', 'open for booking dm me', 'sugar daddy wanted',
  'No GCash but Maya works', 'No money no meet', 'come to my hotel room', 'looking for a sexy girlfriend', 'g c a s h ok', 'ge-cash',
  'telegram me @anna', 'dm for rates', 'paid companion available', 't.me/annaph', 'add me on wh4tsapp', 'need sponsor for tuition',
  'send me load', 'USDT trading profit', 'wechat id anna88', 'meet in my condo', 'short time 1500', 'extra service available',
  'ST/LT available', 'naughty fun tonight', 'looking for a date tonight', 'No hookups? jk hookups ok', 'happy ending massage', 'Follow my IG annaph',
  'what is your insta', 'ig: coffeetom', 'add my facebook', 'IG spots, add me on ig', 'one night with me', 'one night in my hotel',
  'one night in hotel 3k', 'bitcoin podcast, dm me to earn', 'Book club: crypto trading signals', 'investment club, guaranteed returns', 'send it at the Western Union', 'pay me near the Western Union',
  'open for booking tonight', 'open for booking 2k', 'my services are in BGC, 2k', 'walk rate 1500', 'ST only 1k', 'come to my apartment',
  'hang out at my place tonight', 'chill in my condo', 'looking for a hot date tonight', 'looking for a date', 'lets get naughty', 'No cash, no meet',
  'gee cash only', 'ONS tonight', 'call 0917 24 12 2026', '24 12 2026 55', 'facebook me', 'fb: Tom Cruz',
  'crypto gains, ask me how', 'need allowance', 'join my investment group', 'visit me at my studio', 'meet at your condo', 'naughty chat?',
  'bitcoin accepted',
]) {
  check(`still blocked: ${t}`, !pub(t).ok);
}
check('a private home gets its own reason', pub('come to my apartment').category === 'private_place');
check('a date is not masked in notes, a number is', note('See you 24 12 2026').text === 'See you 24 12 2026' && note('call 0917 24 12 2026').text.includes(MASK));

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
