import { json, readJson } from '@/lib/server/api';

/** Links and addresses can carry sign-in codes and names, so queries, emails and long tokens are cut before logging. */
const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.slice(0, max).replace(/\?[^\s:)]*/g, '').replace(/[^\s@]+@[^\s@]+/g, '[email]').replace(/[A-Za-z0-9_-]{40,}/g, '[token]').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ') : undefined;

/** Flood guard per server instance: past this, errors are dropped, not queued. */
let windowStart = 0;
let count = 0;

/** Browser crashes, written to the server log (Vercel, Logs, search for [client-error]). Always answers 200. */
export async function POST(req: Request) {
  const now = Date.now();
  if (now - windowStart > 60_000) [windowStart, count] = [now, 0];
  if (++count > 30 || Number(req.headers.get('content-length') ?? 0) > 4000) return json({ ok: true });
  const b = await readJson<Record<string, unknown>>(req);
  if (typeof b?.message === 'string') console.error('[client-error]', JSON.stringify({ where: clean(b.where, 20), path: clean(b.path, 120), message: clean(b.message, 300), digest: clean(b.digest, 40), stack: clean(b.stack, 1500) }));
  return json({ ok: true });
}
