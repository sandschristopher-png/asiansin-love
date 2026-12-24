import { EMAIL_PREF, offTokenOk } from '@/lib/email/alerts';
import { PALETTE } from '@/lib/palette';
import { isUuid } from '@/lib/server/api';
import { serviceDb } from '@/lib/server/clients';
import { SUPPORT_EMAIL } from '@/lib/support';

export const dynamic = 'force-dynamic';

/**
 * The "Turn off meetup emails" link in every alert. It works without signing in: the signed token names one member and can
 * only flip this one switch. Opening the link changes nothing, because mail scanners open every link; the button does.
 * Mail apps with their own Unsubscribe button send the POST directly (RFC 8058).
 */
function page(title: string, text: string, form = '', status = 200) {
  const c = PALETTE;
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><title>${title} | Meet in Asia</title></head>
<body style="margin:0;background:${c.canvas};color:${c.ink};font-family:'Plus Jakarta Sans',-apple-system,'Segoe UI',Roboto,Arial,sans-serif"><main style="max-width:420px;margin:0 auto;padding:64px 20px">
<p style="margin:0 0 28px;font-size:20px;font-weight:800;letter-spacing:-0.5px"><a href="/" style="color:inherit;text-decoration:none">meet in asia<span style="color:${c.accent}">.</span></a></p>
<h1 style="margin:0 0 10px;font-size:26px;line-height:1.25">${title}</h1><p style="margin:0 0 24px;font-size:16px;line-height:1.55;color:${c.muted}">${text}</p>${form}</main></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } },
  );
}

const button = (label: string, on: boolean) =>
  `<form method="post">${on ? '<input type="hidden" name="on" value="1">' : ''}<button style="background:${PALETTE.mint};color:${PALETTE.ink};border:0;border-radius:999px;padding:14px 24px;font-family:inherit;font-size:16px;font-weight:600;cursor:pointer">${label}</button></form>`;

function member(req: Request): string | null {
  const q = new URL(req.url).searchParams;
  const u = q.get('u');
  return isUuid(u) && offTokenOk(u, q.get('t')) ? u : null;
}

const badLink = () => page('This link does not work', `Open the link from your latest email, or write to ${SUPPORT_EMAIL} and we will turn them off for you.`, '', 400);

export async function GET(req: Request) {
  if (!member(req)) return badLink();
  return page('Turn off meetup emails?', 'You will still see seat requests, approvals and cancellations on My board. Sign-in codes keep working.', button('Turn off emails', false));
}

export async function POST(req: Request) {
  const userId = member(req);
  if (!userId) return badLink();
  const on = (await req.formData().catch(() => null))?.get('on') === '1';
  const db = serviceDb();
  const failed = () => page('Something went wrong', `Please try again, or write to ${SUPPORT_EMAIL}.`, button(on ? 'Turn emails on' : 'Turn off emails', on), 500);
  if (!db) return failed();
  const { data, error } = await db.from('profiles').select('notification_prefs').eq('id', userId).maybeSingle();
  if (error || !data) return failed();
  const prefs = { ...((data.notification_prefs as Record<string, unknown> | null) ?? {}), [EMAIL_PREF]: on };
  const { error: saveError } = await db.from('profiles').update({ notification_prefs: prefs }).eq('id', userId);
  if (saveError) return failed();
  return on
    ? page('Meetup emails are on', 'We will email you about seat requests, approvals, open seats and cancellations.', button('Turn off emails', false))
    : page('Meetup emails are off', 'Check My board for news about your meetups.', button('Turn emails back on', true));
}
