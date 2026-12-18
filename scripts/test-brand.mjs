// Brand and design guardrails: tea-green and mint palette, type system, no shadows / glows / pills / cropping, UI copy rules,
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
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name).replace(/\\/g, '/')]))
    : [];
// Everything the live site renders (legacy/ is archived and not built).
const LIVE = ['app', 'components/site', 'components/board', 'components/safety', 'components/billing', 'components/admin', 'components/map', 'components/forms']
  .flatMap(walk)
  .filter((f) => /\.(tsx|ts)$/.test(f));

// --- Palette tokens --------------------------------------------------------------------------------------------------------
{
  const css = read('app/globals.css');
  const tokens = {
    '--color-canvas': '#F8FAF8',
    '--color-card': '#FFFFFF',
    '--color-hairline': '#C3DBC5',
    '--color-ink': '#0D1B1E',
    '--color-accent-strong': '#355E54',
    '--color-tea': '#C3DBC5',
    '--color-wash': '#E8DCB9',
    '--color-steel': '#7798AB',
    '--color-night': '#0D1B1E',
    '--color-danger': '#B9382C',
  };
  for (const [k, v] of Object.entries(tokens)) check(`token ${k} is ${v}`, css.includes(`${k}: ${v};`));
  check('light mode only (color-scheme: light)', css.includes('color-scheme: light;'));
  check('no dark mode media query', !/prefers-color-scheme:\s*dark/.test(css));
  check('no gradients in globals.css', !/(linear|radial|conic)-gradient\(/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')));
  check('no glow blobs left', !/ambient-glow/.test(css));
  const shadows = [...css.matchAll(/box-shadow:\s*([^;]+);/g)].map((m) => m[1].trim());
  check('no box-shadow other than none', shadows.every((v) => v.startsWith('none')), shadows.join(' | '));
  check('primary buttons are flat mint-slate', /\.btn-primary \{\s*background: var\(--accent-strong\);/.test(css) && css.includes('--accent-strong: #355E54;'));
  check('wash band is #E8DCB9 at about 18% over white', css.includes('.band-wash { background: color-mix(in srgb, var(--wash) 18%, #FFFFFF); }'));
  check('ink closing band with #F8FAF8 text', css.includes('.band-ink { background: var(--ink); color: #F8FAF8; }'));
  check('canvas is the body background', read('app/layout.tsx').includes('bg-canvas'));
  check('corners: 6px controls, 8px frames, no pill radius', css.includes('--radius-control: 6px') && css.includes('--radius-card: 8px') && !/--radius-pill|9999px/.test(css) && /\.btn-primary,\s*\.btn-secondary,\s*\.btn-quiet \{[^}]*border-radius: var\(--radius-control\)/.test(css));
  check('focus-visible outline in mint-slate', css.includes(':focus-visible { outline: 2px solid var(--accent-strong); outline-offset: 2px; }'));
  check('links underline at 4px and darken on hover', /a\.link \{[^}]*text-underline-offset: 4px;/.test(css) && css.includes('a.link:hover { color: var(--ink); }'));
  check('headings balance, body copy pretty', /h1, h2, h3, h4 \{[^}]*letter-spacing: -0\.03em;[^}]*text-wrap: balance;/.test(css) && /p, li, dd, figcaption \{ text-wrap: pretty; \}/.test(css));
  check('tags are plain tracked text, no border or fill', /\.tag \{[^}]*letter-spacing: 0\.12em;[^}]*\}/.test(css) && !/\.tag \{[^}]*(border|background)/.test(css));
  check('reduced motion turns transitions and animations off', /prefers-reduced-motion: reduce\)[\s\S]*animation-duration: 0\.01ms !important;/.test(css));
  const all = ['app', 'components'].flatMap((d) => fs.readdirSync(d, { recursive: true }).filter((f) => /\.(tsx|ts|css)$/.test(f)).map((f) => `${d}/${f}`.replace(/\\/g, '/')));
  const banned = all.filter((f) => /#172326|#F2CEE6/i.test(read(f)));
  check(`no #172326 or #F2CEE6 anywhere${banned.length ? `: ${banned.join(', ')}` : ''}`, banned.length === 0);
}

