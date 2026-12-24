import { NextResponse } from 'next/server';
import { fail, isUuid, json, requireMember } from '@/lib/server/api';
import { previewFixturesOn } from '@/lib/board/previewFlag';
import { PREVIEW_VIEWER } from '@/lib/board/previewMember';
import { loadThread } from '@/lib/pass/thread';

/** The chat drawer's thread, for people on the pass only. Anyone else gets the same answer as for a pass that does not exist. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = previewFixturesOn() ? { user: PREVIEW_VIEWER } : await requireMember();
  if (auth instanceof NextResponse) return auth;
  try {
    const thread = await loadThread(id, auth.user.id);
    return thread ? json(thread) : fail('Not found.', 404);
  } catch (err) {
    console.warn('[pass chat] load failed:', err);
    return fail('Could not load the chat.', 500);
  }
}
