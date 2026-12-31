// Brand and design guardrails: warm paper and soft mint palette, type system, no shadows / glows / pills / cropping, UI copy rules,
// and the 6-digit email code helpers. Run: npm run brand:test
import fs from 'node:fs';
import path from 'node:path';
import { loadLib } from './lib/load-ts.mjs';
import { readSource } from './lib/read-source.mjs';

const authCode = await loadLib('authCode');
const markets = await loadLib('markets');

let passed = 0;
const failures = [];
const check = (name, ok) => (ok ? passed++ : failures.push(name));

const read = readSource;
const walk = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name).replace(/\\/g, '/')]))
    : [];
// Everything the live site renders (legacy/ is archived and not built).
const STEP_TITLES = (src) => [...src.matchAll(/\{ title: '([^']+)'/g)].map((m) => m[1]).join(',');
const LIVE = ['app', 'components/site', 'components/board', 'components/safety', 'components/billing', 'components/admin', 'components/map', 'components/forms', 'components/feedback']
  .flatMap(walk)
  .filter((f) => /\.(tsx|ts)$/.test(f));

// --- Palette tokens --------------------------------------------------------------------------------------------------------
{
  const css = read('app/globals.css');
  const tokens = {
    '--color-canvas': '#F7F4EA',
    '--color-card': '#FFFFFF',
    '--color-band': '#EAEFE7',
    '--color-ink': '#383D3B',
    '--color-muted': '#5D645F',
    '--color-button-mint': '#D0E4D2',
    '--color-accent': '#446B50',
    '--color-sage-line': '#A7BEA9',
    '--color-control': '#788D78',
    '--color-danger': '#B9382C',
  };
  for (const [k, v] of Object.entries(tokens)) check(`token ${k} is ${v}`, css.includes(`${k}: ${v};`));
  const palette = read('lib/palette.ts');
  const mirror = { canvas: 'canvas', card: 'card', band: 'band', ink: 'ink', muted: 'muted', mint: 'button-mint', accent: 'accent', line: 'sage-line', control: 'control' };
  check('lib/palette.ts matches the @theme tokens', Object.entries(mirror).every(([k, t]) => palette.includes(`${k}: '${css.match(new RegExp(`--color-${t}: (#[0-9A-F]{6});`))?.[1]}'`)));
  // WCAG AA for the text pairs the site uses. Change a token above and this says whether it still reads.
  const hex = (t) => css.match(new RegExp(`--color-${t}: (#[0-9A-F]{6});`))?.[1] ?? '#000000';
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((t, c, i) => t + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => { const [hi, lo] = [lum(hex(a)), lum(hex(b))].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  for (const [fg, bg] of [...['canvas', 'card', 'band'].flatMap((b) => [['ink', b], ['muted', b], ['accent', b]]), ['ink', 'button-mint'], ['danger', 'card'], ['danger', 'canvas']]) {
    check(`AA contrast: ${fg} on ${bg} (${contrast(fg, bg).toFixed(2)})`, contrast(fg, bg) >= 4.5);
  }
  check(`AA contrast: canvas text on the ink emergency buttons (${contrast('canvas', 'ink').toFixed(2)})`, contrast('canvas', 'ink') >= 4.5 && /\.btn-urgent \{[^}]*bg-ink[^}]*text-canvas/.test(css) && read('components/safety/EmergencyHelp.tsx').includes("'btn-urgent num'"));
  for (const bg of ['card', 'canvas', 'band']) check(`3:1 control edge on ${bg} (${contrast('control', bg).toFixed(2)})`, contrast('control', bg) >= 3);
  const actions = read('app/me/MeActions.tsx');
  check('My board: Approve and Accept are mint, Decline is outlined', (actions.match(/btn-primary/g) || []).length === 2 && (actions.match(/className="btn-secondary"[^\n]*>Decline</g) || []).length === 2);
  // The old blue-green palette and Tailwind's cool hues. Archived, unrouted components are not scanned.
  const COOL = /#(?:A6D8D4|0D1B1E|F8FAF8|F7F8F7|C7E4DA|3E7166|D5E8E0|C1E3D8|355E54|7798AB)\b|\b(?:blue|teal|cyan|sky|indigo)-\d{2,3}\b/i;
  const cool = [...LIVE.filter((f) => !/^app\/(?:\(marketing\)|\[locale\]|meet)\/|^app\/opengraph-image|ReportedMoments/.test(f)), ...walk('components/home'), 'app/globals.css', 'app/icon.svg', 'public/offline.html'].filter((f) => COOL.test(read(f)));
  check(`no leftover cool colours${cool.length ? `: ${cool.join(', ')}` : ''}`, cool.length === 0);
  check('light mode only (color-scheme: light)', css.includes('color-scheme: light;'));
  check('no dark mode media query', !/prefers-color-scheme:\s*dark/.test(css));
  check('no gradients in globals.css', !/(linear|radial|conic)-gradient\(/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')));
  check('no glow blobs left', !/ambient-glow/.test(css));
  const shadows = [...css.matchAll(/box-shadow:\s*([^;]+);/g)].map((m) => m[1].trim());
  check('no box-shadow other than none', shadows.every((v) => v.startsWith('none')), shadows.join(' | '));
  check('buttons: solid mint primary with ink text; header, secondary and tint are white capsules with a sage line', /\.btn-primary \{[^}]*h-10[^}]*rounded-full bg-button-mint[^}]*text-ink[^}]*hover:bg-button-mint-hover/.test(css) && /\.btn-header \{[^}]*h-9[^}]*rounded-full border border-sage-line bg-card[^}]*text-ink/.test(css) && /\.btn-secondary,\s*\.btn-tint \{[^}]*h-10[^}]*rounded-full border border-sage-line bg-card/.test(css) && !css.includes('btn-on-ink') && css.includes('active:scale-[0.98]') && !css.includes('active:scale-[0.97]'));
  check('one soft band token for alternating sections, the closing section and the footer', css.includes('.band-soft { background: var(--color-band); }') && !/band-(?:wash|ink)/.test(css) && read('components/site/SiteFooter.tsx').includes('<footer className="band-soft">'));
  check('canvas is the body background', read('app/layout.tsx').includes('bg-canvas'));
  check('corners: 8px inputs/textareas/frames, circles for people, rounded-full otherwise only on action buttons and search bar', css.includes('--radius-control: 8px') && css.includes('--radius-card: 8px') && /textarea\.field \{[^}]*border-radius: var\(--radius-control\);/.test(css) && /\.host-avatar \{[^}]*border-radius: 9999px;/.test(css) && /\.host-avatar-fallback \{[^}]*border-radius: 9999px;/.test(css) && !/\.chip \{[^}]*rounded-full|\.tag \{[^}]*rounded-full|\.field \{[^}]*rounded-full/.test(css));
  check('fields and search: white with a 3:1 control edge and an accent focus ring; SearchBox is h-9 rounded-full with iOS-safe font size', /\.field \{[^}]*border: 1px solid var\(--color-control\);[^}]*background: var\(--card\);/.test(css) && css.includes('outline: 2px solid var(--ring)') && read('components/site/SearchBox.tsx').includes('rounded-full border border-control bg-card') && read('components/site/SearchBox.tsx').includes('focus-within:ring-2 focus-within:ring-accent') && /className="flex h-9 [^"]*rounded-full/.test(read('components/site/SearchBox.tsx')) && /text-\[16px\][^"]*sm:text-\[14px\]/.test(read('components/site/SearchBox.tsx')));
  check('focus-visible outline in the accent', css.includes(':focus-visible { outline: 2px solid var(--accent-strong); outline-offset: 2px; }'));
  check('links: no resting underline, underlined on hover and keyboard focus', /a\.link \{[^}]*text-underline-offset: 4px;/.test(css) && !/a\.link \{[^}]*text-decoration(?:-line)?: underline/.test(css) && /a\.link:hover,\s*a\.link:focus-visible \{ text-decoration: underline; \}/.test(css) && css.includes('a.link:hover { color: var(--ink); }'));
  check('headings balance, body copy pretty', /h1, h2, h3, h4 \{[^}]*text-wrap: balance;/.test(css) && /p, li, dd, figcaption \{ text-wrap: pretty; \}/.test(css));
  check('tags are plain sentence-case text, no border, fill, tracking or uppercase', /\.tag \{[^}]*font-size: 13px;/.test(css) && !/\.tag \{[^}]*(border|background|letter-spacing|uppercase)/.test(css));
  check('smooth scrolling enabled with reduced-motion override', /html \{[^}]*scroll-behavior: smooth;/.test(css) && /prefers-reduced-motion: reduce\)[\s\S]*scroll-behavior: auto !important;/.test(css));
  check('reduced motion turns transitions and animations off', /prefers-reduced-motion: reduce\)[\s\S]*animation-duration: 0\.01ms !important;/.test(css));
  const all = ['app', 'components'].flatMap((d) => fs.readdirSync(d, { recursive: true }).filter((f) => /\.(tsx|ts|css)$/.test(f)).map((f) => `${d}/${f}`.replace(/\\/g, '/')));
  const banned = all.filter((f) => /#172326|#F2CEE6/i.test(read(f)));
  check(`no #172326 or #F2CEE6 anywhere${banned.length ? `: ${banned.join(', ')}` : ''}`, banned.length === 0);
}

// --- Wordmark and type system ---------------------------------------------------------------------------------------------
{
  const wm = read('components/site/Wordmark.tsx');
  check('wordmark has no M badge', !/>\s*M\s*</.test(wm));
  check('wordmark has no square mark, dot or pill', !/h-\[9px\]|bg-\[#355E54\]|rounded-full|bg-mint/.test(wm));
  check('wordmark is lowercase "meet in asia." in Plus Jakarta Sans ExtraBold, 21/24 header, 21/22 footer, -0.035em, period in the accent', wm.includes('font-sans') && wm.includes('font-extrabold') && wm.includes("'text-[21px] sm:text-[24px]'") && wm.includes("'text-[21px] sm:text-[22px]'") && wm.includes('tracking-[-0.035em]') && wm.includes('leading-none') && wm.includes('whitespace-nowrap') && wm.includes('text-ink') && wm.includes('meet in asia<span className="text-accent">.</span>') && wm.includes('aria-label="Meet in Asia"') && read('components/site/SiteFooter.tsx').includes('<Wordmark size="footer" />'));
  const layout = read('app/layout.tsx');
  const css = read('app/globals.css');
  const og = read('app/board/[city]/image/route.tsx');
  check('no separate site wordmark font: Hanken Grotesk is only on the share image', !/Hanken_Grotesk|font-hanken-grotesk|--font-wordmark/.test(layout + css));
  check('site font is Plus Jakarta Sans 400-800, IBM Plex is gone', /const sans = Plus_Jakarta_Sans\(/.test(layout) && layout.includes("weight: ['400', '500', '600', '700', '800']") && layout.includes("variable: '--font-plus-jakarta-sans'") && css.includes('--font-sans: var(--font-plus-jakarta-sans)') && !/IBM_Plex|font-sans-face/.test(layout + css));
  check('heading scale: h1 700 -0.03em 1.08, h2 700 -0.025em 1.15, h3 600 -0.015em 1.25', css.includes('h1 { font-weight: 700; letter-spacing: -0.03em; line-height: 1.08; }') && css.includes('h2 { font-weight: 700; letter-spacing: -0.025em; line-height: 1.15; }') && css.includes('h3, h4 { font-weight: 600; letter-spacing: -0.015em; line-height: 1.25; }'));
  check('no italic serif accent font is loaded', !/Newsreader|Fraunces|Space_Grotesk/.test(layout) && !css.includes('--font-accent:'));
  const home = read('app/page.tsx');
  const heroUi = read('components/home/HomeHero.tsx');
  check('no accent-word or eyebrow helpers left', !/export function (Accent|Eyebrow)/.test(read('components/site/SectionHeading.tsx')));
  const headings = [...(home + heroUi).matchAll(/<(h1|h2)\b[\s\S]*?<\/\1>/g)].map((m) => m[0]);
  check('at most one accent word per homepage heading', headings.length >= 4 && headings.every((h) => (h.match(/<Accent\b/g) || []).length <= 1));
  const accentUses = ['app', 'components'].flatMap((d) => fs.readdirSync(d, { recursive: true }).filter((f) => /\.tsx$/.test(f)).map((f) => `${d}/${f}`.replace(/\\/g, '/'))).filter((f) => /[\s"'`]font-accent[\s"'`]/.test(read(f)));

  check('no font-accent anywhere in the live UI', accentUses.length === 0, accentUses.join(','));
  check('DM Sans is gone from the live site', !/DM_Sans/.test(layout) && !/--font-dm-sans/.test(css) && !/dm-sans/.test(og));
  check('share image uses Plus Jakarta Sans', og.includes("font('plus-jakarta-sans-latin-400-normal.woff')") && og.includes("font('plus-jakarta-sans-latin-600-normal.woff')") && fs.existsSync('assets/fonts/plus-jakarta-sans-latin-600-normal.woff') && fs.existsSync('assets/fonts/PlusJakartaSans-LICENSE.txt') && !og.includes('ibm-plex'));
  check('share image keeps mono for the meetup code only', (og.match(/fontFamily: 'Mono'/g) || []).length === 1 && /fontFamily: 'Mono'[^>]*>\{t\.code\}/.test(og));
  check('not the NoRoosters pairing (no Bricolage Grotesque)', !layout.includes('Bricolage'));
  check('share image wordmark has no M badge', !/>\s*M\s*<\/div>/.test(og) && og.includes("fontFamily: 'Wordmark'"));
  check('share image wordmark is lowercase "meet in asia." in Plus Jakarta Sans ExtraBold, Hanken is gone', og.includes("font('plus-jakarta-sans-latin-800-normal.woff')") && og.includes('meet in asia<span style={{ color: PALETTE.accent }}>.</span>') && og.includes("weight: 800") && fs.existsSync('assets/fonts/plus-jakarta-sans-latin-800-normal.woff') && !/hanken|space-grotesk/i.test(og) && !fs.existsSync('assets/fonts/hanken-grotesk-latin-700-normal.woff'));
  const icon = read('app/icon.svg');
  check('favicon: soft mint squircle (rx 24 of 100), ink "m" and accent "." as paths, real ico and PNGs', icon.includes('viewBox="0 0 100 100"') && icon.includes('rx="24" fill="#D0E4D2"') && icon.includes('fill="#383D3B"') && icon.includes('fill="#446B50"') && !/<text/.test(icon) && read('public/favicon.svg') === icon && ['app/favicon.ico', 'app/apple-icon.png', 'public/apple-touch-icon.png', 'public/icon-192.png', 'public/icon-512.png'].every((f) => fs.existsSync(f)) && fs.existsSync('scripts/export-favicon.mjs'));
  check('700 only on h1 and h2: h3 step and city titles stay 600', !/<h3[^>]*font-bold/.test(home + read('app/meetups/page.tsx') + read('app/meetups/[id]/page.tsx') + read('app/safety/page.tsx') + read('components/board/CityLoungeCard.tsx') + read('components/board/EmptyBoard.tsx')));
}

// --- Monospace only for short codes ----------------------------------------------------------------------------------------
{
  const css = read('app/globals.css');
  check('.code is the monospace class', /\.code \{ font-family: var\(--font-mono\)/.test(css));
  check('.num is tabular body digits', /\.num \{ font-variant-numeric: tabular-nums; \}/.test(css));
  const card = read('components/board/MeetupCard.tsx');
  check('meetup card: no code on the card (it lives on the meetup page)', !card.includes('meetup.code'));
  check('meetup row: meta line and seats are tabular body digits', !/\bmono\b/.test(card) && card.includes('className="meta num text-ink-soft"'));
  const boardUi = ['components/board/MeetupCard.tsx', 'components/board/CityLoungeCard.tsx', 'components/board/MeetupsBoard.tsx', 'components/board/CityBoard.tsx', 'app/meetups/[id]/page.tsx', 'app/page.tsx', 'app/pass/[id]/PassView.tsx', 'app/me/page.tsx'];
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
  check('hero: the cream cafe photo in a 16:9 card (4:3 from lg, focused so she and the empty chair stay in)', heroUi.includes('src="/images/camille/hero-cafe-wood-leg.webp"') && heroUi.includes('photo-ring photo-feature photo-soft soft-hero relative aspect-[16/9] w-full overflow-hidden lg:col-span-7 lg:aspect-[4/3]') && heroUi.includes('object-cover object-[76%_50%]') && heroUi.includes('max-w-[1160px]') && fs.existsSync('public/images/camille/hero-cafe-wood-leg.webp'));
  check('hero subhead keeps it short and positive, with no dating line, dash or expat label', heroUi.includes('Coffee, food, walks, or a movie with a clear end. A simple way to meet new people.') && !/dating/i.test(heroUi) && !/[\u2013\u2014]|\bexpat/i.test(heroUi));
  check('hero: a light split on the canvas, no scrim or gradient', heroUi.includes('<section className="bg-canvas">') && heroUi.includes('lg:grid-cols-12') && !/gradient|onDark/.test(heroUi));
  check('hero: plain upright headline', heroUi.includes('Small public hangouts. Easy to join.') && !/Accent|Eyebrow|font-accent|italic/.test(heroUi));
  check('hero: no THIS WEEK ticker and no Be the first line', !/HeroTicker|This week<|Be the first to post this week/.test(heroUi + home));
  check('hero: headline, line and one mint button beside the photo; the board below has the Post button', /<HeroLine \/>\s*<HeroActions \/>/.test(heroUi) && heroUi.includes('<Link href="/meetups" className="btn-primary">') && (heroUi.match(/<Link\b/g) || []).length === 1);
  check('homepage opens on Manila', hero.includes("DEFAULT_HERO_CITY: HeroCityKey = 'manila'") && homeCity.includes('useState<HeroCityKey>(DEFAULT_HERO_CITY)'));
  check('five cities in order: Metro Manila, Cebu, Phnom Penh, Bangkok, Chiang Mai', [...hero.matchAll(/label: '([^']+)'/g)].map((m) => m[1]).join(',') === 'Metro Manila,Cebu,Phnom Penh,Bangkok,Chiang Mai');
  check('city tabs: real tabs, 48px targets, arrow keys, linked panels', pills.includes('role="tablist"') && pills.includes('role="tab"') && pills.includes('aria-selected={on}') && pills.includes('min-h-[48px]') && pills.includes("'ArrowRight'") && pills.includes('aria-controls={`city-panel-${c.key}`}') && homeCity.includes('id={`city-panel-${city}`}'));
  check('city tabs: bare text with a sliding 2px #355E54 layoutId underline, no pill track; board panel crossfades', pills.includes('layoutId="home-city-underline"') && pills.includes('h-[2px] bg-accent') && !/rounded-full/.test(pills) && homeCity.includes('<AnimatePresence mode="wait"') && homeCity.includes('initial={{ opacity: 0, y: 6 }}') && homeCity.includes('exit={{ opacity: 0, y: 0, transition: { duration: 0 } }}') && /\.city-bar \{[^}]*height: 2px; background: var\(--accent-strong\);/.test(css));
  check('sliding underline does not overshoot', !read('components/site/useSlidingBar.ts').includes('SPRING_EASE') && read('components/site/useSlidingBar.ts').includes("'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)'"));
  check('board heading follows the city', homeCity.includes('Open meetups in {city}') && fs.readFileSync('components/home/HomeCity.tsx', 'utf8').includes('tr={{ city: label }}'));
  check('sliding underline tabs remain for /meetups and city pages', tabs.includes('className="city-bar"') && tabs.includes('min-h-[44px]'));
  check('one ledger list class used on every board', ['app/page.tsx', 'components/board/MeetupsBoard.tsx', 'components/board/CityBoard.tsx'].every((f) => read(f).includes('className={MEETUP_LIST}')));
  const order = ['<HomeHero ', '<CityPills />', 'src="/images/hero/rooftop-four.webp"', 'src="/images/camille/movie-night.webp"', 'src="/images/hero/table-friends.webp"', '<CityLoungeCard', '>Find your next meetup</h2>'].map((t) => home.indexOf(t));
  check('section order: hero, board, How it works, cinema, dinner, cities, closing band', order.every((i, n) => i > -1 && (n === 0 || i > order[n - 1])), order.join(','));
  check('How it works: rooftop group photo beside three stacked steps, open space between them, no rules or counters', home.includes('src="/images/hero/rooftop-four.webp"') && home.includes('className="mt-6 space-y-6"') && home.includes('className="space-y-1.5"') && !/padStart|ledger-row|<ol\b|md:grid-cols-3/.test(home) && STEP_TITLES(home) === 'Post a meetup,Ask for a seat,Show up' && !home.includes('no payments between members'));
  const photos = [...home.matchAll(/src="(\/images\/[^"]+)"/g)].map((m) => m[1]);
  check('homepage photos: rooftop, cinema, restaurant; all real files', photos.join(',') === '/images/hero/rooftop-four.webp,/images/camille/movie-night.webp,/images/hero/table-friends.webp' && photos.every((p) => fs.existsSync(`public${p}`)), photos.join(','));
  check('homepage feature photos: three 12px frames with the hairline ring and one faint lift, no arch, explicit sizes', (home.match(/<Image\b/g) || []).length === 3 && (home.match(/width=\{\d+\}/g) || []).length === 3 && home.includes("const FEATURE = 'photo-ring photo-feature photo-soft overflow-hidden';") && (home.match(/\$\{FEATURE\}/g) || []).length === 3 && !/rounded-t-\[|rounded-b-\[/.test(home) && /\.photo-ring::after \{[^}]*outline: 1px solid color-mix\(in srgb, var\(--ink\) 6%, transparent\)/.test(css));
  check('rooftop and restaurant photos uncropped at 4:3', !/aspect-square|object-cover/.test(home) && (home.match(/w-full max-w-\[520px\] lg:max-w-\[480px\] lg:justify-self-end/g) || []).length === 2 && /src="\/images\/hero\/rooftop-four\.webp"[\s\S]{0,320}className="block h-auto w-full"/.test(home) && /src="\/images\/hero\/table-friends\.webp"[\s\S]{0,360}className="block h-auto w-full"/.test(home) && !home.includes('object-top'));
  check('one 2-column split with a 64px gutter for How it works, the empty board, the movie and the two-people bands', home.includes("const SPLIT = 'grid items-center gap-10 lg:grid-cols-2 lg:gap-16';") && (home.match(/\$\{SPLIT\}|className=\{SPLIT\}/g) || []).length === 4 && !/lg:grid-cols-12|col-span-6/.test(home));
  check('closing section: the soft band, headline left and one mint button right from sm', home.includes('className="band-soft pt-12 pb-6 lg:pt-16 lg:pb-8"') && home.includes('>Find your next meetup</h2>') && home.includes('Free to join.') && home.includes(`className="btn-primary shrink-0 self-start sm:self-auto">Browse open meetups</Link>`) && home.includes('flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between'));
  check('nothing on the hero photo but the save guard', !/<(?:button|Link|a|h1|p)\b/.test(strip(heroUi).split('photo-feature')[1].split('</section>')[0]));
  check('no chips on the homepage', !/\bchip\b/.test(home + pills + homeCity));
  check('preview notice is out of the page flow', read('components/site/SectionHeading.tsx').includes('<details className="fixed bottom-3 left-3 z-50'));
  check('no icons or SVGs on the homepage, rows or empty states', ['app/page.tsx', 'components/board/MeetupCard.tsx', 'components/board/EmptyBoard.tsx', 'components/board/CityLoungeCard.tsx', 'components/home/HomeHero.tsx', 'components/home/CityPills.tsx', 'components/home/HomeCity.tsx'].every((f) => !/lucide-react|<svg/.test(read(f))));
  check('page clips sideways overflow', home.includes('<div className="overflow-x-clip">'));
  check('no scroll reveal animations', !fs.existsSync('components/site/ScrollReveal.tsx') && !/data-reveal|motion-stagger/.test(css + home) && !read('app/layout.tsx').includes('<noscript>'));
  const motionSrc = read('components/motion/MotionProvider.tsx');
  check('motion: framer-motion via LazyMotion (strict) and MotionConfig reducedMotion user, one editorial curve, m components only', motionSrc.includes('<LazyMotion features={domMax} strict>') && motionSrc.includes('reducedMotion="user"') && motionSrc.includes('[0.22, 1, 0.36, 1]') && read('app/layout.tsx').includes('<MotionProvider>') && ['components/home/HomeHero.tsx', 'components/home/CityPills.tsx', 'components/home/HomeCity.tsx', 'components/motion/Reveal.tsx', 'app/page.tsx'].every((f) => !/\bmotion\.|from '(gsap|motion|react-spring)/.test(read(f))) && !/from 'framer-motion'/.test(heroUi));
  check('reveals: calibrated opacity/y settle, media scale settle, once, 70ms city stagger; never on the hero', read('components/motion/Reveal.tsx').includes('initial={isMedia ? { opacity: 0, y: 16, scale: 0.985 } : { opacity: 0, y: 16 }}') && read('components/motion/Reveal.tsx').includes('viewport={{ once: true, amount: 0.12 }}') && home.includes('delay={i * 0.07}') && !heroUi.includes('Reveal'));
  check('no ticker, marquee or FAQ accordion', !/marquee|ticker|Common questions|grid-template-rows/i.test(home + css + read('app/safety/page.tsx')));
}

// --- Board: open ledger rows, plain metadata, the one footer disclaimer ----------------------------------------------------
{
  const card = read('components/board/MeetupCard.tsx');
  check('row: metadata, then the plan, the host and place, open seats and one action', /meta\.join\(' · '\)[\s\S]*\{meetup\.title\}[\s\S]*Hosted by <b>\{name\}<\/b>[\s\S]*meetup\.place[\s\S]*seatsLine\(meetup\)[\s\S]*'Request a seat'/.test(card));
  check('row: an <li> with one bottom hairline, no card box', card.includes('<li className="ledger-row">') && !/\bcard\b|card-lift|border-\[|rounded-full|object-cover/.test(card.replace(/\/\*[\s\S]*?\*\//g, '')) && read('app/globals.css').includes('.ledger-row { border-bottom: 1px solid var(--rule); }'));
  check('row: plain sentence-case metadata with tabular figures', card.includes('className="meta block') && read('app/globals.css').includes('.meta { font-size: 13px; font-weight: 500; font-variant-numeric: tabular-nums; }'));
  check('row: no tags, perforation, Met IRL, Today dot or code', !/perforation|host_met_irl|live-dot|tag-accent|CITY_TAG|meetup\.code|\bmono\b/.test(card));
  const empty = read('components/board/EmptyBoard.tsx');
  check('empty state: open, title, line, one CTA, no hairline', !/ledger-row|rounded-\[|empty-board/.test(empty) && empty.includes('No meetups in {city} yet.') && empty.includes("'No meetups yet.'") && empty.includes('The board is open. Pick a public place and a day, and start the first one.') && empty.includes('Put the first one on the board.') && empty.includes('Post the first meetup') && !empty.includes('+ Post'));
  const snap = read('components/home/CitySnapshot.tsx');
  check('empty homepage board: 2 columns, open snapshot with a 2px sage rule, real hubs and window, no orphan link', read('app/page.tsx').includes('<CitySnapshot market={market} />') && read('app/page.tsx').includes('<div className={SPLIT}>') && snap.includes('border-l-2 border-sage-line pl-6') && !/rounded-|bg-|shadow/.test(snap.replace(/\/\*[\s\S]*?\*\//g, '')) && snap.includes('market.hubs') && snap.includes('LIMITS.bookingDays') && read('components/home/HomeCity.tsx').includes('{!empty && ('));
  const city = read('components/board/CityLoungeCard.tsx');
  check('homepage photo grade: one per photo, the veil only lightens and ignores the pointer, /cities keeps the plain photos', ['soft-mat', 'soft-cinema', 'soft-steps'].every((c) => read('app/page.tsx').includes(c)) && city.includes("soft ? ' photo-soft soft-city' : ''") && !/<CityLoungeCard[^>]*\ssoft\b/.test(read('app/cities/page.tsx')) && /\.photo-soft::before \{[^}]*pointer-events: none;[^}]*mix-blend-mode: lighten;/.test(read('app/globals.css')));
  check('city cards: uncropped photo, crisp natural grade, 2% zoom inside an 8px frame, plain type, no box', city.includes('width={market.imageSize[0]}') && city.includes('photo-ring overflow-hidden rounded-[8px]') && city.includes('photo-matte block h-auto w-full') && city.includes('group-hover:scale-[1.02]') && city.includes('duration-[240ms]') && !/\bcard\b|card-lift|photo-zoom|object-cover|border /.test(city.replace(/\/\*[\s\S]*?\*\//g, '')) && read('app/globals.css').includes('.photo-matte { filter: saturate(1.04) contrast(1.03); }'));
  check('no zero counters on city cards', city.includes('counts.tables_open > 0 && (') && !fs.existsSync('components/board/BoardCounts.tsx'));
  const footer = read('components/site/SiteFooter.tsx');
  const note = 'Photos feature our editorial host and friends, not member profiles.';
  check('the editorial disclaimer is in the footer', footer.includes(note) && footer.includes('{EDITORIAL_NOTE}'));
  const repeats = LIVE.filter((f) => f !== 'components/site/SiteFooter.tsx' && /not a member\.|not real members\.|not member profiles\.|real member with their own profile/.test(read(f)));
  check(`the disclaimer is nowhere else${repeats.length ? `: ${repeats.join(', ')}` : ''}`, repeats.length === 0);
  check('footer: one rules sentence, the one disclaimer, one short photo credit that links every source, no uppercase strip', footer.includes('18+, public places only, and no payments between members.') && footer.includes('Small public meetups in five Asian cities.') && !/Mapbox|PHOTO_CREDITS/.test(footer) && read('app/cities/page.tsx').includes('id="photo-credits"') && read('app/cities/page.tsx').includes('m.imageCredit!.licenseUrl') && footer.includes('{EDITORIAL_NOTE}') && footer.includes('City photos: <Link href="/cities#photo-credits"') && !/className="meta|uppercase|rounded-\[24px\]|bg-white/.test(footer.replace(/\/\*[\s\S]*?\*\//g, '')));
  check('footer: More column ends with Contact, Delete account sits in the bottom line; blurb has no trailing 18+', /title: 'More',[\s\S]*'\/contact', label: 'Contact' \},\s*\]/.test(footer) && /our support email\.[\s\S]{0,60}<Link href=\"\/delete-account\"/.test(footer) && !footer.includes("title: 'Trust'") && (footer.match(/\{SUPPORT_EMAIL\}/g) || []).length === 2 && !footer.includes('Bangkok. 18+.'));
  check('/meetups filters: city tabs and one plan select, no chips', read('components/board/MeetupsBoard.tsx').includes('<UnderlineTabs') && read('components/board/MeetupsBoard.tsx').includes('<PlanSelect') && !read('components/board/MeetupsBoard.tsx').includes('className="chip"'));
  const join = read('app/join/page.tsx');
  check('/join: one centred form column on the canvas, no photo or overlay', join.includes('<div className="bg-canvas">') && join.includes('className="mx-auto max-w-[440px] space-y-6 px-6 py-20"') && !/<Image|<figure|matcha|bg-gradient-/.test(join) && join.includes('stay private') && !join.includes('stay masked'));
  check('/safety: open rule rows, bare jump links, no counters or eyebrow; one emergency card with every country', (() => { const s = read('app/safety/page.tsx'); return !/ledger-row|padStart|uppercase|<Accent/.test(s) && (s.match(/className="(?:card|chip)\b/g) || []).length === 1 && s.includes("['Philippines', 'Cambodia', 'Thailand']") && s.includes('<CallButtons'); })());
  {
    const help = read('components/safety/EmergencyHelp.tsx');
    const nums = [...read('lib/safety/emergency.ts').matchAll(/number: '(\d+)'/g)].map((m) => m[1]).join(',');
    check('emergency numbers: 911, 117, then 1155, 191 and 1669, all tel: links', nums === '911,117,1155,191,1669' && (help.match(/href=\{`tel:\$\{l\.number\}`\}/g) || []).length === 2);
    check('emergency help uses only site parts: no red, hex colours, native markers or per city cases', !/danger|\bred\b|(?:text|bg|border)-red|#[0-9A-Fa-f]{3,6}\b|<details[ >]|<summary|[Bb]angkok|[Mm]anila/.test(help + read('components/site/Disclosure.tsx')) && !/safety-panel|btn-safety/.test(read('app/globals.css')));
    check('every city page, meetup page and pass has it', read('app/cities/[slug]/page.tsx').includes('<CitySafetyRow city={market.name} country={market.country} />') && read('app/meetups/[id]/page.tsx').includes('<EmergencyCard') && read('app/pass/[id]/PassView.tsx').includes('<EmergencyCard'));
  }
}

// --- Public pages: no pills, cropping, hover lifts or decorative icons ---------------------------------------------------
{
  const PUBLIC = ['app/page.tsx', 'app/cities/page.tsx', 'app/cities/[slug]/page.tsx', 'app/meetups/page.tsx', 'app/safety/page.tsx', 'app/join/page.tsx', 'app/join/JoinForm.tsx', ...walk('components/site'), ...walk('components/home'), ...walk('components/board')].filter((f) => /\.tsx?$/.test(f));
  const bad = (re) => PUBLIC.filter((f) => re.test(read(f).replace(/\/\*[\s\S]*?\*\//g, '')));
  const list = (a) => (a.length ? `: ${a.join(', ')}` : '');
  const pills = bad(/rounded-full|rounded-\[(?:11|1[3-9]|[2-9][0-9])px\]|rounded-(?:lg|xl|2xl|3xl)\b|rounded-t-\[|rounded-b-\[/).filter((f) => !['components/site/SearchBox.tsx', 'components/site/SiteHeader.tsx', 'components/board/PlanSelect.tsx'].includes(f));
  check(`no pills or soft radii on public pages outside SearchBox, mobile menu circle, PlanSelect, and action buttons${list(pills)}`, pills.length === 0);
  // The hero trims the sides, on desktop.
  const SQUARE_CROPS = ['object-cover object-[76%_50%]', 'lg:aspect-[4/3]', 'aspect-[16/9]'];
  const crop = PUBLIC.filter((f) => /object-cover|object-\[|aspect-\[(?!4\/3\] w-full items-end)/.test(SQUARE_CROPS.reduce((t, c) => t.split(c).join(''), read(f).replace(/\/\*[\s\S]*?\*\//g, ''))));
  check(`no cropped photos on public pages${list(crop)}`, crop.length === 0);
  const lift = bad(/hover:-?translate-y-|(?<!group-)hover:scale|card-lift/);
  check(`no hover lifts on public pages${list(lift)}`, lift.length === 0);
  const icons = bad(/lucide-react/).filter((f) => !['components/site/SiteHeader.tsx', 'components/site/SearchBox.tsx', 'app/safety/page.tsx'].includes(f));
  check(`icons only for search, the menu and the emergency card${list(icons)}`, icons.length === 0);
  check('no SCROLL indicators', !PUBLIC.some((f) => /SCROLL/.test(read(f))));
}

// --- Final audit: copy, order, disclaimer, title ------------------------------------------------------------------------
{
  const files = ['app', 'components/site', 'components/board', 'components/home'].flatMap((d) => fs.readdirSync(d, { recursive: true }).filter((f) => /\.(tsx|ts)$/.test(f)).map((f) => `${d}/${f}`.replace(/\\/g, '/')));
  const ui = (f) => read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const banned = ['Be the first to post this week', 'Cebu City · Manila · Phnom Penh', "This week's board</Eyebrow>", 'Three city boards', 'Real casual meetups', 'Launch cities', 'an iced coffee', 'a simple coffee for two', 'Coffee rows', 'Asians in Love', '#172326', '#F2CEE6', 'Space Grotesk'];
  for (const b of banned) {
    const hits = files.filter((f) => ui(f).includes(b));
    check(`no "${b}" in the live UI`, hits.length === 0, hits.join(','));
  }
  const rot = files.filter((f) => !f.startsWith('app/api/') && /rotating code/.test(ui(f)));
  check('no "rotating code" in the UI copy', rot.length === 0, rot.join(','));
  const discl = files.filter((f) => read(f).includes('Photos feature our editorial host'));
  check('the editorial disclaimer lives in the footer only, once', discl.join(',') === 'components/site/SiteFooter.tsx' && (read('components/site/SiteFooter.tsx').match(/Photos feature our editorial host/g) || []).length === 1);
  check('site title', read('app/layout.tsx').includes("const SITE_TITLE = 'Meet in Asia | Local meetups and small-group hangouts';"));
  check('no expat label in any city copy', !/\bexpat/i.test(JSON.stringify(markets.MARKETS)));
  check('city order everywhere: Metro Manila, Cebu, Phnom Penh, Bangkok, Chiang Mai', markets.MARKETS.map((m) => m.name).join(',') === 'Metro Manila,Cebu,Phnom Penh,Bangkok,Chiang Mai' && files.every((f) => !/Cebu(?: City)?,\s+(?:Metro\s+)?Manila/.test(read(f))));
  check('city blurbs: Oxford commas, Tuol Tom Poung', markets.MARKETS.map((m) => m.blurb).join(' | ') === 'Weekend markets in Makati, morning coffee in BGC, and sunsets in Pasay. | Coworking sessions in IT Park, movie nights around Ayala, and dinners in Banilad. | Long brunches in BKK1, noodle lunches in Tuol Tom Poung, and hangouts by the river. | Evening strolls near Asok, neighborhood cafes in Ari, and street food in Silom. | Coffee mornings in Nimman, temple walks in the Old City, and dinners in Santitham.');
  const home = read('app/page.tsx');
  check('cinema block: 4:3 uncropped photo in the shared split, movie copy, no matcha on the homepage', home.includes('src="/images/camille/movie-night.webp"') && home.includes('width={1152}') && home.includes('height={864}') && home.includes('w-full max-w-[520px] lg:max-w-[480px] lg:order-last lg:justify-self-start soft-cinema ${FEATURE}') && home.includes('className="block h-auto w-full"') && home.includes('max-w-[44ch] space-y-4 lg:justify-self-end') && home.includes('Meet up for a movie</h2>') && home.includes('turn a solo movie night into a relaxed hangout.') && home.includes('alt="Two friends smiling together in a movie theater before a screening, with popcorn and water"') && !/matcha/i.test(home) && fs.existsSync('public/images/camille/matcha.webp'));
  check('new faces block: uncropped photo, real heading, no formats line, hosts choose the size and who joins', home.includes('max-w-[460px] lg:justify-self-start') && home.includes('New faces, easy company</h2>') && !home.includes('FORMAT') && !/<li key=\{f\}/.test(home) && /You don&apos;t need to know anyone\. Hosts choose the group size and who joins, with a ladies only option whenever you prefer\./.test(home));
  const shared = ['meetups', 'cities', 'cities/[slug]', 'meetups/[id]', 'join', 'safety', 'terms', 'privacy', 'contact', 'faq'];
  check('share tags: every public page sets its own, and city previews carry no counts', shared.every((p) => read(`app/${p}/page.tsx`).includes('pageMeta({')) && ['manila', 'cebu-city', 'phnom-penh', 'bangkok', 'chiang-mai', 'home'].every((f) => fs.existsSync(`public/og/${f}.jpg`)));
  check('contact: no billing, sentence case, and legal pages have no second link row or numbers', !/billing|Contact Us/.test(read('app/contact/page.tsx')) && !/md:hidden|padStart/.test(read('components/LegalPage.tsx')));
  check('members page follows the city boards: one Post button, shared empty state, four pills', read('components/site/SiteHeader.tsx').includes("pathname.startsWith('/members/')") && read('app/members/[city]/page.tsx').includes('{members.length > 0 && <Link href="/meetups/new"') && read('app/members/[city]/page.tsx').includes('<EmptyPanel') && read('components/board/CityTabs.tsx').includes("'Manila'") && !read('app/members/[city]/MemberGrid.tsx').includes('live-dot'));
  check('the waitlist is free, never a paid perk', !/key: 'waitlist'/.test(read('lib/billing/entitlements.ts')) && read('lib/billing/entitlements.ts').includes('The waitlist on full meetups'));
  check('FAQ, safety and join: not a dating site, no browsing for people', read('app/faq/page.tsx').includes("q: 'Is this a dating site?'") && read('app/safety/page.tsx').includes('This is not a dating site.') && !read('app/safety/page.tsx').includes('daytime slots') && !/say hi to people/.test(read('app/join/page.tsx')));
  check('terms: the no-dating rule the FAQ points to', read('app/terms/page.tsx').includes('Using the board for dating: asking members for dates, or flirting after someone has shown they aren&apos;t interested.'));
  check('FAQ only describes what is live', !/push notif|hangout chat/i.test(read('app/faq/page.tsx')));
  check('FAQ covers giving up a seat, the waitlist and down to 2', /Give up my seat/.test(read('app/faq/page.tsx')) && /Up to 2 people can join its waitlist/.test(read('app/faq/page.tsx')) && /both of them see a notice/.test(read('app/faq/page.tsx')));
  const seatUi = read('components/board/SeatChanges.tsx');
  check('seat changes use only site parts', !/#[0-9a-f]{3,8}\b(?!notes)|rounded-\[|bg-red|btn-danger|<details|shadow/i.test(seatUi.replace('#notes', '')));
  check('down to 2 shows on the pass, the meetup page and My board', ['app/pass/[id]/PassView.tsx', 'app/meetups/[id]/page.tsx', 'app/me/page.tsx'].every((f) => /<DownToTwo /.test(read(f))));
  check('robots: My board is blocked without blocking /meetups', /'\/me\$', '\/me\/'/.test(read('app/robots.ts')) && !/'\/me',/.test(read('app/robots.ts')));
  check('homepage h2 headings carry no trailing period', [...home.matchAll(/<h2[^>]*>([^<{]+)<\/h2>/g)].every((m) => !m[1].trim().endsWith('.')) && !/See who is free this week\.|Meet up for a movie\.|small group\./.test(home));
  const card = read('components/board/CityLoungeCard.tsx');
  check('city cards: count when live, a Browse {city} cue when empty (no repeated empty line)', card.includes('Browse {city}') && !card.includes('No meetups posted yet this week'));
  check('copy nits: weekend markets, no back-to-back Ask, footer support email', markets.MARKETS[0].blurb.startsWith('Weekend markets in Makati') && home.includes("\"See something fun? Send a quick request. Once the host says yes, you're in.") && read('components/site/SiteFooter.tsx').includes('Report anything off to the host or to our support email.'));
  check('booking window copy matches the code: 14 days to post, slot end to leave, no weekly reset', markets.LIMITS.bookingDays === 14 && ['app/page.tsx', 'app/meetups/page.tsx', 'app/cities/page.tsx'].every((f) => !/resets? (next|every) week/.test(read(f))) && read('app/cities/page.tsx').includes('next two weeks'));
  check('/cities follows one plan through three steps, beside the yoga photo', ['Post a plan', 'Choose who joins', 'Meet up', '/images/hero/yoga-class.webp'].every((t) => read('app/cities/page.tsx').includes(t)));
  check('/cities explains the intro card and Still around in plain words', read('app/cities/page.tsx').includes('Your intro card is the short profile other members see') && read('app/cities/page.tsx').includes('Tap Still around on My board to keep it up for seven more.') && read('app/cities/page.tsx').includes('>How a week works</h2>') && read('app/cities/page.tsx').includes('(morning, afternoon, or evening)') && read('app/cities/page.tsx').includes('More cities open as these boards fill up.') && !read('app/cities/page.tsx').includes('band-wash mt-12 rounded'));
  const bands = [...home.matchAll(/<section className=\{?[`"]([^`"]*)[`"]/g)].map((m) => m[1].match(/band-\w+/)[0]);
  check('bands: board soft, How paper, movie soft, two people and cities paper, closing soft into the footer; no rules between them, one footer rule above the credits', bands.join(',') === 'band-soft,band-ground,band-soft,band-ground,band-ground,band-soft' && !/border-b\b/.test(home) && !/border-t\b/.test(home) && (read('components/site/SiteFooter.tsx').match(/border-t\b/g) || []).length === 1 && read('components/site/SiteFooter.tsx').includes('space-y-2 border-t border-hairline/50 pt-6') && !/border-b\b|border-hairline/.test(read('components/home/CityPills.tsx')) && read('components/home/CityPills.tsx').includes('relative flex w-fit max-w-full gap-4'), bands.join(','));
  check('short homepage rhythm: 1160px container, py-9 lg:py-11 bands', home.includes("const WRAP = 'mx-auto max-w-[1160px] px-5 sm:px-8';") && home.includes("const BAND = 'py-9 lg:py-11';") && !/(?<!lg:)py-1[2-9]|py-2\d|md:py-24/.test(home));
  check('How it works: 440px photo with no arch, contact details never shared, honest window', home.includes('max-w-[480px] lg:justify-self-start') && home.includes('We never share contact details. Swap them once you meet, if you both want to.') && read('app/safety/page.tsx').includes('We never share contact details. Swap them once you meet, if you both want to.') && !home.includes('stay masked') && home.includes('<h2 className={H2}>How it works</h2>') && home.includes('Pick a public spot, a date, and how many seats are open.') && home.includes('Say hi and enjoy the hangout.'));
  const meetupsPage = read('components/board/MeetupsBoard.tsx');
  check('/meetups: a real Time filter (Any time, morning, afternoon, evening)', meetupsPage.includes('label="Time"') && meetupsPage.includes("label: 'Any time'") && meetupsPage.includes('TIME_SLOTS.map') && read('components/board/PlanSelect.tsx').includes('{label}:') && !/Any plan|Part:/.test(meetupsPage));
  const visible = (home + read('components/home/HomeHero.tsx') + read('components/site/SiteFooter.tsx') + read('components/board/EmptyBoard.tsx')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/alt="[^"]*"/g, '');
  check('"coffee" at most twice in the homepage copy', (visible.match(/coffee/gi) || []).length <= 2, String((visible.match(/coffee/gi) || []).length));
  const homeCity = read('components/home/HomeCity.tsx');
  check('one Post button per view on empty boards', homeCity.includes('{!empty && <Link href="/meetups/new" className="btn-primary">Post a meetup</Link>}') && meetupsPage.includes('{all.length > 0 && <Link href="/meetups/new"') && read('app/cities/[slug]/page.tsx').includes('{all.length > 0 && <Link href="/meetups/new"'));
  const plusPostHits = files.filter((f) => /\+ Post/.test(read(f)));
  check(`no raw "+ Post" prefixes left anywhere (${plusPostHits.join(', ') || 'none'})`, plusPostHits.length === 0);
  const footer = read('components/site/SiteFooter.tsx');
  check('footer keeps support, trust links and no solicitation', ['/safety', '/terms', '/privacy', '/delete-account', '/contact', 'SUPPORT_EMAIL', 'No solicitation.'].every((t) => footer.includes(t)) && read('lib/support.ts').includes('help@meetin.asia'));
}

// --- Live UI: no shadows, gradients, dark variants, round pills; copy rules ----------------------------------------------
{
  const offenders = (re) => LIVE.filter((f) => re.test(read(f)));
  const list = (a) => (a.length ? `: ${a.join(', ')}` : '');
  const FEATURE_LIFT = 'shadow-[0_10px_28px_-16px_color-mix(in_srgb,var(--color-ink)_28%,transparent)]';
  const shadow = LIVE.filter((f) => /(?<![\w-])shadow-(?:2xs|xs|sm|md|lg|xl|2xl|inner|\[)/.test(read(f).split(FEATURE_LIFT).join('')));
  check('the faint photo lift appears only on the homepage feature photos', LIVE.filter((f) => /\bphoto-feature\b/.test(read(f))).join(',') === 'app/page.tsx' && read('app/globals.css').split(FEATURE_LIFT).length === 2 && !LIVE.some((f) => read(f).includes(FEATURE_LIFT)));
  check(`no shadow utilities${list(shadow)}`, shadow.length === 0);
  const grad = offenders(/bg-gradient-|(?:linear|radial|conic)-gradient\(/);
  check(`no gradients${list(grad)}`, grad.length === 0 && !/bg-gradient-/.test(read('components/home/HomeHero.tsx')));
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
  // The only allowed uses: the exact lines that say this is not a dating site. Anything else still fails.
  const NOT_DATING = ["id: 'dating',", "q: 'Is this a dating site?'", 'This is not a dating site.', 'Using the board for dating: asking members for dates, or flirting after someone has shown they aren&apos;t interested.'];
  const withoutNotDating = (src) => NOT_DATING.reduce((s, line) => s.replace(line, ''), src);
  const dating = [...LIVE, ...walk('components/home').filter((f) => /\.tsx?$/.test(f))].filter((f) => /\b(dating|mail-order|bride|spouse|hookup|romance)\b/i.test(withoutNotDating(noComments(read(f)))));
  check(`no dating copy${list(dating)}`, dating.length === 0);
}

// --- Motion and feedback: one curve, field bubbles, the top banner, sheets --------------------------------------------------
{
  const css = read('app/globals.css');
  const curves = [...LIVE, ...walk('components/home'), ...walk('components/motion'), 'app/globals.css'].flatMap((f) => [...read(f).matchAll(/cubic-bezier\(([^)]*)\)/g)].map((m) => m[1].replace(/\s/g, '')));
  check('one easing curve on the live site', curves.length > 0 && curves.every((c) => c === '0.22,1,0.36,1') && css.includes('--default-transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);'));
  const times = [...css.matchAll(/(?:animation|transition):[^;]*?\b(\d+)ms/g)].map((m) => Number(m[1]));
  check('stylesheet motion runs 160ms to 240ms', times.length > 5 && times.every((n) => n === 0 || (n >= 160 && n <= 240)));
  const bubble = read('components/feedback/FieldBubble.tsx');
  check('field bubble: out of the flow, announced, gone after 4s or on change', /\.field-bubble \{\s*position: absolute;/.test(css) && bubble.includes('role="alert"') && bubble.includes('Math.max(4000') && read('app/join/JoinForm.tsx').includes("clear('adult')"));
  check('join, intro card, post, pass, say hi and report point at the field', ['app/join/JoinForm.tsx', 'app/me/IntroCardEditor.tsx', 'app/meetups/new/PostMeetupForm.tsx', 'app/pass/[id]/PassView.tsx', 'app/members/[city]/MemberGrid.tsx', 'components/safety/ReportButton.tsx'].every((f) => read(f).includes('<FieldBubble')));
  const banner = read('components/feedback/TopBanner.tsx');
  check('banner: just below the header and under its layer, clear of the notch, never blocks the page, swipes up', banner.includes('pointer-events-none fixed inset-x-0 top-[calc(4rem+1px+env(safe-area-inset-top,0px))] z-[35]') && read('components/site/SiteHeader.tsx').includes('sticky top-0 z-40 border-b') && read('components/site/SiteHeader.tsx').includes('flex h-16 ') && banner.includes('drag="y"') && !/bottom-0/.test(banner));
  const live = read('components/feedback/LiveAlerts.tsx');
  check('live alerts: own rows only, quiet on the open thread, signed-in only', live.includes('filter: `user_id=eq.${userId}`') && live.includes("openChatId() === chat && document.visibilityState === 'visible'") && live.includes('if (onScreen()) return chatArrived();') && live.includes('if (!hasSession()) return;') && live.includes('const userId = (await livePass())?.user;'));
  check('the banner preview is read with the member\'s own session', read('app/api/notifications/[id]/route.ts').includes('sessionDb()') && !read('app/api/notifications/[id]/route.ts').includes('serviceDb'));
}

// --- Copy cleanups ----------------------------------------------------------------------------------------------------------
{
  const join = read('app/join/JoinForm.tsx');
  check('join sends a verification code', join.includes("'Send verification code'") && !join.includes('Email me a sign-in link'));
  check('join offers Google and LINE behind the 18+ check', join.includes('Continue with Google') && join.includes('Continue with LINE') && read('app/api/auth/oauth/route.ts').includes("'custom:line'") && (join.match(/if \(!signin && !adult\) return/g) || []).length === 2 && join.indexOf('if (!signin && !adult)') > join.indexOf('const oauth') && join.indexOf('if (!signin && !adult)') < join.indexOf("'/api/auth/oauth'"));
  const sendRoute = read('app/api/auth/magic-link/route.ts');
  check('sign in mode: one page, no 18+ box, and its email code never creates an account', join.includes('{!signin && (') && join.includes('Already have an account?') && join.includes('New here?') && sendRoute.includes('if (!signin && b.adult !== true)') && sendRoute.includes('shouldCreateUser: !signin'));
  check('signed-out header has a plain Sign in link beside Join', read('components/site/SiteHeader.tsx').includes('href="/join?mode=signin"'));
  check('join has the code step', join.includes('/api/auth/verify-code') && join.includes('autoComplete="one-time-code"'));
  check('footer has no Local Pass link', !read('components/site/SiteFooter.tsx').includes('Local Pass'));
  const me = read('app/me/page.tsx');
  check('My board shows no Local Pass pitch', !me.includes('See Local Pass') && !me.includes('Optional: up to 3 open tables') && !me.includes('Optional: up to 3 open meetups'));
  check('post-a-meetup limit has no Local Pass upsell', !read('app/meetups/new/page.tsx').includes('About Local Pass'));
  const rb = read('components/safety/ReportButton.tsx');
  check('Report buttons always name someone', !rb.includes("buttonLabel = 'Report'") && rb.includes("t('Report {name}', { name: who })"));
  const search = read('components/site/SearchBox.tsx');
  check('header search finds meetups: placeholder, matching label and a clear button', search.includes('placeholder="Search meetups (coffee, movie, dinner, BGC...)"') && search.includes('aria-label="Search meetups"') && search.includes('aria-label="Clear search"') && !search.includes('Search a city'));
  check('every board filters by the search and has the no-match message', ['components/home/HomeCity.tsx', 'components/board/MeetupsBoard.tsx', 'components/board/CityBoard.tsx'].every((f) => read(f).includes('searchMeetups(') && read(f).includes('<EmptySearchPanel query={query} />') && read(f).includes('<BoardSearchRow />')) && read('components/board/EmptyBoard.tsx').includes('No open meetups match "{query}" yet'));
  const share = read('components/board/ShareBoardButton.tsx');
  check('share menus and meetup share card use uniform icon-only monochrome channel buttons with SMS, spoken names and tooltips', share.includes('<ShareActions city={city} target={target} />') && !share.includes('BRAND_COLORS') && !share.includes('<span>{CHANNEL_LABELS[ch]}</span>') && share.includes('grid grid-cols-4 gap-2') && share.includes("sms: 'SMS'") && share.includes("aria-label={t('Share on {app}', { app: CHANNEL_LABELS[ch] })}") && share.includes("title={t('Share on {app}', { app: CHANNEL_LABELS[ch] })}"));
  check('FAQ and Safety say the same about chat', read('app/faq/page.tsx').includes('There are no open DMs. Chat only opens for people approved for the same meetup.') && read('app/safety/page.tsx').includes('There are no open DMs. Chat only opens for confirmed guests on the same meetup.') && read('app/safety/page.tsx').includes('masked in meetup pass notes and chat.') && read('app/api/pass/[id]/notes/route.ts').includes("prepublish(b.body, 'pass_note'"));
  const header = read('components/site/SiteHeader.tsx');
  check('header CTA is the quiet white capsule, once (not repeated in the drawer or beside a page\'s own Post button)', (header.match(/btn-header/g) || []).length === 1 && header.includes('<Link href={cta.href} className="btn-header">') && header.includes('const showCta = !(signedIn && ownPost);') && !header.includes('+ Post'));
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
  check('homepage board heading names the active city', read('components/home/HomeCity.tsx').includes('Open meetups in {city}') && home.includes('<HomeCityBoard'));
  check('safety copy names public places, not the Spot Map', !/Spot Map|300 m/.test(read('app/safety/page.tsx')) && read('app/safety/page.tsx').includes('hotel rooms are never allowed'));
  check('privacy copy has no map tiles or location check', !/OpenFreeMap|300 m/.test(read('app/privacy/page.tsx')));
  check('geolocation is switched off', cfg.includes('geolocation=()'));
  const form = read('app/meetups/new/PostMeetupForm.tsx');
  check('post form has the public place input and checkbox', form.includes('Public place or neighborhood') && form.includes('type="checkbox"') && form.includes('PLACE_PLACEHOLDER'));
}

{
  // Friendly copy pass: the open snapshot, the cities intro and phrases that must not come back.
  const snap = read('components/home/CitySnapshot.tsx');
  check('city snapshot: usual neighborhoods, easy ideas, board updates on the real window', ["'Usual neighborhoods'", "'Easy ideas'", "'Board updates'", 'clear automatically once they pass', 'LIMITS.bookingDays'].every((t) => snap.includes(t)) && snap.includes('border-l-2 border-sage-line pl-6') && !/bg-|rounded|shadow/.test(snap.replace(/\/\*[\s\S]*?\*\//g, '')));
  check('city ideas per market', markets.MARKETS.map((m) => m.ideas).join(' | ') === 'Movies, park walks, lunch, and coworking | Lunch, coworking, weekend movies, and casual walks | Market lunches, coworking, movies, and evening walks | Park walks, coffee, lunch, and coworking | Cafe mornings, coworking, night markets, and mountain walks');
  check('footer Board column links to Open meetups', read('components/site/SiteFooter.tsx').includes("{ href: '/meetups', label: 'Open meetups' }") && !read('components/site/SiteFooter.tsx').includes("This week's board"));
  check('city board intro line', read('app/page.tsx').includes("See what's coming up near you."));
  check('hero headline is the approved line', read('components/home/HomeHero.tsx').includes('Small public hangouts. Easy to join.'));
  const src = ['app', 'components'].flatMap((d) => fs.readdirSync(d, { recursive: true }).filter((f) => /\.(tsx|ts)$/.test(f)).map((f) => `${d}/${f}`.replace(/\\/g, '/')));
  const banned = ['Meet people in person', 'Park benches', 'or trust', 'Part:', 'public coffee meetups', 'No meetups posted in your city yet', 'stay masked', 'in person', 'like-minded', 'share open plans', 'spots left', 'open spots', 'open plans'];
  const hits = src.flatMap((f) => banned.filter((b) => read(f).toLowerCase().includes(b.toLowerCase())).map((b) => `${f}: ${b}`));
  check(`no leftover stiff phrases (${hits.join(', ') || 'none'})`, hits.length === 0);
}

for (const f of failures) console.log(`  FAIL ${f}`);
console.log(`brand: ${passed} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
