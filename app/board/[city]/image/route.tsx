import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { getBoard, getCounts } from '@/lib/board/data';
import { fmtDate, plural, seatsLine } from '@/lib/board/format';
import { getMarket, label, type CitySlug } from '@/lib/markets';
import { PALETTE } from '@/lib/palette';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const font = (file: string) => readFile(join(process.cwd(), 'assets/fonts', file));

/**
 * Shareable weekly board card (PNG, 1080 x 1350). Public: city name, live counts, the next meetup titles with date,
 * slot and code, and meetin.asia/<city>. No member photos, no host names, nothing private.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ city: string }> }) {
  const { city } = await ctx.params;
  const market = getMarket(city);
  if (!market) return new Response('Not found', { status: 404 });

  const [tables, counts, regular, semibold, mono, wordmark] = await Promise.all([
    getBoard(market.slug as CitySlug, 5),
    getCounts(market.slug as CitySlug),
    font('plus-jakarta-sans-latin-400-normal.woff'),
    font('plus-jakarta-sans-latin-600-normal.woff'),
    font('jetbrains-mono-latin-600-normal.woff'),
    font('plus-jakarta-sans-latin-800-normal.woff'),
  ]);

  const rows = tables.slice(0, 5);
  const today = new Date().toISOString().slice(0, 10);

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: PALETTE.canvas, color: PALETTE.ink, fontFamily: 'Body', padding: 72 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', fontFamily: 'Wordmark', fontSize: 40, fontWeight: 800, letterSpacing: -1.4, color: PALETTE.ink }}>
            meet in asia<span style={{ color: PALETTE.accent }}>.</span>
          </div>
          <div style={{ display: 'flex', fontSize: 24, fontWeight: 600, color: PALETTE.muted }}>Week of {fmtDate(today)}</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 72 }}>
          <div style={{ display: 'flex', fontSize: 28, fontWeight: 600, color: PALETTE.accent }}>This week&apos;s board</div>
          <div style={{ display: 'flex', fontSize: 96, fontWeight: 600, letterSpacing: -2.5, marginTop: 12 }}>{market.name}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 30, marginTop: 18 }}>
            <div style={{ width: 14, height: 14, borderRadius: 7, background: PALETTE.accent }} />
            {counts.tables_open > 0 ? `${plural(counts.tables_open, 'meetup', 'meetups')} open this week` : 'Free public meetups, open to everyone 18+'}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 56, border: `2px solid ${PALETTE.line}`, borderRadius: 8, overflow: 'hidden' }}>
          {rows.length === 0 && (
            <div style={{ display: 'flex', padding: 40, fontSize: 32, color: PALETTE.muted, background: PALETTE.canvas }}>
              The board is open. Be the first meetup this week.
            </div>
          )}
          {rows.map((t, i) => (
            <div
              key={t.id}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '26px 32px', borderTop: i === 0 ? 'none' : `2px dashed ${PALETTE.line}`, background: PALETTE.card }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 640 }}>
                <div style={{ display: 'flex', fontSize: 32, fontWeight: 600 }}>{t.title}</div>
                <div style={{ display: 'flex', fontSize: 24, color: PALETTE.muted, marginTop: 6 }}>
                  {t.place} | {label.chip(t.intent_tag)} | {seatsLine(t)}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <div style={{ display: 'flex', fontSize: 26, fontWeight: 600 }}>{fmtDate(t.event_date)}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 24, color: PALETTE.muted, marginTop: 4 }}>
                  {label.slot(t.time_slot)}
                  <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 24, color: PALETTE.accent }}>{t.code}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', marginTop: 'auto', alignItems: 'center', justifyContent: 'space-between', background: PALETTE.canvas, border: `2px solid ${PALETTE.line}`, borderRadius: 8, padding: '26px 32px' }}>
          <div style={{ display: 'flex', fontSize: 26, color: PALETTE.muted }}>Public places | small groups | 18+</div>
          <div style={{ display: 'flex', fontSize: 30, fontWeight: 600, color: PALETTE.accent }}>meetin.asia/{market.slug}</div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
      fonts: [
        { name: 'Body', data: regular, weight: 400, style: 'normal' },
        { name: 'Body', data: semibold, weight: 600, style: 'normal' },
        { name: 'Mono', data: mono, weight: 600, style: 'normal' },
        { name: 'Wordmark', data: wordmark, weight: 800, style: 'normal' },
      ],
      headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' },
    }
  );
}
