import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { dbError, fail, json, readJson, requireMember } from '@/lib/server/api';
import { refuseText } from '@/lib/server/textPause';
import { prepublish } from '@/lib/safety/prepublish';
import { clientIp, verifyTurnstile } from '@/lib/turnstile';
import { checkBirthYear } from '@/lib/birthYear';
import { CHIPS, LIMITS, isCitySlug, isDistrictOf, validChipList, validLanguages } from '@/lib/markets';

export const runtime = 'nodejs';

interface Body {
  display_name?: unknown;
  city?: unknown;
  district?: unknown;
  status?: unknown;
  visiting_month?: unknown;
  looking_for?: unknown;
  languages?: unknown;
  intro?: unknown;
  photo_url?: unknown;
  is_adult_confirmed?: unknown;
  /** Asked once, when none is stored yet. */
  birth_year?: unknown;
  turnstile?: unknown;
}

/**
 * Create or update the caller's Intro Card. Screened (prepublish 'public'), Turnstile-checked, written with the service
 * role. active_until is never sent: the database sets it on insert and only still_around() can extend it.
 */
export async function POST(req: Request) {
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const b = await readJson<Body>(req);
  if (!b) return fail('Invalid request.');

  const bot = await verifyTurnstile(b.turnstile, clientIp(req.headers));
  if (!bot.ok) return fail(bot.error, 400);

  if (b.is_adult_confirmed !== true) return fail('Confirm you are 18 or older.', 400, { field: 'adult' });
  if (!isCitySlug(b.city)) return fail('Pick Metro Manila, Cebu City, Phnom Penh, or Bangkok.', 400, { field: 'city' });
  if (!isDistrictOf(b.city, b.district)) return fail('Pick a district in your city.', 400, { field: 'district' });
  if (b.status !== 'living_here' && b.status !== 'visiting') return fail('Are you living here or visiting?');
  let visitingMonth: string | null = null;
  if (b.status === 'visiting' && typeof b.visiting_month === 'string' && b.visiting_month) {
    if (!/^\d{4}-\d{2}$/.test(b.visiting_month)) return fail('Pick a month.', 400, { field: 'status' });
    visitingMonth = `${b.visiting_month}-01`;
  }
  if (!validChipList(b.looking_for, LIMITS.lookingForMax)) return fail(`Pick 1 or 2: ${CHIPS.map((c) => c.label).join(', ')}.`, 400, { field: 'looking' });
  if (!validLanguages(b.languages)) return fail('Pick up to 3 languages.', 400, { field: 'languages' });

  const name = prepublish(b.display_name, 'public', { maxLength: LIMITS.displayName });
  if (!name.ok) return refuseText(db, user.id, { surface: 'card_name', raw: b.display_name, error: `Name: ${name.reason}`, field: 'name' });
  const intro = prepublish(b.intro, 'public', { maxLength: LIMITS.intro });
  if (!intro.ok) return refuseText(db, user.id, { surface: 'card_intro', raw: b.intro, error: `Intro: ${intro.reason}`, field: 'intro' });

  let photo: string | null = null;
  if (b.photo_url != null && b.photo_url !== '') {
    if (typeof b.photo_url !== 'string' || !new RegExp(`^${user.id}/[A-Za-z0-9_-]+\\.webp$`).test(b.photo_url)) return fail('Upload the photo again.');
    photo = b.photo_url;
  }

  const row = {
    user_id: user.id,
    display_name: name.text,
    city: b.city,
    district: b.district as string,
    status: b.status,
    visiting_month: b.status === 'visiting' ? visitingMonth : null,
    looking_for: b.looking_for,
    languages: b.languages,
    intro: intro.text,
    photo_url: photo,
    is_adult_confirmed: true,
  };

  const { data: checks, error: checksError } = await db.from('member_checks').select('birth_year').eq('user_id', user.id).maybeSingle();
  if (checksError) {
    console.error('[intro] birth year lookup failed:', checksError.message);
    return fail('Could not save your card. Please try again.', 500);
  }
  if (!checks?.birth_year) {
    const born = checkBirthYear(b.birth_year, new Date());
    if (!born.ok) return fail(born.error, 400, { field: 'birth' });
    const { error: bornError } = await db.rpc('set_birth_year', { p_user: user.id, p_year: born.year });
    if (bornError) {
      const e = dbError(bornError);
      if (e.code === 'UNKNOWN') console.error('[intro] birth year save failed:', bornError.message);
      return fail(e.message, e.code === 'UNKNOWN' ? 500 : 400, { field: 'birth' });
    }
  }

  const { data: existing } = await db.from('intro_cards').select('user_id, photo_url, moderation_status').eq('user_id', user.id).maybeSingle();
  if (existing?.moderation_status === 'hidden') return fail('Your card is under review. Contact support if you think this is a mistake.', 403);

  const { error } = existing
    ? await db.from('intro_cards').update(row).eq('user_id', user.id)
    : await db.from('intro_cards').insert(row);
  if (error) {
    console.error('[intro] save failed:', error.message);
    return fail('Could not save your card. Please try again.', 500);
  }

  // Remove the previous photo file when it was replaced or removed.
  if (existing?.photo_url && existing.photo_url !== photo) {
    await db.storage.from('intro-photos').remove([existing.photo_url]).catch(() => {});
  }
  revalidateTag('board', { expire: 0 });
  return json({ ok: true });
}
