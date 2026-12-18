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
    '--color-canvas': '#F7F8F7',
    '--color-card': '#FFFFFF',
    '--color-hairline': '#DDE4E4',
    '--color-ink': '#192325',
    '--color-muted': '#566669',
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
  check('no box-shadow other than none and the primary button hover glow', shadows.every((v) => v.startsWith('none') || v.startsWith('0 0 0 4px rgba(50, 98, 115, 0.10)')) && css.includes('.btn-primary:hover { background: var(--accent-strong-hover); border-color: var(--accent-strong-hover); box-shadow: 0 0 0 4px rgba(50, 98, 115, 0.10)'));
  check('primary buttons are Blue Slate', /\.btn-primary \{\s*background: var\(--accent-strong\);/.test(css));
  check('canvas is the body background', read('app/layout.tsx').includes('bg-canvas'));
}

// --- Wordmark and type system ---------------------------------------------------------------------------------------------
{
  const wm = read('components/site/Wordmark.tsx');
  check('wordmark has no M badge', !/>\s*M\s*</.test(wm));
  const markLine = wm.split('\n').find((l) => l.includes('aria-hidden') && l.includes('bg-accent-strong')) || '';
  check('wordmark mark is one tiny flat square in the brand colour', /h-\[10px\] w-\[10px\]/.test(wm) && markLine.includes('${mark}') && !/rounded|border|shadow|gradient/.test(markLine));
  check('wordmark is one colour, title case', !/<span[^>]*text-accent[^-][^>]*>\s*in\s*<\/span>/.test(wm) && wm.includes('Meet in Asia\n'));
  check('wordmark uses the wordmark font', wm.includes('font-wordmark') && wm.includes('text-accent-strong'));
  const layout = read('app/layout.tsx');
  const css = read('app/globals.css');
  const og = read('app/board/[city]/image/route.tsx');
  check('wordmark font is Space Grotesk', layout.includes('Space_Grotesk') && layout.includes('--font-wordmark-face'));
  check('body font is IBM Plex Sans 400/500/600', layout.includes('IBM_Plex_Sans(') && layout.includes("weight: ['400', '500', '600']") && css.includes('--font-sans: var(--font-plex)'));
  check('Newsreader italic is loaded for the accent word only', layout.includes('Newsreader(') && layout.includes("style: ['italic']") && css.includes('--font-accent:'));
  const home = read('app/page.tsx');
  check('Newsreader accent words live in one shared Accent helper', read('components/site/SectionHeading.tsx').includes('export function Accent') && /as="h1"[\s\S]*?<Accent>coffee<\/Accent>/.test(home));
  const headings = [...home.matchAll(/<(h1|h2)\b[\s\S]*?<\/\1>/g)].map((m) => m[0]);
  check('at most one accent word per homepage heading', headings.length >= 3 && headings.every((h) => (h.match(/<Accent\b/g) || []).length <= 1));
  const accentUses = ['app', 'components'].flatMap((d) => fs.readdirSync(d, { recursive: true }).filter((f) => /\.tsx$/.test(f)).map((f) => `${d}/${f}`)).filter((f) => /[\s"'`]font-accent[\s"'`]/.test(read(f)));
  const allowedAccent = ['components/site/SectionHeading.tsx', 'app/join/page.tsx', 'components/board/CityLoungeCard.tsx'];
  check('accent serif only via the Accent helper, the /join overlay and the city placeholder', accentUses.every((f) => allowedAccent.includes(f)), accentUses.join(','));
  check('DM Sans and Plus Jakarta Sans are gone from the live site', !/DM_Sans|Plus_Jakarta/.test(layout) && !/--font-dm-sans|--font-jakarta/.test(css) && !/dm-sans|jakarta/.test(og));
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
  check('meetup card: code in mono', /className="code[^"]*">\{meetup\.code\}/.test(card));
  check('meetup card: date, time and seats are tabular body digits', !/\bmono\b/.test(card) && /className="num[^"]*">\{fmtDate\(meetup\.event_date\)\}/.test(card) && /className=\{`num[^`]*`\}>\{seatsLine\(meetup\)\}/.test(card));
  const boardUi = ['components/board/MeetupCard.tsx', 'components/board/BoardCounts.tsx', 'components/board/CityLoungeCard.tsx', 'app/meetups/page.tsx', 'app/meetups/[id]/page.tsx', 'app/page.tsx', 'app/pass/[id]/PassView.tsx', 'app/me/page.tsx'];
  const stray = boardUi.filter((f) => /className=[^>]*\bmono\b/.test(read(f)));
  check('no .mono class left in the board UI', stray.length === 0, stray.join(','));
}

// --- Homepage: editorial bands, three uncropped photos, no icons, ambient glows only -----------------------------------------------------------
{
  const home = read('app/page.tsx');
  const homeCode = home.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  const css = read('app/globals.css');
  check('hero is a max-w-6xl split, about 52/48', home.includes('max-w-6xl') && home.includes('lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)]'));
  check('hero copy: eyebrow, headline, subcopy', home.includes('Cebu City · Manila · Phnom Penh') && home.includes('Meet new friends over') && home.includes('Boards reset every week.') && home.includes('make new friends in person: coffee, park walks and'));
  check('hero shows one photo, first on phones', (home.match(/src="\/images\/camille\/hero\.webp"/g) || []).length === 1 && home.includes('order-first min-w-0 lg:order-none'));
  const photos = [...home.matchAll(/src="(\/images\/[^"]+)"/g)].map((m) => m[1]);
  check('homepage uses exactly three photos, in order', photos.join(',') === '/images/camille/hero.webp,/images/hero/park-solo.webp,/images/hero/park-walk.webp', photos.join(','));
  check('no group shot on the homepage', !home.includes('cafe-group') && !fs.existsSync('public/images/hero/cafe-group.webp'));
  const photo = read('components/site/EditorialPhoto.tsx');
  check('photos render uncropped at their natural ratio', photo.includes('className="block h-auto w-full"') && !/object-cover|aspect-\[|\bfill\b/.test(photo) && !/aspect-\[|object-cover|\bfill\b/.test(homeCode));
  const join = read('app/join/page.tsx');
  check('/join matcha photo is uncropped with a scrim and overlay type, hidden on phones', join.includes('/images/camille/matcha.webp') && join.includes('h-auto w-full') && !/object-cover|aspect-\[|\bfill\b/.test(join) && join.includes('from-[#172326]/85 via-[#172326]/30 to-transparent') && join.includes('relative hidden min-w-0 lg:block') && join.includes('Coffee, matcha, and small-group plans in public places.'));
  const city = read('components/board/CityLoungeCard.tsx');
  check('city cards: natural-ratio photo or a neutral placeholder, no illustration', city.includes('h-auto w-full') && city.includes('data-city-placeholder') && !/object-cover|\bfill\b/.test(city) && !fs.existsSync('public/images/cities'));
  check('photo files exist', photos.every((p) => fs.existsSync(`public${p}`)));
  check('no repeated selfie of the same person', !fs.existsSync('public/images/hero/park-selfie.webp'));
  check('bands: sand, canvas, white, one night band', home.includes('band-sand') && home.includes('band-white') && (home.match(/band-night/g) || []).length === 1 && css.includes('--color-sand: #F1ECE3') && css.includes('--color-night: #172326'));
  check('muted city accents defined', ['--color-terracotta: #C46D52', '--color-sage: #3F6A58', '--color-amber: #C98A3A'].every((t) => css.includes(t)));
  check('01 / 02 / 03 hairline index rows, no icon cards', home.includes("String(i + 1).padStart(2, '0')") && css.includes('.index-row::before { top: 0; }') && css.includes("transform-origin: left center; transform: scaleX(0)") && css.includes(".index-row[data-revealed='true']::before"));
  check('no decorative icons on the homepage, meetup cards or empty states', ['app/page.tsx', 'components/board/MeetupCard.tsx', 'components/board/EmptyBoard.tsx', 'components/home/PlanTicker.tsx'].every((f) => !/lucide-react|<svg/.test(read(f))));
  check('ticker label is tracked brand text, height locked', read('components/home/PlanTicker.tsx').includes('min-h-[56px]') && !read('components/home/PlanTicker.tsx').includes('live-dot'));
  check('no shadow or tilt on the homepage; glows only behind the hero and in the night band', !/rotate-|shadow/.test(homeCode) && (homeCode.match(/ambient-glow /g) || []).length === 2 && homeCode.includes('ambient-glow ambient-glow-hero') && homeCode.includes('ambient-glow ambient-glow-night'));
  check('caption keeps Camille as editorial host, not a member', home.includes('Camille, our editorial host, not a member.'));
  check('one solid primary button, a quiet secondary', (home.match(/btn-primary/g) || []).length === 1 && home.includes('className="link text-sm font-semibold">+ Post a meetup') && !home.includes('primary: true'));
  check('page clips sideways overflow', home.includes('<div className="overflow-x-clip">'));
  const sr = read('components/site/ScrollReveal.tsx');
  check('ScrollReveal: IntersectionObserver, 0.15, once', sr.includes('IntersectionObserver') && sr.includes('threshold: 0.15') && sr.includes('io.disconnect()'));
  check('reveal: 650ms ease-out-expo, 24px up, 28px sides, masked lines', css.includes('opacity 650ms cubic-bezier(0.22, 1, 0.36, 1)') && css.includes("[data-reveal='up'] { opacity: 0; transform: translateY(24px); }") && css.includes('translateX(-28px)') && css.includes('translateX(28px)') && css.includes('.reveal-line { display: block; transform: translateY(105%)'));
  check('cards stagger by 70ms', home.includes('delay={i * 70}'));
  check('photos zoom 1.03x over 600ms on hover', css.includes('.photo-zoom img { transition: transform 600ms') && css.includes('scale(1.03)'));
  check('all reveal motion off for reduced motion, visible without JS', /prefers-reduced-motion: reduce\)[\s\S]*\[data-reveal\], \.reveal-line, \.index-row::before, \.index-row:last-child::after \{ opacity: 1 !important; transform: none !important/.test(css) && read('app/layout.tsx').includes('<noscript>'));
  check('motion imports no animation library', ['app/page.tsx', 'components/home/PlanTicker.tsx', 'components/site/ScrollReveal.tsx'].every((f) => !/from '(framer-motion|gsap|motion|react-spring)/.test(read(f))));
}

// --- Hero plan preview ------------------------------------------------------------------------------------------------------
{
  const t = read('components/home/PlanTicker.tsx');
  for (const [city, plan] of [['Cebu City', 'Evening walk around IT Park'], ['Manila', 'Coffee in Ayala Triangle'], ['Phnom Penh', 'Sunset walk in BKK1'], ['Cebu City', 'Catching a Friday movie']]) {
    check(`plan preview lists ${city}: ${plan}`, t.includes(`{ city: '${city}', plan: '${plan}' }`));
  }
  check('plan preview ticks every 2.8 s', t.includes('PLAN_TICK_MS = 2800'));
  check('plan preview pauses on hover and focus', t.includes('onMouseEnter={() => setPaused(true)}') && t.includes('onFocus={() => setPaused(true)}'));
  check('plan preview respects reduced motion', t.includes("'(prefers-reduced-motion: reduce)'") && t.includes('if (paused || reduced) return;'));
  check('plan preview is flat (hairline, 8px, white, no shadow)', t.includes('rounded-[8px] border border-hairline bg-white') && !/shadow|gradient/.test(t.replace(/\/\*[\s\S]*?\*\//g, '')));
  check('plan rows wrap instead of truncating', !t.includes('truncate') && t.includes('data-plan-text') && t.includes('Math.max(0, ...heights)'));
  check('plan preview reads once for screen readers', t.includes('className="sr-only"') && t.includes('aria-hidden>'));
  check('plan preview copy has no dashes or arrows', !/[\u2013\u2014\u2190-\u21ff]/.test(t));
  check('homepage shows the plan preview above the primary button', /<PlanTicker \/>[\s\S]*btn-primary/.test(read('app/page.tsx')));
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
  check('header CTA is outlined (one solid primary per view)', header.includes('className="btn-secondary">') && !header.includes('className="btn-primary"'));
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
  check("homepage board heading reads This week's board", home.includes(`eyebrow="This week's board"`));
  check('safety copy names public places, not the Spot Map', !/Spot Map|300 m/.test(read('app/safety/page.tsx')) && read('app/safety/page.tsx').includes('hotel rooms are never allowed'));
  check('privacy copy has no map tiles or location check', !/OpenFreeMap|300 m/.test(read('app/privacy/page.tsx')));
  check('geolocation is switched off', cfg.includes('geolocation=()'));
  const form = read('app/meetups/new/PostMeetupForm.tsx');
  check('post form has the public place input and checkbox', form.includes('Public place or neighborhood') && form.includes('type="checkbox"') && form.includes('PLACE_PLACEHOLDER'));
}

for (const f of failures) console.log(`  FAIL ${f}`);
console.log(`brand: ${passed} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
