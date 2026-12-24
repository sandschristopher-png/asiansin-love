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
for (const p of ['me', 'members/[city]', 'pass/[id]', 'meetups/[id]', 'meetups/new']) check(`instant loading state: ${p}`, fs.existsSync(`app/${p}/loading.tsx`));
check('city boards keep a real 404', !fs.existsSync('app/cities/[slug]/loading.tsx'));
for (const f of ['tables/route.ts', 'tables/[id]/seat/route.ts', 'tables/[id]/waitlist/route.ts', 'intro/photo/route.ts', 'report/route.ts']) check(`rate limited: ${f}`, read(`app/api/${f}`).includes('await overLimit('));

console.log(`hardening: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log('  FAIL', f);
  process.exit(1);
}
