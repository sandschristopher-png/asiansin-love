import { NextResponse } from 'next/server';
import { fail, isUuid, json, requireMember } from '@/lib/server/api';
import { loadPass } from '@/lib/pass/server';
import { CODE_ALPHABET, CODE_LENGTH, PassSecretMissingError, bucketAt, codeFor, msUntilRotation, passSecret } from '@/lib/pass/token';
import { previewFixturesOn } from '@/lib/board/previewFlag';
import { PREVIEW_INTRO_PASS, PREVIEW_TABLE_PASS } from '@/lib/board/previewMember';

/** The caller's rotating 60-second check-in code for this pass. The other participant scans or types it. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  // Local preview only: a random display code so the QR layout can be checked. It is not signed and verifies nothing.
  if (previewFixturesOn() && (id === PREVIEW_TABLE_PASS || id === PREVIEW_INTRO_PASS)) {
    const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
    const code = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
    return json({ code, expires_in_ms: msUntilRotation(Date.now()) });
  }
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const pass = await loadPass(db, id, user.id);
  if (!pass) return fail('Pass not found.', 404);

  let secret: string;
  try {
    secret = passSecret();
  } catch (err) {
    if (err instanceof PassSecretMissingError) return fail('Check-in is not configured yet.', 503);
    throw err;
  }
  const now = Date.now();
  const code = codeFor(secret, id, user.id, bucketAt(now));
  return json({ code, expires_in_ms: msUntilRotation(now) });
}
