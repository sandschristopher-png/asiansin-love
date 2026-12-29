import { tNow } from '@/lib/i18n/siteClient';

const REQUEST_TIMEOUT_MS = 20_000;

/** Browser helper for the board API routes: JSON in, `{ ok, data | error }` out. Never throws or hangs indefinitely. */
export async function postJson<T = Record<string, unknown>>(
  url: string,
  body?: unknown,
  method: 'POST' | 'DELETE' = 'POST',
): Promise<{ ok: true; data: T } | { ok: false; error: string; code?: string; field?: string; status: number }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctrl.signal,
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string; code?: string; field?: string };
    if (!res.ok) {
      return {
        ok: false,
        // The server answers in English. Here it becomes the visitor's language, or stays as it is.
        error: tNow(data.error || 'Something went wrong. Please try again.'),
        code: data.code,
        // The form field the message is about, so the form can point at it.
        field: data.field,
        status: res.status,
      };
    }
    return { ok: true, data };
  } catch (err) {
    const timedOut = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      error: tNow(timedOut ? 'Request timed out. Check your connection and try again.' : 'You seem to be offline. Please try again.'),
      status: 0,
    };
  } finally {
    clearTimeout(timer);
  }
}
