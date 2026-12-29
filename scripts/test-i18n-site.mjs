// Live-site translations: English fallback, dates and times, and the language picked on arrival.
// Run: node scripts/test-i18n-site.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import { loadLib } from './lib/load-ts.mjs';

const { SITE_LOCALES, ENGLISH, siteText, siteParts, splitLocale, localePath, offerFor } = await loadLib('i18n/site');

let passed = 0;
const failures = [];
const eq = (name, got, want) => (JSON.stringify(got) === JSON.stringify(want) ? passed++ : failures.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`));

// Fallback: whatever is wrong with a dictionary, the visitor reads English.
const th = (dict) => ({ locale: 'th', dict });
eq('English', siteText(ENGLISH, 'Hi, {name}', { name: 'Ana' }), 'Hi, Ana');
eq('translated', siteText(th({ 'Hi, {name}': 'สวัสดี {name}' }), 'Hi, {name}', { name: 'Ana' }), 'สวัสดี Ana');
eq('missing sentence', siteText(th({}), 'Hi, {name}', { name: 'Ana' }), 'Hi, Ana');
eq('blank translation', siteText(th({ Post: '  ' }), 'Post'), 'Post');
eq('not a string', siteText(th({ Post: null }), 'Post'), 'Post');
eq('lost placeholder', siteText(th({ 'Hi, {name}': 'สวัสดี' }), 'Hi, {name}', { name: 'Ana' }), 'Hi, Ana');
eq('lost slot', siteText(th({ '<b>Hi</b>': 'สวัสดี' }), '<b>Hi</b>'), '<b>Hi</b>');
eq('dictionary not in yet', siteText(th(null), 'Post'), 'Post');
eq('note never shown', siteText(th({}), 'May||short'), 'May');
eq('object names are not translations', siteText(th({}), 'constructor'), 'constructor');
eq('slots', siteParts('Read our <terms>Terms</terms>.'), [{ text: 'Read our ' }, { text: 'Terms', slot: 'terms' }, { text: '.' }]);

// Dates, times and counts, with the real dictionaries.
const real = Object.fromEntries(SITE_LOCALES.filter((l) => l !== 'en').map((l) => [l, { locale: l, dict: JSON.parse(fs.readFileSync(`messages/site/${l}.json`, 'utf8')) }]));
eq('th date', siteText(real.th, 'Fri 18 Dec'), 'ศ. 18 ธ.ค.');
eq('km date', siteText(real.km, '18 Dec'), '18 ធ្នូ');
eq('May short and full differ', [siteText(real.th, '3 May'), siteText(real.th, 'May 2027')], ['3 พ.ค.', 'พฤษภาคม 2027']);
eq('th 24-hour range', siteText(real.th, '12 to 5 PM'), '12:00–17:00');
eq('km morning', siteText(real.km, '8 AM to 12 PM'), '8:00–12:00');
eq('midnight', siteText(real.th, '12:30 AM'), '0:30');
eq('day and time', siteText(real.th, 'Sun 27 Dec, 12 to 5 PM'), 'อา. 27 ธ.ค., 12:00–17:00');
eq('counts', siteText(real.th, '3 going (up to 6)'), 'ไป 3 คน (ไม่เกิน 6)');
eq('refused text names its field', siteText(real.th, 'Title: Write a few words first.'), 'ชื่อมีตอัป: เขียนสักสองสามคำก่อน');
eq('unknown text stays English', siteText(real.km, 'Sunset walk with 3 friends'), 'Sunset walk with 3 friends');
for (const [l, site] of Object.entries(real)) {
  eq(`${l}: the short Post starts Post a meetup, so small phones can cut it`, siteText(site, 'Post a meetup').startsWith(siteText(site, 'Post')), true);
}

// Addresses: /km and /th in front of the English path, never on staff pages or server routes.
eq('split', ['/km', '/th/cities/bangkok', '/cities', '/thai', '/km/admin', '/km/api/seats', '/fil/cities'].map((p) => Object.values(splitLocale(p)).join(' ')), ['km /', 'th /cities/bangkok', ' /cities', ' /thai', ' /km/admin', ' /km/api/seats', ' /fil/cities']);
eq('join', [localePath('/', 'km'), localePath('/km/me', 'th'), localePath('/th/cities', 'en'), localePath('/admin/reports', 'km')], ['/km', '/th/me', '/cities', '/admin/reports']);

// The offer: the browser's own Khmer or Thai first, then the country. Never Filipino.
eq('browser', [offerFor('th-TH,th;q=0.9,en;q=0.8', 'KH'), offerFor('en-US,km;q=0.7,th;q=0.5', null), offerFor('en,th;q=0', null)], ['th', 'km', null]);
eq('country', [offerFor('en-US,en;q=0.9', 'KH'), offerFor(null, 'TH'), offerFor('fil-PH,en', 'PH'), offerFor('en', 'US')], ['km', 'th', null, null]);

// The language set before the first paint: the address, then the saved choice, else English whatever the browser says.
const script = /export const SCRIPT = `([\s\S]*?)`;\n/.exec(fs.readFileSync('components/site/EarlyState.tsx', 'utf8'))[1].replace(/\\\\/g, '\\');
const arrive = (cookie, pathname = '/') => {
  const attrs = {};
  const h = { lang: 'en', setAttribute: (k, v) => (attrs[k] = v) };
  vm.runInNewContext(script, { document: { documentElement: h, cookie }, location: { search: '', pathname }, navigator: { languages: ['th'], language: 'th' } });
  return `${h.lang}${'data-lang-pending' in attrs ? ' pending' : ''}`;
};
eq('a Thai browser is not switched by itself', arrive(''), 'en');
eq('saved Khmer', arrive('a=1; mia_lang=km'), 'km pending');
eq('saved English', arrive('mia_lang=en'), 'en');
eq('an earlier choice of Filipino, or a broken one', [arrive('mia_lang=fil'), arrive('mia_lang=thx')], ['en', 'en']);
eq('address', [arrive('', '/th'), arrive('mia_lang=en', '/km/cities'), arrive('', '/thai')], ['th pending', 'km pending', 'en']);

if (failures.length) {
  console.error(failures.join('\n'));
  console.error(`\n${failures.length} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`i18n site: ${passed} checks passed`);
