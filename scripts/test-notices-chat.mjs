// The bell, Updates, live alerts, the group chat and the share menu. Run: node scripts/test-notices-chat.mjs
import { loadLib } from './lib/load-ts.mjs';
import { readSource } from './lib/read-source.mjs';

const { NOTICE_TYPES, NOTICE_DAYS, noticeAge, noticeHref } = await loadLib('board/notices');
const { chatClosed } = await loadLib('pass/server');
const read = readSource;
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
check('opening a pass reads its notices; chat messages stay unread until the chat itself is open', api.includes("q.eq('link_url', `/pass/${b.pass}`)") && api.includes("q.eq('link_url', `/pass/${b.chat}#notes`)") && read('app/pass/[id]/PassView.tsx').includes("readPassNotices('pass', passId)") && read('components/chat/ChatDrawer.tsx').includes("readPassNotices('chat', passId)"));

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
check("messages are read with the member's own session", read('lib/pass/thread.ts').includes("mine.from('pass_notes')"));
const chat = read('components/chat/ChatDrawer.tsx');
check('quick status, leave and report are there; plain text only', chat.includes("['On my way', '5 min late']") && read('app/pass/[id]/PassView.tsx').includes('<LeaveSeat') && /<ReportButton kind="pass_note"[^>]* iconOnly/.test(chat) && !/dangerouslySetInnerHTML|<img|<a /.test(chat));
const { chatPassId } = await loadLib('board/notices');
const { chatUnread } = await loadLib('client/chat');
const P = '7e57a55a-0000-4000-8000-000000000001';
const n = (link_url, is_read, chat_unread) => ({ id: 'x', title: '', description: null, link_url, is_read, created_at: '', chat_unread });
check('only a chat notice opens a chat', chatPassId(`/pass/${P}#notes`) === P && [`/pass/${P}`, '/me#requests', `//evil.test/pass/${P}#notes`, null].every((l) => chatPassId(l) === null));
check('the badge counts waiting messages in that chat only', chatUnread([n(`/pass/${P}#notes`, false, 4), n(`/pass/${P}`, false), n('/me', false), n(`/pass/${P}#notes`, true, 9)], P) === 4 && chatUnread([n(`/pass/${P}#notes`, false, null)], P) === 1 && chatUnread([], P) === 0);
const passUi = read('app/pass/[id]/PassView.tsx');
check('the chat is a drawer for the whole site, never part of the page', read('app/layout.tsx').includes('<ChatHost />') && !passUi.includes('id="notes"') && [passUi, read('app/me/page.tsx'), read('app/meetups/[id]/SeatButton.tsx')].every((f) => f.includes('<ChatButton passId=')) && !/href=\{`[^`]*#notes/.test(passUi + read('app/meetups/[id]/SeatButton.tsx') + read('components/board/SeatChanges.tsx')));
check('the thread is for people on the pass only', read('app/api/pass/[id]/chat/route.ts').includes('requireMember()') && read('lib/pass/thread.ts').includes('loadPass(db, id, userId)'));
const drop = read('app/api/notifications/[id]/route.ts');
check('a message is previewed only for a meetup you still have a seat at', drop.includes('loadPass(auth.db, passId, auth.user.id)') && drop.includes('pass?.table && body ?') && drop.includes('{ quiet: true }') && live.includes('else if (more?.chat && more.preview && openChatId() === null) showChatPreview('));
const pill = read('components/chat/ChatPill.tsx');
const chats = read('lib/pass/chats.ts');
check('an open chat gets the message itself, no preview', live.includes('if (onScreen()) return chatArrived();') && live.includes('if (onScreen()) chatArrived();'));
check('the pill is there only with an active confirmed meetup', read('components/chat/ChatHost.tsx').includes('{chats.length > 0 && <ChatPill') && chats.includes(".eq('table_passes.kind', 'table')") && chats.includes(".gt('table_passes.ends_at'") && chats.includes("['open', 'full']") && chats.includes(".eq('user_id', userId)"));
check('the pill bubbles in and shows a message for 4 seconds', pill.includes('[0.34, 1.56, 0.64, 1]') && pill.includes('initial={{ scale: 0.85, opacity: 0 }}') && read('lib/client/chat.ts').includes('PREVIEW_MS = 4000'));
const { groupMessages, shortTimes } = await loadLib('pass/thread');
const at2 = (sender_id, created_at) => ({ sender_id, created_at });
const runs = groupMessages([at2('b', '2026-12-24T15:50:00Z'), at2('b', '2026-12-24T15:52:00Z'), at2('b', '2026-12-24T16:05:00Z'), at2('c', '2026-12-24T16:06:00Z'), at2('b', '2026-12-24T16:07:00Z'), at2('b', '2026-12-24T17:07:00Z')], 'Asia/Manila');
check('chat: name once per run, date once per local day, time at the end of a run', runs.map((r) => +r.first).join('') === '101110' && runs.map((r) => r.day).join() === '24 Dec,,25 Dec,,,' && runs.map((r) => r.time).join() === ',11:52 PM,12:05 AM,12:06 AM,12:07 AM,1:07 AM');
check('chat: short times', shortTimes('12 PM to 5 PM') === '12 to 5 PM' && shortTimes('8 AM to 12 PM') === '8 AM to 12 PM');
check('on a pass page the pill only speaks up for another meetup', pill.includes('chats.some((c) => c.id === here) ? chats.filter((c) => c.id !== here && chatUnread(notices, c.id) > 0) : chats'));
const chime = read('lib/client/chime.ts');
const store = read('lib/client/chat.ts');
check('a soft chime: 150 ms, 25%, every 4 seconds at most, no sound file, can be muted', ['LENGTH_S = 0.15', 'VOLUME = 0.25', 'COOLDOWN_MS = 4000', 'createOscillator()', "'mia_chat_muted'"].every((x) => chime.includes(x)) && !/\.mp3|new Audio\(/.test(chime) && chat.includes('aria-label="Mute message sound"'));
check('the chime is only for a message while no chat is open', (store.match(/playChime\(\)/g) || []).length === 1 && store.indexOf('playChime()') > store.indexOf('function showChatPreview') && !chat.includes('playChime') && live.includes('openChatId() === null) showChatPreview('));
check('a light tap on opening and on Send, never on a message coming in', chime.includes('navigator.vibrate?.(10)') && store.includes('if (openPass === null) tapFeedback();') && (chat.match(/tapFeedback\(\)/g) || []).length === 1 && !live.includes('tapFeedback'));
check('chat adds nothing to the header', !/chat/i.test(read('components/site/SiteHeader.tsx')));
const sql = read('supabase/migrations/20261224_10_chat_and_old_functions.sql');
check('the database repeats the roster and archive rules', sql.includes('is_pass_participant(p_pass, p_sender)') && sql.includes("raise exception 'CHAT_ARCHIVED'"));

const arrivals = read('app/api/pass/[id]/checkin/route.ts');
check('arrivals are counted for people on the pass only, and asked for only while somebody is missing', arrivals.includes('p.user_id === auth.user.id') && !/json\(\{ [^}]*user_id/.test(arrivals) && read('app/pass/[id]/PassView.tsx').includes("p.phase === 'live' && !allIn"));

// Share menu
const share = read('components/board/ShareBoardButton.tsx');
const APPS = [
  "manila: ['messenger', 'viber', 'whatsapp', 'sms']",
  "'cebu-city': ['messenger', 'viber', 'whatsapp', 'sms']",
  "'phnom-penh': ['telegram', 'messenger', 'whatsapp', 'sms']",
  "bangkok: ['line', 'messenger', 'whatsapp', 'sms']",
  "'chiang-mai': ['line', 'messenger', 'whatsapp', 'sms']",
  "= ['messenger', 'whatsapp', 'telegram', 'sms'];",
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
const LIVE_CLIENT = ['app/join/JoinForm.tsx', 'app/me/MeActions.tsx', 'components/DeleteAccountActions.tsx', 'components/PwaRegister.tsx', 'components/feedback/LiveAlerts.tsx', 'components/chat/ChatDrawer.tsx', 'components/chat/ChatPill.tsx', 'lib/client/chat.ts', 'lib/nativeOAuth.ts', 'lib/client/live.ts'];
check('no live page reads the sign-in in the browser', LIVE_CLIENT.every((f) => !read(f).includes('@/lib/supabase/client')));
const privacy = read('app/privacy/page.tsx');
check('the privacy page names each cookie and how long it lasts', ['sb-', 'code-verifier', jar.MEMBER_COOKIE, 'mia_lang', 'Lasts one', '400 days', 'after an hour', 'No advertising, analytics or tracking cookies'].every((s) => privacy.includes(s)));
check('crash reports: our own server, no cookies, reporter loaded only when needed', read('lib/client/errors.ts').includes("credentials: 'omit'") && read('instrumentation-client.ts').includes("import('@/lib/client/errors')") && ['app/global-error.tsx', 'pages/500.tsx'].every((f) => read(f).includes('<CrashPage />')) && read('app/error.tsx').includes('retry()'));

console.log(`notices and chat: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log('  FAIL', f);
  process.exit(1);
}
