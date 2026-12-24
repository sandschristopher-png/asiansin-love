import { fail, json } from '@/lib/server/api';
import { currentUser, sessionDb } from '@/lib/server/clients';

/** The short-lived pass (at most an hour) the live alerts connection needs. The long-lived sign-in never leaves its cookie. */
export async function GET() {
  const user = await currentUser();
  const db = user && (await sessionDb());
  const session = db && (await db.auth.getSession()).data.session;
  if (!user || !session) return fail('Please sign in.', 401);
  return json({ user: user.id, token: session.access_token, expires: session.expires_at ?? 0 });
}
