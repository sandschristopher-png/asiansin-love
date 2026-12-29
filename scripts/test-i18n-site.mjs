// Live-site translations: English fallback, dates and times, and the language picked on arrival.
// Run: node scripts/test-i18n-site.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import { loadLib } from './lib/load-ts.mjs';

const { SITE_LOCALES, ENGLISH, siteText, siteParts } = await loadLib('i18n/site');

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
eq('fil date', siteText(real.fil, 'Fri 18 Dec'), 'Biy 18 Dis');
eq('th date', siteText(real.th, 'Fri 18 Dec'), 'ศ. 18 ธ.ค.');
eq('km date', siteText(real.km, '18 Dec'), '18 ធ្នូ');
eq('May short and full differ', [siteText(real.th, '3 May'), siteText(real.th, 'May 2027')], ['3 พ.ค.', 'พฤษภาคม 2027']);
eq('th 24-hour range', siteText(real.th, '12 to 5 PM'), '12:00–17:00');
eq('km morning', siteText(real.km, '8 AM to 12 PM'), '8:00–12:00');
eq('fil keeps AM and PM', siteText(real.fil, '5 to 10 PM'), '5 PM - 10 PM');
eq('midnight', siteText(real.th, '12:30 AM'), '0:30');
eq('day and time', siteText(real.th, 'Sun 27 Dec, 12 to 5 PM'), 'อา. 27 ธ.ค., 12:00–17:00');
eq('counts', siteText(real.fil, '3 going (up to 6)'), '3 pupunta (max 6)');
eq('refused text names its field', siteText(real.fil, 'Title: Write a few words first.'), 'Pamagat: Sumulat muna ng ilang salita.');
eq('unknown text stays English', siteText(real.km, 'Sunset walk with 3 friends'), 'Sunset walk with 3 friends');
for (const [l, site] of Object.entries(real)) {
  eq(`${l}: the short Post starts Post a meetup, so small phones can cut it`, siteText(site, 'Post a meetup').startsWith(siteText(site, 'Post')), true);
}

// The language picked before the first paint: the footer choice, then the browser's list, else English.
const script = /export const SCRIPT = `([\s\S]*?)`;\n/.exec(fs.readFileSync('components/site/EarlyState.tsx', 'utf8'))[1].replace(/\\\\/g, '\\');
const arrive = (cookie, languages) => {
  const attrs = {};
  const h = { lang: 'en', setAttribute: (k, v) => (attrs[k] = v) };
  vm.runInNewContext(script, { document: { documentElement: h, cookie }, location: { search: '' }, navigator: { languages, language: languages?.[0] } });
  return `${h.lang}${'data-lang-pending' in attrs ? ' pending' : ''}`;
};
eq('Thai browser', arrive('', ['th-TH', 'en-US']), 'th pending');
eq('Tagalog code', arrive('', ['tl-PH']), 'fil pending');
eq('Khmer', arrive('', ['km']), 'km pending');
eq('English first', arrive('', ['en-US', 'th']), 'en');
eq('unsupported, then Thai', arrive('', ['ja', 'th']), 'th pending');
eq('unsupported only', arrive('', ['ja']), 'en');
eq('choice wins over the browser', arrive('a=1; mia_lang=en', ['th']), 'en');
eq('choice of Khmer', arrive('mia_lang=km', ['en-US']), 'km pending');
eq('broken choice', arrive('mia_lang=zz', ['th']), 'th pending');
eq('no language list', arrive('', undefined), 'en');

if (failures.length) {
  console.error(failures.join('\n'));
  console.error(`\n${failures.length} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`i18n site: ${passed} checks passed`);
