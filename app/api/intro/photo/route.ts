import { NextResponse } from 'next/server';
import { fail, json, requireMember } from '@/lib/server/api';
import { overLimit } from '@/lib/server/rateLimit';
import { toStoredWebp } from '@/lib/server/introPhoto';

export const runtime = 'nodejs';

const MAX_BYTES = 1024 * 1024;

/** One Intro Card photo: resized in the browser (WebP, or JPEG from Safari), up to 1 MB, always stored as WebP without EXIF, stored privately under the member's folder. */
export async function POST(req: Request) {
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const limited = await overLimit(db, user.id, 'intro_photo');
  if (limited) return limited;

  const form = await req.formData().catch(() => null);
  const file = form?.get('photo');
  if (!(file instanceof File)) return fail('Choose a photo.');
  if (file.size > MAX_BYTES) return fail('That photo is too large.');
  const buf = await toStoredWebp(new Uint8Array(await file.arrayBuffer()));
  if (!buf || buf.length > MAX_BYTES) return fail('That photo could not be processed. Please choose another.');

  const path = `${user.id}/${Date.now().toString(36)}.webp`;
  const { error } = await db.storage.from('intro-photos').upload(path, buf, { contentType: 'image/webp', upsert: false });
  if (error) {
    console.error('[intro photo] upload failed:', error.message);
    return fail('Upload failed. Please try again.', 500);
  }
  return json({ path });
}
