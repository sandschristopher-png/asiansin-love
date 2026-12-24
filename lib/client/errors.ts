/**
 * Sends a crash to our own server log (app/api/client-error): the message, the page path and the first lines of the stack.
 * No cookies, no member id, nothing typed, no outside service. At most three per page load, each error once.
 */
const sent = new Set<string>();

export function reportError(error: unknown, where: string): void {
  try {
    const e = error instanceof Error ? error : new Error(String(error));
    const key = `${e.name}:${e.message}`;
    if (sent.size >= 3 || sent.has(key)) return;
    sent.add(key);
    const body = JSON.stringify({ where, message: key.slice(0, 300), stack: (e.stack ?? '').slice(0, 1500), digest: (error as { digest?: string })?.digest, path: window.location.pathname });
    void fetch('/api/client-error', { method: 'POST', keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body }).catch(() => {});
  } catch {
    // Reporting must never cause a second error.
  }
}
