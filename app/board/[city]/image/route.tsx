import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { getBoard, getCounts } from '@/lib/board/data';
import { fmtDate, plural, seatsLine } from '@/lib/board/format';
import { getMarket, label, type CitySlug } from '@/lib/markets';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const font = (file: string) => readFile(join(process.cwd(), 'assets/fonts', file));

/**
 * Shareable weekly board card (PNG, 1080 x 1350). Public: city name, live counts, the next open table titles with date,
 * slot and code, and meetin.asia/<city>. No member photos, no host names, nothing private.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ city: string }> }) {
  const { city } = await ctx.params;
  const market = getMarket(city);
  if (!market) return new Response('Not found', { status: 404 });

  const [tables, counts, regular, semibold, bold, mono] = await Promise.all([
    getBoard(market.slug as CitySlug, 5),
    getCounts(market.slug as CitySlug),
    font('plus-jakarta-sans-latin-400-normal.woff'),
    font('plus-jakarta-sans-latin-600-normal.woff'),
    font('plus-jakarta-sans-latin-700-normal.woff'),
    font('jetbrains-mono-latin-600-normal.woff'),
  ]);

  const rows = tables.slice(0, 5);
  const today = new Date().toISOString().slice(0, 10);

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#FFFFFF', color: '#222222', fontFamily: 'Jakarta', padding: 72 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 52, height: 52, borderRadius: 8, background: '#3D6D72', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 700 }}>M</div>
            <div style={{ display: 'flex', fontSize: 32, fontWeight: 700 }}>
              Meet <span style={{ color: '#4E878C', margin: '0 10px' }}>in</span> Asia
            </div>
          </div>
          <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 22, color: '#6A6A6A' }}>WEEK OF {fmtDate(today).toUpperCase()}</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 72 }}>
          <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 24, color: '#3D6D72', letterSpacing: 3 }}>{market.country.toUpperCase()} | CITY BOARD</div>
          <div style={{ display: 'flex', fontSize: 96, fontWeight: 700, letterSpacing: -3, marginTop: 12 }}>{market.name}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: 'Mono', fontSize: 30, marginTop: 18 }}>
            <div style={{ width: 14, height: 14, borderRadius: 7, background: '#65B891' }} />
            {plural(counts.tables_open, 'table', 'tables')} open this week | {plural(counts.people_around, 'person', 'people')} around
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 56, border: '2px solid #EBEBEB', borderRadius: 12, overflow: 'hidden' }}>
          {rows.length === 0 && (
            <div style={{ display: 'flex', padding: 40, fontSize: 32, color: '#484848', background: '#F7F7F7' }}>
              The board is open. Be the first table this week.
            </div>
          )}
          {rows.map((t, i) => (
            <div
              key={t.id}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '26px 32px', borderTop: i === 0 ? 'none' : '2px dashed #D4D4D4', background: '#FFFFFF' }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 640 }}>
                <div style={{ display: 'flex', fontSize: 32, fontWeight: 600 }}>{t.title}</div>
                <div style={{ display: 'flex', fontSize: 24, color: '#6A6A6A', marginTop: 6 }}>
                  {t.district} | {label.chip(t.intent_tag)} | {seatsLine(t)}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', fontFamily: 'Mono' }}>
                <div style={{ display: 'flex', fontSize: 26 }}>{fmtDate(t.event_date)}</div>
                <div style={{ display: 'flex', fontSize: 26, color: '#3D6D72', marginTop: 4 }}>
                  {label.slot(t.time_slot).toUpperCase()} {t.code}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', marginTop: 'auto', alignItems: 'center', justifyContent: 'space-between', background: '#F7F7F7', border: '2px solid #EBEBEB', borderRadius: 12, padding: '26px 32px' }}>
          <div style={{ display: 'flex', fontSize: 26, color: '#484848' }}>Public spots | small groups | 18+</div>
          <div style={{ display: 'flex', fontFamily: 'Mono', fontSize: 30, color: '#3D6D72' }}>meetin.asia/{market.slug}</div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
      fonts: [
        { name: 'Jakarta', data: regular, weight: 400, style: 'normal' },
        { name: 'Jakarta', data: semibold, weight: 600, style: 'normal' },
        { name: 'Jakarta', data: bold, weight: 700, style: 'normal' },
        { name: 'Mono', data: mono, weight: 600, style: 'normal' },
      ],
      headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' },
    }
  );
}
