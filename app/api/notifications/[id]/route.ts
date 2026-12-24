import { NextResponse } from 'next/server';
import { fail, isUuid, json, requireMember } from '@/lib/server/api';
import { sessionDb } from '@/lib/server/clients';
import { signPhotos } from '@/lib/board/data';

const PREVIEW_MAX = 120;

/**
 * What the top banner shows for one of the caller's own notifications: the sender's first name and photo, and the first
 * line of a new note. Read with the member's own session, so row security (their passes, blocks, hidden cards) decides.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return fail('Not found.', 404);
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const db = await sessionDb();
  if (!db) return fail('Not found.', 404);

  const { data: n } = await db.from('notifications').select('type, title, description, actor_id, payload').eq('id', id).eq('user_id', auth.user.id).maybeSingle();
  if (!n) return fail('Not found.', 404);

  const passId = (n.payload as { ref?: unknown } | null)?.ref;
  const [card, note] = await Promise.all([
    n.actor_id ? db.from('intro_cards').select('display_name, photo_url').eq('user_id', n.actor_id).maybeSingle() : null,
    n.type === 'pass_note' && n.actor_id && isUuid(passId)
      ? db.from('pass_notes').select('body').eq('pass_id', passId).eq('sender_id', n.actor_id).order('created_at', { ascending: false }).limit(1).maybeSingle()
      : null,
  ]);
  const name = (card?.data?.display_name as string | undefined)?.split(/\s+/)[0];
  const path = card?.data?.photo_url as string | null | undefined;
  const photo = path ? (await signPhotos([path])).get(path) ?? null : null;
  const body = (note?.data?.body as string | undefined)?.replace(/\s+/g, ' ').slice(0, PREVIEW_MAX);
  return json({ title: body && name ? `New note from ${name}` : n.title, preview: body || n.description, photo });
}
