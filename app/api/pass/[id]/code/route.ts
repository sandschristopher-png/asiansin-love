import { NextResponse } from 'next/server';
import { fail, isUuid, json, requireMember } from '@/lib/server/api';
import { loadPass } from '@/lib/pass/server';
import { PassSecretMissingError, bucketAt, codeFor, msUntilRotation, passSecret } from '@/lib/pass/token';

/** The caller's rotating 60-second check-in code for this pass. The other participant scans or types it. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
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
