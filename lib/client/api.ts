/** Browser helper for the board API routes: JSON in, `{ ok, data | error }` out. Never throws. */
export async function postJson<T = Record<string, unknown>>(
  url: string,
  body?: unknown,
  method: 'POST' | 'DELETE' = 'POST'
): Promise<{ ok: true; data: T } | { ok: false; error: string; code?: string; status: number }> {
  try {
    const res = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string; code?: string };
    if (!res.ok) return { ok: false, error: data.error || 'Something went wrong. Please try again.', code: data.code, status: res.status };
    return { ok: true, data };
  } catch {
    return { ok: false, error: 'You seem to be offline. Please try again.', status: 0 };
  }
}
