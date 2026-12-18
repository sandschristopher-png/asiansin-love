// Brand and design guardrails: palette tokens, wordmark, no shadows / gradients / dark mode / round pills, UI copy rules,
// and the 6-digit email code helpers. Run: npm run brand:test
import fs from 'node:fs';
import path from 'node:path';
import { loadLib } from './lib/load-ts.mjs';

const authCode = await loadLib('authCode');

let passed = 0;
const failures = [];
const check = (name, ok) => (ok ? passed++ : failures.push(name));

const read = (f) => fs.readFileSync(f, 'utf8');
const walk = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))
    : [];
// Everything the live site renders (legacy/ is archived and not built).
const LIVE = ['app', 'components/site', 'components/board', 'components/safety', 'components/billing', 'components/admin', 'components/map', 'components/forms']
  .flatMap(walk)
  .filter((f) => /\.(tsx|ts)$/.test(f));

// --- Palette tokens --------------------------------------------------------------------------------------------------------
{
  const css = read('app/globals.css');
  const tokens = {
    '--color-canvas': '#F7F9F8',
    '--color-card': '#FFFFFF',
    '--color-hairline': '#D7E0DD',
    '--color-ink': '#111817',
    '--color-muted': '#4B5855',
    '--color-accent-strong': '#326273',
    '--color-accent': '#4E878C',
    '--color-accent-tint': '#EEF5F5',
    '--color-accent-live': '#65B891',
    '--color-danger': '#B9382C',
  };
  for (const [k, v] of Object.entries(tokens)) check(`token ${k} is ${v}`, css.includes(`${k}: ${v};`));
  check('light mode only (color-scheme: light)', css.includes('color-scheme: light;'));
  check('no dark mode media query', !/prefers-color-scheme:\s*dark/.test(css));
  const cssGrad = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\.ambient-glow-(?:hero|night) \{[\s\S]*?\}/g, '');
  check('no gradients in globals.css other than the two radial ambient glows', !/(linear|radial|conic)-gradient\(/.test(cssGrad) && /\.ambient-glow-hero \{[\s\S]*?radial-gradient/.test(css) && /\.ambient-glow-night \{[\s\S]*?radial-gradient/.test(css));
  const glowAlphas = [...(css.match(/\.ambient-glow-(?:hero|night) \{[\s\S]*?\}/g) || []).join(' ').matchAll(/rgba\([^)]*,\s*([\d.]+)\)/g)].map((m) => Number(m[1]));
  check('ambient glows stay at 6 to 10% opacity', glowAlphas.length >= 4 && glowAlphas.every((a) => a >= 0.06 && a <= 0.1), glowAlphas.join(','));
  const shadows = [...css.matchAll(/box-shadow:\s*([^;]+);/g)].map((m) => m[1].trim());
  // Shadows are glows only, all mint: the primary hover, the city stage ring and the sliding bar. No drop shadows.
  const glowOk = (v) => v.startsWith('none') || /^0 0 0 (1px|4px) rgba\(16, 185, 129/.test(v) || v === '0 0 12px var(--mint-glow)';
  check('no box-shadow other than the mint glows', shadows.every(glowOk), shadows.filter((v) => !glowOk(v)).join(' | '));
  check('mint + charcoal tokens', ['--mint: #10B981', '--mint-deep: #059669', '--mint-glow: rgba(16, 185, 129, 0.35)', '--mint-glow-subtle: rgba(16, 185, 129, 0.14)', '--bg: #F7F9F8', '--ink-muted: #4B5855', '--border: #D7E0DD'].every((t) => css.includes(t)));
  check('primary buttons are flat mint', /\.btn-primary \{\s*background: var\(--mint-deep\);/.test(css));
  check('canvas is the body background', read('app/layout.tsx').includes('bg-canvas'));
}

// --- Wordmark and type system ---------------------------------------------------------------------------------------------
{
  const wm = read('components/site/Wordmark.tsx');
  check('wordmark has no M badge', !/>\s*M\s*</.test(wm));
  const markLine = wm.split('\n').find((l) => l.includes('aria-hidden') && l.includes('bg-mint-deep')) || '';
  check('wordmark mark is one tiny flat square in the brand colour', /h-\[10px\] w-\[10px\]/.test(wm) && markLine.includes('${mark}') && !/rounded|border|shadow|gradient/.test(markLine));
  check('wordmark is one colour, title case', !/<span[^>]*text-accent[^-][^>]*>\s*in\s*<\/span>/.test(wm) && wm.includes('Meet in Asia\n'));
  check('wordmark is solid charcoal in the wordmark font, no heart', wm.includes('font-wordmark') && wm.includes('text-ink') && !/heart/i.test(wm.replace(/No heart/g, '')));
  const layout = read('app/layout.tsx');
  const css = read('app/globals.css');
  const og = read('app/board/[city]/image/route.tsx');
  check('wordmark font is Space Grotesk', layout.includes('Space_Grotesk') && layout.includes('--font-wordmark-face'));
  check('body font is Plus Jakarta Sans', layout.includes('Plus_Jakarta_Sans(') && css.includes('--font-sans: var(--font-sans-face)') && !layout.includes('IBM_Plex'));
  check('Newsreader italic is loaded for the accent word only', layout.includes('Newsreader(') && layout.includes("style: ['italic']") && css.includes('--font-accent:'));
  const home = read('app/page.tsx');
  check('Newsreader accent words live in one shared Accent helper', read('components/site/SectionHeading.tsx').includes('export function Accent'));
  const headings = [...home.matchAll(/<(h1|h2)\b[\s\S]*?<\/\1>/g)].map((m) => m[0]);
  check('at most one accent word per homepage heading', headings.length >= 2 && headings.every((h) => (h.match(/<Accent\b/g) || []).length <= 1));
  const accentUses = ['app', 'components'].flatMap((d) => fs.readdirSync(d, { recursive: true }).filter((f) => /\.tsx$/.test(f)).map((f) => `${d}/${f}`)).filter((f) => /[\s"'`]font-accent[\s"'`]/.test(read(f)));
  const allowedAccent = ['components/site/SectionHeading.tsx', 'app/join/page.tsx', 'components/board/CityLoungeCard.tsx'];
  check('accent serif only via the Accent helper, the /join overlay and the city placeholder', accentUses.every((f) => allowedAccent.includes(f)), accentUses.join(','));
  check('DM Sans is gone from the live site', !/DM_Sans/.test(layout) && !/--font-dm-sans/.test(css) && !/dm-sans/.test(og));
  check('share image uses IBM Plex Sans', og.includes("font('ibm-plex-sans-latin-400-normal.woff')") && fs.existsSync('assets/fonts/ibm-plex-sans-latin-600-normal.woff') && fs.existsSync('assets/fonts/IBMPlexSans-LICENSE.txt'));
  check('share image keeps mono for the meetup code only', (og.match(/fontFamily: 'Mono'/g) || []).length === 1 && /fontFamily: 'Mono'[^>]*>\{t\.code\}/.test(og));
  check('not the NoRoosters pairing (no Bricolage Grotesque)', !layout.includes('Bricolage'));
  check('share image wordmark has no M badge', !/>\s*M\s*<\/div>/.test(og) && og.includes("fontFamily: 'Wordmark'"));
  check('no 700 weight left in board headings', !/font-bold/.test(home + read('app/meetups/page.tsx') + read('app/meetups/[id]/page.tsx') + read('app/safety/page.tsx')));
}

// --- Monospace only for short codes ----------------------------------------------------------------------------------------
{
  const css = read('app/globals.css');
  check('.code is the monospace class', /\.code \{ font-family: var\(--font-mono\)/.test(css));
  check('.num is tabular body digits', /\.num \{ font-variant-numeric: tabular-nums; \}/.test(css));
  const card = read('components/board/MeetupCard.tsx');
  check('meetup card: no code on the card (it lives on the meetup page)', !card.includes('meetup.code'));
  check('meetup card: meta line and seats are tabular body digits', !/\bmono\b/.test(card) && /className="num[^"]*">\s*\{fmtDate\(meetup\.event_date\)\}/.test(card) && card.includes('className="seat-status num"'));
  const boardUi = ['components/board/MeetupCard.tsx', 'components/board/CityLoungeCard.tsx', 'app/meetups/page.tsx', 'app/meetups/[id]/page.tsx', 'app/page.tsx', 'app/pass/[id]/PassView.tsx', 'app/me/page.tsx'];
  const stray = boardUi.filter((f) => /className=[^>]*\bmono\b/.test(read(f)));
  check('no .mono class left in the board UI', stray.length === 0, stray.join(','));
}

// --- Homepage: city stage, city-synced board, flat sections ---------------------------------------------------------------
{
  const home = read('app/page.tsx');
  const css = read('app/globals.css');
  const hero = read('lib/cityHero.ts');
  const stage = read('components/home/CityHeroStage.tsx');
  const sw = read('components/home/CitySwitcher.tsx');
  const bar = read('components/site/useSlidingBar.ts');
  const tabs = read('components/site/UnderlineTabs.tsx');
  const homeCity = read('components/home/HomeCity.tsx');
  check('stage opens on Manila', hero.includes("DEFAULT_HERO_CITY: HeroCityKey = 'manila'") && homeCity.includes('useState<HeroCityKey>(DEFAULT_HERO_CITY)'));
  check('three cities in order: Manila, Cebu, Phnom Penh', [...hero.matchAll(/label: '([^']+)'/g)].map((m) => m[1]).join(',') === 'Manila,Cebu,Phnom Penh');
  check('stage photos exist', [...hero.matchAll(/src: '([^']+)'/g)].every((m) => fs.existsSync(`public${m[1]}`)));
  check('all three photos mounted at once (preloaded), Manila priority', stage.includes('HERO_CITIES.map((c, i)') && stage.includes('priority={i === 0}') && stage.includes("loading={i === 0 ? undefined : 'eager'}"));
  check('stage frame: 8px, hairline, responsive height, mint ring', stage.includes('rounded-[8px] border border-[#D7E0DD]') && stage.includes('min-h-[480px] sm:min-h-[540px] md:min-h-[600px]') && css.includes('.city-stage { box-shadow: 0 0 0 1px rgba(16, 185, 129, 0.22), 0 12px 40px -12px rgba(16, 185, 129, 0.18); }'));
  check('photos cover the stage at 20% from the top', stage.includes('object-cover') && /focus: '\d+% 20%'/.test(hero));
  check('one directional scrim', (stage.match(/bg-gradient-to-t from-black\/80 via-black\/35 to-black\/15/g) || []).length === 1);
  check('photo enter 1.07 to 1 over 550ms, exit to 1.04 over 450ms, overlapping', css.includes("transform: scale(1.07)") && css.includes('opacity 550ms cubic-bezier(0.22, 1, 0.36, 1)') && css.includes('transform: scale(1.04)') && css.includes('opacity 450ms cubic-bezier(0.22, 1, 0.36, 1)'));
  check('slow drift 1 to 1.025 over 12s', css.includes('to { transform: scale(1.025); }') && css.includes('city-drift 12s linear'));
  check('switcher: real tabs, 44px targets, one row, arrow keys', sw.includes('role="tablist"') && sw.includes('role="tab"') && sw.includes('aria-selected={on}') && sw.includes('min-h-[44px]') && sw.includes('whitespace-nowrap') && sw.includes("'ArrowRight'"));
  check('switcher type: inactive 45%, hover 80%, active bloom', css.includes('.city-tab { opacity: 0.45;') && css.includes('.city-tab:hover { opacity: 0.8; }') && css.includes('text-shadow: 0 0 24px rgba(16, 185, 129, 0.4)'));
  check('sliding bar: 2px mint, glow, spring 380/32, transform only', css.includes('height: 2px') && css.includes('box-shadow: 0 0 12px var(--mint-glow)') && hero.includes('stiffness 380, damping 32') && hero.includes("SPRING_EASE =\n  'linear(") && bar.includes('translateX(') && bar.includes('scaleX(') && !/transition: [^;]*(width|left)/.test(bar));
  check('mint focus rings', css.includes('.city-tab:focus-visible, .ul-tab:focus-visible { outline: 2px solid var(--mint);'));
  check('reduced motion: no scale, no drift', /prefers-reduced-motion: reduce\)[\s\S]*\.city-layer[^{]*\{ transform: none !important; \}[\s\S]*\.city-drift \{ animation: none !important; \}/.test(css));
  check('hero and board share one city', stage.includes('useHomeCity()') && homeCity.includes('export function HomeCityBoard') && home.includes('<HomeCityProvider>') && /<CityHeroStage \/>[\s\S]*<HomeCityBoard panels=\{panels\} \/>[\s\S]*<\/HomeCityProvider>/.test(home));
  check('board heading follows the city', homeCity.includes('Open meetups in {label}'));
  check('board filters are text tabs with the sliding underline', homeCity.includes('<UnderlineTabs') && tabs.includes('className="city-bar"') && tabs.includes('min-h-[44px]'));
  const grid = read('lib/board/grid.ts');
  check('one grid pattern: 1 column, 2 from md, gap-4, via one helper', grid.includes("'grid grid-cols-1 gap-4 md:grid-cols-2'") && ['app/page.tsx', 'app/meetups/page.tsx', 'app/cities/[slug]/page.tsx'].every((f) => read(f).includes('meetupGridClass(')));
  check('three cards go to three columns from lg (no orphan slot)', grid.includes('count % 2 === 1 && count % 3 === 0') && grid.includes('lg:grid-cols-3'));
  check('one container and band rhythm', home.includes("WRAP = 'mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8'") && home.includes("BAND = 'py-12 md:py-16'"));
  check('how it works: flat 01 / 02 / 03 row', home.includes("String(i + 1).padStart(2, '0')") && home.includes('md:grid-cols-3') && (home.match(/title: '/g) || []).length === 3);
  check('no tiny city pills or chips on the homepage', !/\bchip\b|rounded-full/.test(home + stage + sw + homeCity));
  check('credits stay quiet: none on the stage', !/Photo:|Wikimedia|CC BY/.test(stage.replace(/Photos: Camille/, '')));
  check('no caption under the stage; Camille is credited in the trust strip as editorial host, not a member', !stage.includes('not a member.') && read('components/site/SiteFooter.tsx').includes("'Photos: Camille, our editorial host, not a member'"));
  check('preview notice is out of the page flow', read('components/site/SectionHeading.tsx').includes('<details className="fixed bottom-3 left-3 z-50'));
  check('no icons or SVGs on the homepage, cards or empty states', ['app/page.tsx', 'components/board/MeetupCard.tsx', 'components/board/EmptyBoard.tsx', 'components/home/CityHeroStage.tsx', 'components/home/CitySwitcher.tsx', 'components/home/HomeCity.tsx'].every((f) => !/lucide-react|<svg/.test(read(f))));
  check('page clips sideways overflow', home.includes('<div className="overflow-x-clip">'));
  const sr = read('components/site/ScrollReveal.tsx');
  check('ScrollReveal: IntersectionObserver, 0.15, once', sr.includes('IntersectionObserver') && sr.includes('threshold: 0.15') && sr.includes('io.disconnect()'));
  check('all reveal motion off for reduced motion, visible without JS', /prefers-reduced-motion: reduce\)[\s\S]*\[data-reveal\], \.reveal-line, \.index-row::before, \.index-row:last-child::after \{ opacity: 1 !important; transform: none !important/.test(css) && read('app/layout.tsx').includes('<noscript>'));
  check('motion imports no animation library', ['app/page.tsx', 'components/home/CityHeroStage.tsx', 'components/home/CitySwitcher.tsx', 'components/site/useSlidingBar.ts', 'components/site/ScrollReveal.tsx'].every((f) => !/from '(framer-motion|gsap|motion|react-spring)/.test(read(f))));
}

// --- Board: four-slot cards, calm empty state, one trust strip ------------------------------------------------------------
{
  const card = read('components/board/MeetupCard.tsx');
  check('card: category and seat status, title, one meta line, host row', card.includes('className="seat-status num"') && card.includes('line-clamp-2 text-[16px] font-semibold') && card.includes('{fmtDate(meetup.event_date)} · {start} · {meetup.place}') && card.includes('h-7 w-7 flex-none items-center justify-center rounded-[6px]') && card.includes('View details'));
  check('card: no tags, perforation, Met IRL or Today dot', !/perforation|host_met_irl|live-dot|tag-accent|CITY_TAG/.test(card));
  check('card padding p-4, p-5 from md', card.includes('p-4 md:p-5'));
  const empty = read('components/board/EmptyBoard.tsx');
  check('empty state: one white card, title, line, one CTA', empty.includes('rounded-[8px] border border-hairline bg-white p-8 text-center md:p-10') && empty.includes('No meetups posted in ${cityName} yet.') && empty.includes('Grab a coffee, a walk, or a coworking table and open the first seat.') && empty.includes('+ Post the first meetup') && !empty.includes('OpenSlotCard'));
  check('no zero counters on city cards', read('components/board/CityLoungeCard.tsx').includes("counts.tables_open > 0 ?") && !fs.existsSync('components/board/BoardCounts.tsx'));
  const footer = read('components/site/SiteFooter.tsx');
  check('one slim trust strip near the footer', footer.includes("['Public places only', 'No payments between members', 'Host-moderated', 'Members 18+', 'Photos: Camille, our editorial host, not a member']") && footer.includes('border-y border-hairline') && footer.includes('py-4 text-[13px] text-muted'));
  check('/meetups filters: city tabs and one plan select, no chips', read('app/meetups/page.tsx').includes('<UnderlineTabs') && read('app/meetups/page.tsx').includes('<PlanSelect') && !read('app/meetups/page.tsx').includes('className="chip"'));
}

// --- Live UI: no shadows, gradients, dark variants, round pills; copy rules ----------------------------------------------
{
  const offenders = (re) => LIVE.filter((f) => re.test(read(f)));
  const list = (a) => (a.length ? `: ${a.join(', ')}` : '');
  const shadow = offenders(/(?<![\w-])shadow-(?:2xs|xs|sm|md|lg|xl|2xl|inner|\[)/);
  check(`no shadow utilities${list(shadow)}`, shadow.length === 0);
  // The one allowed gradient in markup: the charcoal-teal scrim under the /join photo overlay type.
  const grad = offenders(/bg-gradient-|(?:linear|radial|conic)-gradient\(/).filter((f) => f !== 'app/join/page.tsx');
  check(`no gradients outside the /join scrim${list(grad)}`, grad.length === 0 && (read('app/join/page.tsx').match(/bg-gradient-/g) || []).length === 1);
  const dark = offenders(/(?<![\w-])dark:/);
  check(`no dark: variants${list(dark)}`, dark.length === 0);
  const round = offenders(/(?<![\w-])rounded-(?:full|xl|2xl|3xl|t-xl|t-2xl|t-3xl)(?![\w-])/);
  check(`no round pills or >8px corners${list(round)}`, round.length === 0);
  // Em dash, en dash and the Unicode arrows block, anywhere in live source (UI text lives there).
  const dashes = offenders(/[\u2013\u2014\u2190-\u21FF]/);
  check(`no em dashes, en dashes or unicode arrows${list(dashes)}`, dashes.length === 0);
  // Code comments may say "dating-era" when describing what was archived; rendered copy may not.
  const noComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const dating = LIVE.filter((f) => /\b(dating|mail-order|bride|spouse|hookup|romance)\b/i.test(noComments(read(f))));
  check(`no dating copy${list(dating)}`, dating.length === 0);
}

// --- Copy cleanups ----------------------------------------------------------------------------------------------------------
{
  const join = read('app/join/JoinForm.tsx');
  check('join sends a verification code', join.includes("'Send verification code'") && !join.includes('Email me a sign-in link'));
  check('join has the code step', join.includes('/api/auth/verify-code') && join.includes('autoComplete="one-time-code"'));
  check('footer has no Local Pass link', !read('components/site/SiteFooter.tsx').includes('Local Pass'));
  const me = read('app/me/page.tsx');
  check('My board shows no Local Pass pitch', !me.includes('See Local Pass') && !me.includes('Optional: up to 3 open tables') && !me.includes('Optional: up to 3 open meetups'));
  check('post-a-meetup limit has no Local Pass upsell', !read('app/meetups/new/page.tsx').includes('About Local Pass'));
  const rb = read('components/safety/ReportButton.tsx');
  check('Report buttons always name someone', !rb.includes("buttonLabel = 'Report'") && rb.includes('`Report ${memberLabel}`'));
  check('header search is a plain city search', read('components/site/SearchBox.tsx').includes("placeholder = 'Search a city'"));
  const header = read('components/site/SiteHeader.tsx');
  check('header CTA is the flat mint primary', header.includes('<Link href={cta.href} className="btn-primary">'));
}

// --- 6-digit email code helpers -----------------------------------------------------------------------------------------------
{
  check('code: 6 digits', authCode.normalizeEmailCode('123456') === '123456');
  check('code: spaces and dashes ignored', authCode.normalizeEmailCode(' 123 456 ') === '123456' && authCode.normalizeEmailCode('123-456') === '123456');
  check('code: too short rejected', authCode.normalizeEmailCode('12345') === null);
  check('code: letters rejected', authCode.normalizeEmailCode('12a456') === null);
  check('code: 10 digits accepted, 11 rejected', authCode.normalizeEmailCode('1234567890') === '1234567890' && authCode.normalizeEmailCode('12345678901') === null);
  check('code: non-string rejected', authCode.normalizeEmailCode(123456) === null);
  check('email: trimmed and lowercased', authCode.normalizeEmail('  Ana@Example.COM ') === 'ana@example.com');
  check('email: invalid rejected', authCode.normalizeEmail('ana@') === null && authCode.normalizeEmail(42) === null);
}

// --- Meetups rename and no Spot Map ---------------------------------------------------------------------------------------
{
  const header = read('components/site/SiteHeader.tsx');
  const footer = read('components/site/SiteFooter.tsx');
  check('nav says Meetups and links /meetups', header.includes("{ href: '/meetups', label: 'Meetups' }"));
  check('no Spot map in header or footer', !/Spot map|'\/map'/.test(header + footer));
  check('no Tables in header or footer', !/Tables|Open a table|'\/tables/.test(header + footer));
  check('map page and spots API are gone', !fs.existsSync('app/map') && !fs.existsSync('app/api/spots') && !fs.existsSync('app/tables'));
  const cfg = read('next.config.ts');
  check('/tables and /map redirect to /meetups', cfg.includes("to('/tables', '/meetups')") && cfg.includes("to('/tables/:path*', '/meetups/:path*')") && cfg.includes("to('/map', '/meetups')"));
  const home = read('app/page.tsx');
  check('homepage has no Spot Map teaser', !/Spot Map|MapPreview|getSpots/.test(home));
  check('homepage board heading names the active city', read('components/home/HomeCity.tsx').includes('Open meetups in {label}') && home.includes('<HomeCityBoard'));
  check('safety copy names public places, not the Spot Map', !/Spot Map|300 m/.test(read('app/safety/page.tsx')) && read('app/safety/page.tsx').includes('hotel rooms are never allowed'));
  check('privacy copy has no map tiles or location check', !/OpenFreeMap|300 m/.test(read('app/privacy/page.tsx')));
  check('geolocation is switched off', cfg.includes('geolocation=()'));
  const form = read('app/meetups/new/PostMeetupForm.tsx');
  check('post form has the public place input and checkbox', form.includes('Public place or neighborhood') && form.includes('type="checkbox"') && form.includes('PLACE_PLACEHOLDER'));
}

for (const f of failures) console.log(`  FAIL ${f}`);
console.log(`brand: ${passed} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
