// Audit guards: headers, private caching, push addresses, tap states and rate limits. Run: node scripts/test-hardening.mjs
import fs from 'node:fs';
import { loadLib } from './lib/load-ts.mjs';

const { isPushEndpoint } = await loadLib('pushEndpoint');
const read = (f) => fs.readFileSync(f, 'utf8');
let passed = 0;
const failures = [];
const check = (name, ok) => (ok ? passed++ : failures.push(name));

for (const ok of ['https://fcm.googleapis.com/fcm/send/abc', 'https://web.push.apple.com/Qabc', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://wns2-sg2p.notify.windows.com/w/?token=x']) check(`push address accepted: ${ok}`, isPushEndpoint(ok));
for (const bad of ['http://fcm.googleapis.com/x', 'https://169.254.169.254/latest', 'https://localhost/x', 'https://fcm.googleapis.com.evil.com/x', 'https://evilpush.apple.com/x', 'https://fcm.googleapis.com:8443/x', 'https://a@fcm.googleapis.com/x', '', null, {}]) check(`push address refused: ${JSON.stringify(bad)}`, !isPushEndpoint(bad));

const config = read('next.config.ts');
for (const h of ["frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", 'X-Frame-Options', 'nosniff', 'Referrer-Policy', 'Strict-Transport-Security']) check(`header: ${h}`, config.includes(h));
check('image optimizer takes this Supabase project only', !config.includes('**.supabase.co'));

check('server code runs in Singapore, beside the database', JSON.parse(read('vercel.json')).regions?.join() === 'sin1');

const sw = read('public/sw.js');
check('service worker never stores page data', sw.indexOf("has('_rsc')") > 0 && sw.indexOf("has('_rsc')") < sw.indexOf('event.respondWith('));
check('Supabase client is not in every page', !/^import .*supabase\/client/m.test(read('components/PwaRegister.tsx')) && !read('components/NativeAuthBridge.tsx').includes("'@/lib/nativeOAuth'"));
for (const p of ['me', 'members/[city]', 'pass/[id]', 'meetups/[id]', 'meetups/new', 'join', 'plus']) check(`instant loading state: ${p}`, fs.existsSync(`app/${p}/loading.tsx`));
check('city boards keep a real 404', !fs.existsSync('app/cities/[slug]/loading.tsx') && read('app/cities/[slug]/page.tsx').includes('export const dynamicParams = false;'));

// Public pages are one saved copy for every visitor: nothing in them may read the session or be made per request.
const PUBLIC_PAGES = ['page.tsx', 'cities/page.tsx', 'cities/[slug]/page.tsx', 'meetups/page.tsx'];
for (const f of ['layout.tsx', ...PUBLIC_PAGES]) check(`saved copy, no session: app/${f}`, !/server\/clients|next\/headers|force-dynamic|searchParams/.test(read(`app/${f}`)));
for (const f of PUBLIC_PAGES) check(`remade on its own: app/${f}`, read(`app/${f}`).includes('export const revalidate = 20;'));
check('a saved page never outlives its host photo links', Number(config.match(/expireTime: (\d+)/)?.[1]) + 20 < 3600 && read('lib/board/data.ts').includes('const PHOTO_URL_SECONDS = 60 * 60;'));
for (const f of ['app/api/tables/route.ts', 'app/api/tables/[id]/route.ts', 'app/api/tables/[id]/leave/route.ts', 'app/api/tables/[id]/reschedule/route.ts', 'app/api/seats/[id]/route.ts', 'app/api/intro/route.ts', 'app/api/account/delete/route.ts', 'app/api/report/route.ts', 'app/api/admin/content-reports/route.ts', 'lib/board/fraudBan.ts']) check(`remakes the boards: ${f}`, read(f).includes("revalidateTag('board', { expire: 0 })"));
for (const f of ['tables/route.ts', 'tables/[id]/seat/route.ts', 'tables/[id]/waitlist/route.ts', 'intro/photo/route.ts', 'report/route.ts']) check(`rate limited: ${f}`, read(`app/api/${f}`).includes('await overLimit('));

console.log(`hardening: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log('  FAIL', f);
  process.exit(1);
}
