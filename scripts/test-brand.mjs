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
    '--color-canvas': '#FAF7F2',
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
  check('mint + charcoal tokens', ['--mint: #10B981', '--mint-deep: #059669', '--mint-glow: rgba(16, 185, 129, 0.35)', '--mint-glow-subtle: rgba(16, 185, 129, 0.14)', '--bg: #FAF7F2', '--ink-muted: #4B5855', '--border: #D7E0DD'].every((t) => css.includes(t)));
  check('primary buttons are flat mint', /\.btn-primary \{\s*background: var\(--mint-deep\);/.test(css));
  check('canvas is the body background', read('app/layout.tsx').includes('bg-canvas'));
  check('soft shape tokens: 12px controls, 24px cards, pill buttons', ['--radius-control: 12px', '--radius-card: 24px', '--radius-pill: 9999px'].every((t) => css.includes(t)) && /\.btn-primary,\s*\.btn-secondary,\s*\.btn-quiet \{[^}]*border-radius: var\(--radius-pill\)/.test(css));
}

// --- Wordmark and type system ---------------------------------------------------------------------------------------------
{
  const wm = read('components/site/Wordmark.tsx');
  check('wordmark has no M badge', !/>\s*M\s*</.test(wm));
  const markLine = wm.split('\n').find((l) => l.includes('aria-hidden') && l.includes('bg-mint-deep')) || '';
  check('wordmark mark is one small flat mint dot', /h-\[10px\] w-\[10px\]/.test(wm) && markLine.includes('${mark}') && markLine.includes('rounded-full') && !/border|shadow|gradient/.test(markLine));
  check('wordmark is one colour, title case', !/<span[^>]*text-accent[^-][^>]*>\s*in\s*<\/span>/.test(wm) && wm.includes('Meet in Asia\n'));
  check('wordmark is solid charcoal in the wordmark font, no heart', wm.includes('font-wordmark') && wm.includes('text-ink') && !/heart/i.test(wm.replace(/No heart/g, '')));
  const layout = read('app/layout.tsx');
  const css = read('app/globals.css');
  const og = read('app/board/[city]/image/route.tsx');
  check('wordmark font is Space Grotesk', layout.includes('Space_Grotesk') && layout.includes('--font-wordmark-face'));
  check('body font is Plus Jakarta Sans', layout.includes('Plus_Jakarta_Sans(') && css.includes('--font-sans: var(--font-sans-face)') && !layout.includes('IBM_Plex'));
  check('Fraunces italic is loaded for the accent word only', layout.includes('Fraunces(') && !layout.includes('Newsreader') && layout.includes("style: ['italic']") && css.includes('--font-accent:'));
  const home = read('app/page.tsx');
  check('accent words live in one shared Accent helper', read('components/site/SectionHeading.tsx').includes('export function Accent'));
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

// --- Homepage: full-bleed hero, one city selector, city-synced board, soft sections ---------------------------------------
{
  const home = read('app/page.tsx');
  const css = read('app/globals.css');
  const hero = read('lib/cityHero.ts');
  const heroUi = read('components/home/HomeHero.tsx');
  const pills = read('components/home/CityPills.tsx');
  const tabs = read('components/site/UnderlineTabs.tsx');
  const homeCity = read('components/home/HomeCity.tsx');
  check('old city stage is gone', !fs.existsSync('components/home/CityHeroStage.tsx') && !fs.existsSync('components/home/CitySwitcher.tsx') && !/city-stage|city-layer|city-drift/.test(css));
  check('hero: one full-bleed cafe photo, priority, cover', heroUi.includes('src="/images/camille/hero.webp"') && heroUi.includes('priority') && heroUi.includes('object-cover') && heroUi.includes('sizes="100vw"') && fs.existsSync('public/images/camille/hero.webp'));
  check('hero: one soft bottom scrim', (heroUi.match(/bg-gradient-to-t/g) || []).length === 1);
  check('hero tagline with one luminous accent word', heroUi.includes('Meet new friends over') && heroUi.includes('<Accent luminous>coffee</Accent>') && css.includes('.hero-accent {'));
  check('no city names or controls on the hero photo', !/Manila|Cebu|Phnom Penh|HERO_CITIES|CityPills/.test(heroUi));
  check('no photo credit on the hero', !/Photo:|Wikimedia|CC BY/.test(heroUi));
  check('homepage opens on Manila', hero.includes("DEFAULT_HERO_CITY: HeroCityKey = 'manila'") && homeCity.includes('useState<HeroCityKey>(DEFAULT_HERO_CITY)'));
  check('three cities in order: Manila, Cebu, Phnom Penh', [...hero.matchAll(/label: '([^']+)'/g)].map((m) => m[1]).join(',') === 'Manila,Cebu,Phnom Penh');
  check('city pills: real tabs, 48px targets, arrow keys, linked panels', pills.includes('role="tablist"') && pills.includes('role="tab"') && pills.includes('aria-selected={on}') && pills.includes('min-h-[48px]') && pills.includes("'ArrowRight'") && pills.includes('aria-controls={`city-panel-${c.key}`}') && homeCity.includes('id={`city-panel-${c.key}`}'));
  check('city pills: mint highlight slides on the spring, transform only', pills.includes('translateX(') && pills.includes('SPRING_EASE') && hero.includes('stiffness 380, damping 32') && css.includes('.city-pill-highlight { background: #D1FAE5;'));
  check('mint focus rings', css.includes('.city-pill:focus-visible, .ul-tab:focus-visible { outline: 2px solid var(--mint);'));
  check('reduced motion: highlight does not slide', /prefers-reduced-motion: reduce\)[\s\S]*\.city-pill-highlight \{ transition: none !important; \}/.test(css));
  check('hero, then the pills, then the board, one city', /<HomeHero \/>[\s\S]*<HomeCityProvider>[\s\S]*<CityPills \/>[\s\S]*<HomeCityBoard panels=\{panels\} \/>[\s\S]*<\/HomeCityProvider>/.test(home));
  check('board heading follows the city', homeCity.includes('Open meetups in {label}'));
  check('no second city row under the board heading', !homeCity.includes('UnderlineTabs') && homeCity.includes('const { city } = useHomeCity();'));
  check('sliding underline tabs remain for /meetups and city pages', tabs.includes('className="city-bar"') && tabs.includes('min-h-[44px]'));
  const grid = read('lib/board/grid.ts');
  check('one grid helper, gap-6, used on every board', grid.includes("'grid grid-cols-1 gap-6'") && ['app/page.tsx', 'app/meetups/page.tsx', 'app/cities/[slug]/page.tsx'].every((f) => read(f).includes('meetupGridClass(')));
  check('homepage shows a balanced set (no orphan card)', home.includes('balancedCount(') && grid.includes('if (n === 5) return 4;') && grid.includes('if (count === 3) return `${base} lg:grid-cols-3`;'));
  check('one container and band rhythm', home.includes("WRAP = 'mx-auto max-w-[1120px] px-5 sm:px-6 lg:px-8'") && home.includes("BAND = 'py-14 md:py-20'"));
  check('how it works: three soft step cards', home.includes('soft-panel') && home.includes('step-dot') && (home.match(/title: '/g) || []).length === 3);
  const photoOrder = [...home.matchAll(/src="(\/images\/[^"]+)"/g)].map((m) => m[1]);
  check('photo order locked: cafe hero, then Camille alone in the park, then the park duo', /<HomeHero \/>[\s\S]*<HomeCityProvider>/.test(home) && photoOrder.join(',') === '/images/hero/park-solo.webp,/images/hero/park-walk.webp' && photoOrder.every((p) => fs.existsSync(`public${p}`)), photoOrder.join(','));
  const ep = read('components/site/EditorialPhoto.tsx');
  check('one photo frame: 3:4, soft 24px corners, cover anchored to the top', ep.includes('aspect-[3/4]') && ep.includes('rounded-[24px]') && ep.includes('object-cover object-top') && !/rounded-\[(?:[0-8])px\]/.test(ep));
  check('both photo sections share one split, column, size and spacing', (home.match(/className=\{SPLIT\}/g) || []).length === 2 && (home.match(/sizes=\{PHOTO_SIZES\}/g) || []).length === 2 && (home.match(/className=\{SECTION\}/g) || []).length === 3);
  check('hero photo anchored to the top', heroUi.includes('object-cover object-[72%_0%]'));
  check('nothing overlaps the hero photo but the tagline', !/<(?:button|Link|a)\b|seat-status|chip|badge/i.test(heroUi.replace(/\/\*[\s\S]*?\*\//g, '')));
  check('no chips on the homepage', !/\bchip\b/.test(home + pills + homeCity));
  check('Camille is credited in the footer band as editorial host, not a member', read('components/site/SiteFooter.tsx').includes("'Photos: Camille, our editorial host, not a member'"));
  check('preview notice is out of the page flow', read('components/site/SectionHeading.tsx').includes('<details className="fixed bottom-3 left-3 z-50'));
  check('no icons or SVGs on the homepage, cards or empty states', ['app/page.tsx', 'components/board/MeetupCard.tsx', 'components/board/EmptyBoard.tsx', 'components/home/HomeHero.tsx', 'components/home/CityPills.tsx', 'components/home/HomeCity.tsx'].every((f) => !/lucide-react|<svg/.test(read(f))));
  check('page clips sideways overflow', home.includes('<div className="overflow-x-clip">'));
  const sr = read('components/site/ScrollReveal.tsx');
  check('ScrollReveal: IntersectionObserver, 0.15, once', sr.includes('IntersectionObserver') && sr.includes('threshold: 0.15') && sr.includes('io.disconnect()'));
  check('all reveal motion off for reduced motion, visible without JS', /prefers-reduced-motion: reduce\)[\s\S]*\[data-reveal\], \.reveal-line, \.index-row::before, \.index-row:last-child::after \{ opacity: 1 !important; transform: none !important/.test(css) && read('app/layout.tsx').includes('<noscript>'));
  check('motion imports no animation library', ['app/page.tsx', 'components/home/HomeHero.tsx', 'components/home/CityPills.tsx', 'components/site/useSlidingBar.ts', 'components/site/ScrollReveal.tsx'].every((f) => !/from '(framer-motion|gsap|motion|react-spring)/.test(read(f))));
}

// --- Board: people-first soft cards, calm empty state, one footer band ---------------------------------------------------
{
  const card = read('components/board/MeetupCard.tsx');
  check('card: host first, then the plan, the day and time, open spots and one action', /meetup\.host_photo[\s\S]*host_first_name[\s\S]*\{meetup\.title\}[\s\S]*\{fmtDate\(meetup\.event_date\)\} · \{start\}[\s\S]*className="seat-status num"[\s\S]*className="card-action"/.test(card));
  check('card: round portrait, top-anchored, or a soft initial avatar', card.includes('rounded-full object-cover object-top') && card.includes('host-avatar') && card.includes('rounded-full'));
  check('card: one action', (card.match(/card-action/g) || []).length === 1 && card.includes("'Request a seat'"));
  check('card: no tags, perforation, Met IRL or Today dot', !/perforation|host_met_irl|live-dot|tag-accent|CITY_TAG/.test(card));
  check('card: soft 24px corners, p-6', card.includes('card card-lift') && card.includes('p-6') && /\.card \{[^}]*border-radius: var\(--radius-card\)/.test(read('app/globals.css')));
  const empty = read('components/board/EmptyBoard.tsx');
  check('empty state: one soft card, title, line, one CTA', empty.includes('empty-board') && empty.includes('rounded-[28px]') && empty.includes('No meetups posted in ${cityName} yet.') && empty.includes('Grab a coffee, a walk, or a coworking table and open the first seat.') && empty.includes('+ Post the first meetup') && !empty.includes('OpenSlotCard'));
  check('no zero counters on city cards', read('components/board/CityLoungeCard.tsx').includes("counts.tables_open > 0 ?") && !fs.existsSync('components/board/BoardCounts.tsx'));
  const footer = read('components/site/SiteFooter.tsx');
  check('one quiet house-rules band in the footer', footer.includes("['Members 18+', 'Public places only', 'No payments between members', 'Host-moderated', 'Photos: Camille, our editorial host, not a member']") && footer.includes('rounded-[24px]') && footer.includes('text-[13px] text-muted'));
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
  // Soft shapes now: no square 2px to 4px corners left on cards or controls.
  const square = offenders(/(?<![\w-])rounded-(?:sm|\[(?:2|3|4)px\])(?![\w-])/);
  check(`no hard square corners${list(square)}`, square.length === 0);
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
