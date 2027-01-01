import { normalizeEmail } from '@/lib/authCode';
import { cityAlertOffTokenOk } from '@/lib/email/cityAlerts';
import { cityName, isCitySlug, isDistrictOf, type CitySlug } from '@/lib/markets';
import { PALETTE } from '@/lib/palette';
import { serviceDb } from '@/lib/server/clients';
import { SUPPORT_EMAIL } from '@/lib/support';

export const dynamic = 'force-dynamic';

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

function target(req: Request): { city: CitySlug; email: string; district: string | null } | null {
  const q = new URL(req.url).searchParams;
  const city = q.get('c');
  const email = normalizeEmail(q.get('e'));
  const rawDistrict = q.get('d');
  const district = rawDistrict ? rawDistrict.trim() : null;
  const token = q.get('t');
  if (!isCitySlug(city) || !email) return null;
  if (district && !isDistrictOf(city, district)) return null;
  if (!cityAlertOffTokenOk(city, email, token, undefined, district)) return null;
  return { city, email, district };
}

const badLink = () => page('This link does not work', `Open the link from your latest email, or write to ${SUPPORT_EMAIL} and we will turn alerts off for you.`, '', 400);

export async function GET(req: Request) {
  const t = target(req);
  if (!t) return badLink();
  const label = t.district ? `${t.district}, ${cityName(t.city)}` : cityName(t.city);
  return page(`Turn off ${label} alerts?`, `We will stop emailing you when new meetups are posted in ${label}.`, button('Turn off alerts', false));
}

export async function POST(req: Request) {
  const t = target(req);
  if (!t) return badLink();
  const label = t.district ? `${t.district}, ${cityName(t.city)}` : cityName(t.city);
  const on = (await req.formData().catch(() => null))?.get('on') === '1';
  const db = serviceDb();
  const failed = () => page('Something went wrong', `Please try again, or write to ${SUPPORT_EMAIL}.`, button(on ? 'Turn alerts on' : 'Turn off alerts', on), 500);
  if (!db) return failed();
  let q = db.from('city_alerts').update({ active: on }).eq('city', t.city).eq('email', t.email);
  q = t.district ? q.eq('district', t.district) : q.is('district', null);
  const { error } = await q;
  if (error) return failed();
  return on
    ? page(`${label} alerts are on`, `We will email you when a new meetup is posted in ${label}.`, button('Turn off alerts', false))
    : page(`${label} alerts are off`, `You will not receive new meetup emails for ${label}.`, button('Turn alerts back on', true));
}
