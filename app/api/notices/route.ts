import { NextResponse } from 'next/server';
import { fail, isUuid, json, readJson, requireMember } from '@/lib/server/api';
import { activeChats } from '@/lib/pass/chats';
import { accountBadge } from '@/lib/board/account';
import { NOTICE_LIMIT, NOTICE_TYPES, noticesSince } from '@/lib/board/notices';

/** The caller's own notices from the last two weeks, unread first, how many are unread, and the chats they can open. */
export async function GET() {
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const types = [...NOTICE_TYPES];
  const since = noticesSince();
  const [list, unread, chats, me] = await Promise.all([
    db.from('notifications').select('id, title, description, link_url, is_read, created_at, chat_unread:payload->unread').eq('user_id', user.id).in('type', types).gt('created_at', since).order('is_read').order('created_at', { ascending: false }).limit(NOTICE_LIMIT),
    db.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', user.id).in('type', types).gt('created_at', since).eq('is_read', false),
    activeChats(db, user.id),
    accountBadge(db, user),
  ]);
  if (list.error || unread.error) return fail('Could not load your updates.', 500);
  return json({ notices: list.data ?? [], unread: unread.count ?? 0, chats, me });
}

/** Mark as read: { ids }, { all: true }, { pass: passId } when that pass is on screen, or { chat: passId } when its chat is. */
export async function POST(req: Request) {
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const b = await readJson<{ ids?: unknown; all?: unknown; pass?: unknown; chat?: unknown }>(req);
  const ids = Array.isArray(b?.ids) ? b.ids.filter(isUuid).slice(0, 50) : [];
  let q = db.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false).in('type', [...NOTICE_TYPES]);
  if (isUuid(b?.pass)) q = q.eq('link_url', `/pass/${b.pass}`);
  else if (isUuid(b?.chat)) q = q.eq('link_url', `/pass/${b.chat}#notes`);
  else if (ids.length) q = q.in('id', ids);
  else if (b?.all !== true) return fail('Invalid request.');
  const { error } = await q;
  return error ? fail('Could not update.', 500) : json({ ok: true });
}

/** Dismiss one notice. It is removed for good; the meetup, request or chat it was about is not touched. */
export async function DELETE(req: Request) {
  const auth = await requireMember();
  if (auth instanceof NextResponse) return auth;
  const { user, db } = auth;
  const b = await readJson<{ id?: unknown }>(req);
  if (!isUuid(b?.id)) return fail('Invalid request.');
  const { error } = await db.from('notifications').delete().eq('id', b.id).eq('user_id', user.id).in('type', [...NOTICE_TYPES]);
  return error ? fail('Could not dismiss.', 500) : json({ ok: true });
}