// --- Wordmark and type system ---------------------------------------------------------------------------------------------
{
  const wm = read('components/site/Wordmark.tsx');
  check('wordmark has no M badge', !/>\s*M\s*</.test(wm));
  check('wordmark mark is one small square #355E54, no dot or pill', wm.includes('className="h-[9px] w-[9px] flex-none bg-[#355E54]"') && !/rounded-full|bg-mint/.test(wm));
  check('wordmark is Hanken Grotesk Bold, 19px / 20px, -0.02em, leading-none, #0D1B1E', wm.includes('font-wordmark') && wm.includes('font-bold') && wm.includes("'text-[19px] sm:text-[20px]'") && wm.includes('tracking-[-0.02em]') && wm.includes('leading-none') && wm.includes('text-[#0D1B1E]') && wm.includes('Meet in Asia\n'));
  const layout = read('app/layout.tsx');
  const css = read('app/globals.css');
  const og = read('app/board/[city]/image/route.tsx');
  check('wordmark font is Hanken Grotesk, on the wordmark only', /const wordmark = Hanken_Grotesk\(/.test(layout) && layout.includes("variable: '--font-hanken-grotesk'") && css.includes('--font-wordmark: var(--font-hanken-grotesk)') && !layout.includes('Plus_Jakarta_Sans'));
  check('body font is IBM Plex Sans', /const sans = IBM_Plex_Sans\(/.test(layout) && css.includes('--font-sans: var(--font-sans-face)'));
  check('Newsreader italic is loaded for the accent word only', /const accent = Newsreader\(/.test(layout) && layout.includes("style: ['italic']") && !/Fraunces|Space_Grotesk/.test(layout) && css.includes('--font-accent:'));
  const home = read('app/page.tsx');
  const heroUi = read('components/home/HomeHero.tsx');
  check('accent words live in one shared Accent helper', read('components/site/SectionHeading.tsx').includes('export function Accent'));
  const headings = [...(home + heroUi).matchAll(/<(h1|h2)\b[\s\S]*?<\/\1>/g)].map((m) => m[0]);
  check('at most one accent word per homepage heading', headings.length >= 4 && headings.every((h) => (h.match(/<Accent\b/g) || []).length <= 1));
  const accentUses = ['app', 'components'].flatMap((d) => fs.readdirSync(d, { recursive: true }).filter((f) => /\.tsx$/.test(f)).map((f) => `${d}/${f}`.replace(/\\/g, '/'))).filter((f) => /[\s"'`]font-accent[\s"'`]/.test(read(f)));
  const allowedAccent = ['components/site/SectionHeading.tsx', 'app/join/page.tsx', 'components/board/CityLoungeCard.tsx'];
  check('accent serif only via the Accent helper, the /join overlay and the city placeholder', accentUses.every((f) => allowedAccent.includes(f)), accentUses.join(','));
  check('DM Sans is gone from the live site', !/DM_Sans/.test(layout) && !/--font-dm-sans/.test(css) && !/dm-sans/.test(og));
  check('share image uses IBM Plex Sans', og.includes("font('ibm-plex-sans-latin-400-normal.woff')") && fs.existsSync('assets/fonts/ibm-plex-sans-latin-600-normal.woff') && fs.existsSync('assets/fonts/IBMPlexSans-LICENSE.txt'));
  check('share image keeps mono for the meetup code only', (og.match(/fontFamily: 'Mono'/g) || []).length === 1 && /fontFamily: 'Mono'[^>]*>\{t\.code\}/.test(og));
  check('not the NoRoosters pairing (no Bricolage Grotesque)', !layout.includes('Bricolage'));
  check('share image wordmark has no M badge', !/>\s*M\s*<\/div>/.test(og) && og.includes("fontFamily: 'Wordmark'"));
  check('share image wordmark is Hanken Grotesk Bold, Space Grotesk is gone', og.includes("font('hanken-grotesk-latin-700-normal.woff')") && fs.existsSync('assets/fonts/hanken-grotesk-latin-700-normal.woff') && fs.existsSync('assets/fonts/HankenGrotesk-LICENSE.txt') && !/space-grotesk/i.test(og) && !fs.existsSync('assets/fonts/space-grotesk-latin-700-normal.woff'));
  check('no 700 weight left in board headings', !/font-bold/.test(home + read('app/meetups/page.tsx') + read('app/meetups/[id]/page.tsx') + read('app/safety/page.tsx')));
}

// --- Monospace only for short codes ----------------------------------------------------------------------------------------
{
  const css = read('app/globals.css');
  check('.code is the monospace class', /\.code \{ font-family: var\(--font-mono\)/.test(css));
  check('.num is tabular body digits', /\.num \{ font-variant-numeric: tabular-nums; \}/.test(css));
  const card = read('components/board/MeetupCard.tsx');
  check('meetup card: no code on the card (it lives on the meetup page)', !card.includes('meetup.code'));
  check('meetup row: meta line and seats are tabular body digits', !/\bmono\b/.test(card) && card.includes('className="meta num text-ink-soft"'));
  const boardUi = ['components/board/MeetupCard.tsx', 'components/board/CityLoungeCard.tsx', 'app/meetups/page.tsx', 'app/meetups/[id]/page.tsx', 'app/page.tsx', 'app/pass/[id]/PassView.tsx', 'app/me/page.tsx'];
  const stray = boardUi.filter((f) => /className=[^>]*\bmono\b/.test(read(f)));
  check('no .mono class left in the board UI', stray.length === 0, stray.join(','));
}

// --- Homepage: uncropped hero, open sections, four real photos ------------------------------------------------------------
{
  const home = read('app/page.tsx');
  const css = read('app/globals.css');
  const hero = read('lib/cityHero.ts');
  const heroUi = read('components/home/HomeHero.tsx');
  const pills = read('components/home/CityPills.tsx');
  const tabs = read('components/site/UnderlineTabs.tsx');
  const homeCity = read('components/home/HomeCity.tsx');
  const strip = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  check('old city stage and editorial frame are gone', !fs.existsSync('components/home/CityHeroStage.tsx') && !fs.existsSync('components/home/CitySwitcher.tsx') && !fs.existsSync('components/site/EditorialPhoto.tsx'));
  check('hero: the denim-jacket cafe photo, uncropped with explicit size, in max-w-7xl', heroUi.includes('src="/images/camille/hero.webp"') && heroUi.includes('width={2000}') && heroUi.includes('height={1125}') && heroUi.includes('h-auto w-full rounded-[8px]') && heroUi.includes('max-w-7xl') && !/\bfill\b|object-cover/.test(strip(heroUi)) && fs.existsSync('public/images/camille/hero.webp'));
  check('hero: one bottom-left ink scrim', (heroUi.match(/bg-gradient-to-/g) || []).length === 1 && heroUi.includes('from-[#0D1B1E]/80 via-[#0D1B1E]/30 to-transparent'));
  check('hero: eyebrow, headline and one tea-green accent word', heroUi.includes('Cebu City · Manila · Phnom Penh') && heroUi.includes('Meet new friends over <Accent onDark>coffee</Accent>.') && heroUi.includes('Boards reset every week.') && css.includes('.hero-accent { color: var(--tea); }'));
  check('hero: locked-height THIS WEEK ticker, no dot', heroUi.includes('min-h-[56px]') && heroUi.includes('This week') && !/live-dot|rounded-full/.test(heroUi));
  check('hero: ticker and CTAs over the photo on lg, below it on phones', /className="hidden lg:block">\s*<HeroTicker[\s\S]*?<HeroActions onDark \/>/.test(heroUi) && /className="[^"]*lg:hidden">\s*<HeroTicker[\s\S]*?<HeroActions \/>/.test(heroUi));
  check("hero CTAs: solid board button and an underlined post link", heroUi.includes(`className="btn-primary">See this week&apos;s board</Link>`) && heroUi.includes('+ Post a meetup') && heroUi.includes('underline-offset-4'));
  check('homepage opens on Manila', hero.includes("DEFAULT_HERO_CITY: HeroCityKey = 'manila'") && homeCity.includes('useState<HeroCityKey>(DEFAULT_HERO_CITY)'));
  check('three cities in order: Manila, Cebu, Phnom Penh', [...hero.matchAll(/label: '([^']+)'/g)].map((m) => m[1]).join(',') === 'Manila,Cebu,Phnom Penh');
  check('city tabs: real tabs, 48px targets, arrow keys, linked panels', pills.includes('role="tablist"') && pills.includes('role="tab"') && pills.includes('aria-selected={on}') && pills.includes('min-h-[48px]') && pills.includes("'ArrowRight'") && pills.includes('aria-controls={`city-panel-${c.key}`}') && homeCity.includes('id={`city-panel-${c.key}`}'));
  check('city tabs: bare text with a 1px mint-slate underline, no pill track', pills.includes('useSlidingBar') && pills.includes('className="city-bar"') && !/rounded-full/.test(pills) && /\.city-bar \{[^}]*height: 1px; background: var\(--accent-strong\);/.test(css));
  check('sliding underline does not overshoot', !read('components/site/useSlidingBar.ts').includes('SPRING_EASE') && read('components/site/useSlidingBar.ts').includes("'transform 200ms cubic-bezier(0.2, 0, 0, 1)'"));
  check('board heading follows the city', homeCity.includes('Open meetups in {label}'));
  check('sliding underline tabs remain for /meetups and city pages', tabs.includes('className="city-bar"') && tabs.includes('min-h-[44px]'));
  check('one ledger list class used on every board', ['app/page.tsx', 'app/meetups/page.tsx', 'app/cities/[slug]/page.tsx'].every((f) => read(f).includes('className={MEETUP_LIST}')));
  const order = ['<HomeHero ', 'band-wash', '<CityPills />', 'src="/images/camille/matcha.webp"', 'src="/images/hero/park-walk.webp"', '<CityLoungeCard', 'band-ink'].map((t) => home.indexOf(t));
  check('section order: hero, How it works, board, matcha and park, cities, closing band', order.every((i, n) => i > -1 && (n === 0 || i > order[n - 1])), order.join(','));
  check('How it works: park photo beside three open 01 / 02 / 03 rows', home.includes('src="/images/hero/park-solo.webp"') && home.includes("String(i + 1).padStart(2, '0')") && home.includes('ledger-row grid') && (home.match(/title: '/g) || []).length === 3);
  const photos = [...home.matchAll(/src="(\/images\/[^"]+)"/g)].map((m) => m[1]);
  check('homepage photos: park, matcha, park walk; all real files', photos.join(',') === '/images/hero/park-solo.webp,/images/camille/matcha.webp,/images/hero/park-walk.webp' && photos.every((p) => fs.existsSync(`public${p}`)), photos.join(','));
  check('every homepage photo is uncropped: explicit size, w-full h-auto, 8px frame', (home.match(/<Image\b/g) || []).length === 3 && (home.match(/className="block h-auto w-full max-w-md rounded-\[8px\]/g) || []).length === 3 && (home.match(/width=\{\d+\}/g) || []).length === 3);
  check('closing band: ink, one light-outlined button to the board', home.includes('band-ink') && home.includes(`className="btn-on-ink">Browse this week&apos;s board</Link>`) && /\.btn-on-ink \{[^}]*border-radius: var\(--radius-control\)/.test(css));
  check('nothing interactive on the photo below lg but the headline', !/<(?:button|Link|a)\b/.test(strip(heroUi).split('<div className="hidden lg:block">')[0]));
  check('no chips on the homepage', !/\bchip\b/.test(home + pills + homeCity));
  check('preview notice is out of the page flow', read('components/site/SectionHeading.tsx').includes('<details className="fixed bottom-3 left-3 z-50'));
  check('no icons or SVGs on the homepage, rows or empty states', ['app/page.tsx', 'components/board/MeetupCard.tsx', 'components/board/EmptyBoard.tsx', 'components/board/CityLoungeCard.tsx', 'components/home/HomeHero.tsx', 'components/home/CityPills.tsx', 'components/home/HomeCity.tsx'].every((f) => !/lucide-react|<svg/.test(read(f))));
  check('page clips sideways overflow', home.includes('<div className="overflow-x-clip">'));
  check('no scroll reveal animations', !fs.existsSync('components/site/ScrollReveal.tsx') && !/data-reveal|motion-stagger/.test(css + home) && !read('app/layout.tsx').includes('<noscript>'));
  check('motion imports no animation library', ['app/page.tsx', 'components/home/HomeHero.tsx', 'components/home/CityPills.tsx', 'components/site/useSlidingBar.ts'].every((f) => !/from '(framer-motion|gsap|motion|react-spring)/.test(read(f))));
}

// --- Board: open ledger rows, plain metadata, the one footer disclaimer ----------------------------------------------------
{
  const card = read('components/board/MeetupCard.tsx');
  check('row: metadata, then the plan, the host and place, open spots and one action', /meta\.join\(' · '\)[\s\S]*\{meetup\.title\}[\s\S]*host_first_name[\s\S]*meetup\.place[\s\S]*'spots'\} open[\s\S]*'Request a seat'/.test(card));
  check('row: an <li> with one bottom hairline, no card box', card.includes('<li className="ledger-row">') && !/\bcard\b|card-lift|border-\[|rounded-full|object-cover/.test(card.replace(/\/\*[\s\S]*?\*\//g, '')) && read('app/globals.css').includes('.ledger-row { border-bottom: 1px solid color-mix(in srgb, var(--tea) 80%, transparent); }'));
  check('row: tracked uppercase metadata with tabular figures', card.includes('className="meta block') && /\.meta \{ font-size: 11px;[^}]*letter-spacing: 0\.12em; font-variant-numeric: tabular-nums; \}/.test(read('app/globals.css')));
  check('row: no tags, perforation, Met IRL, Today dot or code', !/perforation|host_met_irl|live-dot|tag-accent|CITY_TAG|meetup\.code|\bmono\b/.test(card));
  const empty = read('components/board/EmptyBoard.tsx');
  check('empty state: open, title, line, one CTA', empty.includes('ledger-row') && !/rounded-\[|empty-board/.test(empty) && empty.includes('No meetups posted in ${cityName} yet.') && empty.includes('Grab a coffee, a walk, or a coworking table and open the first seat.') && empty.includes('+ Post the first meetup'));
  const city = read('components/board/CityLoungeCard.tsx');
  check('city cards: uncropped photo, matte grade, plain type, no box', city.includes('width={market.imageSize[0]}') && city.includes('photo-matte block h-auto w-full rounded-[8px]') && !/\bcard\b|card-lift|photo-zoom|object-cover/.test(city.replace(/\/\*[\s\S]*?\*\//g, '')) && read('app/globals.css').includes('.photo-matte { filter: saturate(0.86) contrast(0.94); }'));
  check('no zero counters on city cards', city.includes('counts.tables_open > 0 ?') && !fs.existsSync('components/board/BoardCounts.tsx'));
  const footer = read('components/site/SiteFooter.tsx');
  const note = 'Camille is our editorial host, not a member. Everyone you meet here posted their own Intro Card and agreed to meet at public places.';
  check('the editorial disclaimer is in the footer', footer.includes(note) && footer.includes('{EDITORIAL_NOTE}'));
  const repeats = LIVE.filter((f) => f !== 'components/site/SiteFooter.tsx' && /not a member\.|posted their own Intro Card/.test(read(f)));
  check(`the disclaimer is nowhere else${repeats.length ? `: ${repeats.join(', ')}` : ''}`, repeats.length === 0);
  check('footer house rules are plain tracked text, no box', footer.includes("['Members 18+', 'Public places only', 'No payments between members', 'Host-moderated']") && !/rounded-\[24px\]|bg-white/.test(footer));
  check('/meetups filters: city tabs and one plan select, no chips', read('app/meetups/page.tsx').includes('<UnderlineTabs') && read('app/meetups/page.tsx').includes('<PlanSelect') && !read('app/meetups/page.tsx').includes('className="chip"'));
  check('/join: matcha photo uncropped under an ink scrim, desktop only, form first', /<figure className="relative hidden min-w-0 lg:block">/.test(read('app/join/page.tsx')) && read('app/join/page.tsx').includes('className="block h-auto w-full rounded-[8px]"') && read('app/join/page.tsx').includes('from-[#0D1B1E]/80'));
  check('/safety: open rule rows, bare jump links', /ledger-row grid/.test(read('app/safety/page.tsx')) && !/className="(card|chip)\b/.test(read('app/safety/page.tsx')));
}

// --- Public pages: no pills, cropping, hover lifts or decorative icons ---------------------------------------------------
{
  const PUBLIC = ['app/page.tsx', 'app/cities/page.tsx', 'app/cities/[slug]/page.tsx', 'app/meetups/page.tsx', 'app/safety/page.tsx', 'app/join/page.tsx', 'app/join/JoinForm.tsx', ...walk('components/site'), ...walk('components/home'), ...walk('components/board')].filter((f) => /\.tsx?$/.test(f));
  const bad = (re) => PUBLIC.filter((f) => re.test(read(f).replace(/\/\*[\s\S]*?\*\//g, '')));
  const list = (a) => (a.length ? `: ${a.join(', ')}` : '');
  const pills = bad(/rounded-full|rounded-\[(?:1[0-9]|[2-9][0-9])px\]|rounded-(?:lg|xl|2xl|3xl)\b/);
  check(`no pills or soft radii on public pages${list(pills)}`, pills.length === 0);
  const crop = bad(/object-cover|object-\[|aspect-\[(?!4\/3\] w-full items-end)/);
  check(`no cropped photos on public pages${list(crop)}`, crop.length === 0);
  const lift = bad(/hover:-?translate-y-|hover:scale|card-lift/);
  check(`no hover lifts on public pages${list(lift)}`, lift.length === 0);
  const icons = bad(/lucide-react/).filter((f) => !['components/site/SiteHeader.tsx', 'components/site/SearchBox.tsx'].includes(f));
  check(`icons only for search and the menu${list(icons)}`, icons.length === 0);
  check('no SCROLL indicators', !PUBLIC.some((f) => /SCROLL/.test(read(f))));
}

// --- Live UI: no shadows, gradients, dark variants, round pills; copy rules ----------------------------------------------
{
  const offenders = (re) => LIVE.filter((f) => re.test(read(f)));
  const list = (a) => (a.length ? `: ${a.join(', ')}` : '');
  const shadow = offenders(/(?<![\w-])shadow-(?:2xs|xs|sm|md|lg|xl|2xl|inner|\[)/);
  check(`no shadow utilities${list(shadow)}`, shadow.length === 0);
  // The only gradients in markup: the ink photo scrims on the homepage hero and the /join photo.
  const grad = offenders(/bg-gradient-|(?:linear|radial|conic)-gradient\(/).filter((f) => f !== 'app/join/page.tsx');
  check(`no gradients outside the photo scrims${list(grad)}`, grad.length === 0 && (read('app/join/page.tsx').match(/bg-gradient-/g) || []).length === 1 && (read('components/home/HomeHero.tsx').match(/bg-gradient-/g) || []).length === 1);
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
