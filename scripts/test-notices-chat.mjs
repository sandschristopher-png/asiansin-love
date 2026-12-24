// The bell, Updates, live alerts, the group chat and the share menu. Run: node scripts/test-notices-chat.mjs
import fs from 'node:fs';
import { loadLib } from './lib/load-ts.mjs';

const { NOTICE_TYPES, NOTICE_DAYS, noticeAge, noticeHref } = await loadLib('board/notices');
const { chatClosed } = await loadLib('pass/server');
const read = (f) => fs.readFileSync(f, 'utf8');
let passed = 0;
const failures = [];
const check = (name, ok) => (ok ? passed++ : failures.push(name));

// Notices
const union = [...read('lib/board/notify.ts').match(/export type BoardNotifType = ([^;]+);/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
check('every kind the server sends is listed, and the other way round', [...union].sort().join() === [...NOTICE_TYPES].sort().join());
const live = read('components/feedback/LiveAlerts.tsx');
check('every kind has a live banner', NOTICE_TYPES.every((t) => new RegExp(`\\b${t}: '`).test(live)));
check('the bell catches up after a dropped connection', live.includes("status === 'SUBSCRIBED' && void refreshNotices()") && read('components/notifications/NotificationBell.tsx').includes("'visibilitychange'"));
check('notices expire after the booking window', NOTICE_DAYS === 14 && read('app/api/notices/route.ts').includes('noticesSince()') && read('lib/board/me.ts').includes('noticesSince()'));
check('links stay on the site', noticeHref({ link_url: '/pass/1#notes' }) === '/pass/1#notes' && noticeHref({ link_url: '//evil.test' }) === '/me' && noticeHref({ link_url: 'https://evil.test' }) === '/me' && noticeHref({ link_url: null }) === '/me');
const now = Date.parse('2026-12-24T12:00:00Z');
const ages = [['2026-12-24T11:59:40Z', 'Just now'], ['2026-12-24T11:30:00Z', '30 min ago'], ['2026-12-24T09:00:00Z', '3 h ago'], ['2026-12-23T10:00:00Z', 'Yesterday'], ['2026-12-20T10:00:00Z', '4 days ago']];
check('ages read plainly', ages.every(([iso, text]) => noticeAge(iso, now) === text));
const api = read('app/api/notices/route.ts');
check('every notice query is limited to the caller', (api.match(/\.from\('notifications'\)/g) || []).length === (api.match(/\.eq\('user_id', user\.id\)/g) || []).length);
check('bell is for signed-in members', read('components/site/SiteHeader.tsx').includes('{signedIn && <NotificationBell />}'));

const seats = read('app/api/seats/[id]/route.ts');
check('answering a request clears it from the host bell, before the reply', seats.indexOf(".eq('type', 'seat_request').eq('payload->>ref', id)") > seats.indexOf("'decide_seat'") && seats.indexOf(".eq('type', 'seat_request')") < seats.indexOf('after(async') && (read('app/me/MeActions.tsx').match(/refreshNotices\(\)/g) || []).length === 2);
check('opening a pass reads every notice that leads to it', api.includes('[`/pass/${b.pass}`, `/pass/${b.pass}#notes`]') && read('app/pass/[id]/GroupChat.tsx').includes('readPassNotices(passId)'));

// Group chat
const at = Date.parse('2026-12-27T04:00:00Z');
const pass = (over = {}) => ({ kind: 'table', ends_at: '2026-12-27T04:00:00Z', table: { status: 'full' }, ...over });
check('chat is open until the time slot ends, then archived', !chatClosed(pass(), at - 1000) && chatClosed(pass(), at));
check('a cancelled or hidden meetup closes its chat', chatClosed(pass({ table: { status: 'cancelled' } }), at - 1e6) && chatClosed(pass({ table: { status: 'hidden' } }), at - 1e6));
check('an intro pass is not archived', !chatClosed({ kind: 'intro', ends_at: '2026-12-27T04:00:00Z', table: null }, at + 1e9));
const route = read('app/api/pass/[id]/notes/route.ts');
const order = ['prepublish(b.body', 'if (!pass)', 'chatClosed(pass)', "'post_pass_note'"].map((s) => route.indexOf(s));
check('a message is screened, then the roster and the clock are checked, before it is saved', order.every((n, i) => n > 0 && (i === 0 || n > order[i - 1])));
check('blocked pairs do not hear about each other', route.includes("from('never_show_again')"));
check('chat never emails', !route.includes('tableId') && !/EMAIL_TYPES = \[[^\]]*pass_note/.test(read('lib/email/alerts.ts')));
check("messages are read with the member's own session", read('app/pass/[id]/page.tsx').includes("mine.from('pass_notes')"));
const chat = read('app/pass/[id]/GroupChat.tsx');
check('quick status, leave and report are there; plain text only', chat.includes("['On my way', '5 min late']") && chat.includes('<LeaveSeat') && chat.includes('<ReportButton kind="pass_note"') && !/dangerouslySetInnerHTML|<img|<a /.test(chat));
const sql = read('supabase/migrations/20261224_10_chat_and_old_functions.sql');
check('the database repeats the roster and archive rules', sql.includes('is_pass_participant(p_pass, p_sender)') && sql.includes("raise exception 'CHAT_ARCHIVED'"));

const arrivals = read('app/api/pass/[id]/checkin/route.ts');
check('arrivals are counted for people on the pass only, and asked for only while somebody is missing', arrivals.includes('p.user_id === auth.user.id') && !/json\(\{ [^}]*user_id/.test(arrivals) && read('app/pass/[id]/PassView.tsx').includes("p.phase === 'live' && !allIn"));

// Share menu
const share = read('components/board/ShareBoardButton.tsx');
const APPS = [
  "manila: ['messenger', 'viber', 'whatsapp']",
  "'cebu-city': ['messenger', 'viber', 'whatsapp']",
  "'phnom-penh': ['messenger', 'telegram', 'whatsapp']",
  "bangkok: ['line', 'messenger', 'whatsapp']",
  "= ['messenger', 'whatsapp', 'telegram'];",
];
for (const a of APPS) check(`share apps: ${a}`, share.includes(a));

// One address, and an account is only ever closed by the server
check('www and the vercel.app address go to meetin.asia', read('next.config.ts').includes("['www.meetin.asia', 'asiansin-love.vercel.app']") && read('next.config.ts').includes('statusCode: 301'));
const account = read('app/api/account/delete/route.ts');
const steps = ['subscriptions.cancel', 'releaseMeetups(admin', 'admin.auth.admin.deleteUser(user.id)'].map((s) => account.indexOf(s));
check('closing an account: Local Pass, then seats, then the account', steps.every((n, i) => n > 0 && (i === 0 || n > steps[i - 1])) && !account.includes("rpc('delete_user_account')"));

// Cookies, storage and crash reports
const jar = await loadLib('supabase/cookies');
const done = jar.cookieOptions('sb-x-auth-token.0', { httpOnly: false, maxAge: 34560000, sameSite: 'none' });
check('sign-in cookies: HttpOnly and Lax whatever the library asks for', done.httpOnly === true && done.sameSite === 'lax' && done.path === '/' && done.maxAge === 34560000);
check('an unfinished sign-in is forgotten after an hour, a deletion stays one', jar.cookieOptions('sb-x-auth-token-code-verifier', { maxAge: 34560000 }).maxAge === 3600 && jar.cookieOptions('sb-x-auth-token-code-verifier', { maxAge: 0 }).maxAge === 0);
check('Secure in production', read('lib/supabase/cookies.ts').includes("secure: process.env.NODE_ENV === 'production'"));
check('every server client sets cookies through that one place', ['lib/server/clients.ts', 'lib/supabase/server.ts', 'proxy.ts'].every((f) => read(f).includes('cookieOptions(name, options)')));
const LIVE_CLIENT = ['app/join/JoinForm.tsx', 'app/me/MeActions.tsx', 'components/DeleteAccountActions.tsx', 'components/PwaRegister.tsx', 'components/feedback/LiveAlerts.tsx', 'lib/nativeOAuth.ts', 'lib/client/live.ts'];
check('no live page reads the sign-in in the browser', LIVE_CLIENT.every((f) => !read(f).includes('@/lib/supabase/client')));
const privacy = read('app/privacy/page.tsx');
check('the privacy page names each cookie and how long it lasts', ['sb-', 'code-verifier', jar.MEMBER_COOKIE, '400 days', 'after an hour', 'No advertising, analytics or tracking cookies'].every((s) => privacy.includes(s)));
check('crash reports: our own server, no cookies, reporter loaded only when needed', read('lib/client/errors.ts').includes("credentials: 'omit'") && read('instrumentation-client.ts').includes("import('@/lib/client/errors')") && ['app/global-error.tsx', 'pages/500.tsx'].every((f) => read(f).includes('<CrashPage />')) && read('app/error.tsx').includes('retry()'));

console.log(`notices and chat: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log('  FAIL', f);
  process.exit(1);
}
