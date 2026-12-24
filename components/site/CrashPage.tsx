import { PALETTE } from '@/lib/palette';

/** What a visitor sees when the page frame itself fails. No site styles are loaded at that point, so it carries its own. */
export function CrashPage() {
  const button = { display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 24px', borderRadius: 999, border: `1px solid ${PALETTE.line}`, fontSize: 14, fontWeight: 600, color: PALETTE.ink, textDecoration: 'none', cursor: 'pointer', fontFamily: 'inherit' } as const;
  return (
    <div style={{ minHeight: '100vh', background: PALETTE.canvas, color: PALETTE.ink, fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}>
    <title>Something went wrong | Meet in Asia</title>
    <main style={{ maxWidth: 600, margin: '0 auto', padding: '80px 20px' }}>
      <p style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: '-0.04em' }}>
        meet in asia<span style={{ color: PALETTE.accent }}>.</span>
      </p>
      <h1 style={{ margin: '40px 0 12px', fontSize: 32, lineHeight: 1.12, letterSpacing: '-0.025em' }}>Something went wrong on our side</h1>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: PALETTE.muted }}>Your meetups and seats are safe. Try again, or open the board.</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>
        <button type="button" onClick={() => window.location.reload()} style={{ ...button, background: PALETTE.mint, borderColor: PALETTE.mint }}>Try again</button>
        {/* A full page load on purpose: the app that would handle a client link is what just failed. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/meetups" style={{ ...button, background: PALETTE.card }}>See open meetups</a>
      </div>
    </main>
    </div>
  );
}
