/** Listens for crashes from the first moment. The reporter itself is downloaded only if something breaks. */
const send = (error: unknown, where: string) => void import('@/lib/client/errors').then((m) => m.reportError(error, where)).catch(() => {});

// An event without an error object is a script from an extension or another site: nothing we could fix.
window.addEventListener('error', (e) => e.error && send(e.error, 'window'));
// Requests that were cancelled or timed out are normal on a weak connection.
window.addEventListener('unhandledrejection', (e) => e.reason instanceof Error && !/^(Abort|Timeout)Error$/.test(e.reason.name) && send(e.reason, 'promise'));
