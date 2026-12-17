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
  check('no gradients in globals.css', !/(linear|radial|conic)-gradient\(/.test(css));
  const shadows = [...css.matchAll(/box-shadow:\s*([^;]+);/g)].map((m) => m[1].trim());
  check('no box-shadow other than none', shadows.every((v) => v.startsWith('none')));
  check('primary buttons are Blue Slate', /\.btn-primary \{\s*background: var\(--accent-strong\);/.test(css));
  check('canvas is the body background', read('app/layout.tsx').includes('bg-canvas'));
}

// --- Wordmark: text only, one colour, its own font ------------------------------------------------------------------------
{
  const wm = read('components/site/Wordmark.tsx');
  check('wordmark has no M badge', !/>\s*M\s*</.test(wm) && !wm.includes('bg-accent-strong'));
  check('wordmark is one colour (no "in" highlight span)', !/<span[^>]*text-accent[^-][^>]*>\s*in\s*<\/span>/.test(wm) && wm.includes('>Meet in Asia</span>'));
  check('wordmark uses the wordmark font', wm.includes('font-wordmark') && wm.includes('text-accent-strong'));
  const layout = read('app/layout.tsx');
  const og = read('app/board/[city]/image/route.tsx');
  check('wordmark font is Space Grotesk', layout.includes('Space_Grotesk') && layout.includes('--font-wordmark-face'));
  check('body font is DM Sans (variable)', layout.includes('DM_Sans(') && layout.includes('--font-dm-sans') && layout.includes("weight: 'variable'"));
  check('Plus Jakarta Sans is gone from the live site', !layout.includes('Plus_Jakarta') && !read('app/globals.css').includes('--font-jakarta') && !og.includes('jakarta'));
  check('share image uses DM Sans', og.includes("font('dm-sans-latin-400-normal.woff')") && fs.existsSync('assets/fonts/dm-sans-latin-700-normal.woff'));
  check('not the NoRoosters pairing (no Bricolage Grotesque)', !layout.includes('Bricolage'));
  check('share image wordmark has no M badge', !/>\s*M\s*<\/div>/.test(og) && og.includes("fontFamily: 'Wordmark'"));
}

// --- Live UI: no shadows, gradients, dark variants, round pills; copy rules ----------------------------------------------
{
  const offenders = (re) => LIVE.filter((f) => re.test(read(f)));
  const list = (a) => (a.length ? `: ${a.join(', ')}` : '');
  const shadow = offenders(/(?<![\w-])shadow-(?:2xs|xs|sm|md|lg|xl|2xl|inner|\[)/);
  check(`no shadow utilities${list(shadow)}`, shadow.length === 0);
  const grad = offenders(/bg-gradient-|(?:linear|radial|conic)-gradient\(/);
  check(`no gradients${list(grad)}`, grad.length === 0);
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
  check('hero search placeholder fits a phone', read('app/page.tsx').includes('placeholder="Search a city"'));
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
