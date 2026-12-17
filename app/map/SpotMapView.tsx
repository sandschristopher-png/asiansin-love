'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import type { BoardTable, Spot } from '@/lib/board/types';
import { fmtDate, seatsLine, slotTimes } from '@/lib/board/format';
import { MARKETS, SPOT_KIND_INFO, label, spotKindLabel, type CitySlug, type SpotKind } from '@/lib/markets';
import type { SpotPin } from '@/components/map/SpotMapCanvas';

const SpotMapCanvas = dynamic(() => import('@/components/map/SpotMapCanvas'), {
  ssr: false,
  loading: () => <div className="absolute inset-0 bg-mist" />,
});


/** Split view: spot list (with any live tables there) beside the map. Only public venues are listed. */
export function SpotMapView({ spots, tables, initialCity, initialSpot }: { spots: Spot[]; tables: BoardTable[]; initialCity: CitySlug; initialSpot: string | null }) {
  const [city, setCity] = useState<CitySlug>(initialCity);
  const [selected, setSelected] = useState<string | null>(initialSpot);
  const market = MARKETS.find((m) => m.slug === city) ?? MARKETS[0];

  const citySpots = useMemo(() => spots.filter((s) => s.city === city), [spots, city]);
  const tablesBySpot = useMemo(() => {
    const m = new Map<string, BoardTable[]>();
    for (const t of tables) m.set(t.spot_id, [...(m.get(t.spot_id) ?? []), t]);
    return m;
  }, [tables]);
  const pins: SpotPin[] = useMemo(
    () => citySpots.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, label: s.name, codes: (tablesBySpot.get(s.id) ?? []).map((t) => t.code) })),
    [citySpots, tablesBySpot]
  );
  const sel = citySpots.find((s) => s.id === selected) ?? null;
  const center: readonly [number, number] = sel ? [sel.lat, sel.lng] : market.center;
  const ordered = useMemo(
    () => [...citySpots].sort((a, b) => (tablesBySpot.get(b.id)?.length ?? 0) - (tablesBySpot.get(a.id)?.length ?? 0) || a.name.localeCompare(b.name)),
    [citySpots, tablesBySpot]
  );

  return (
    <div className="grid border-b border-hairline md:h-[calc(100vh-64px)] md:min-h-[560px] md:grid-cols-[380px_1fr]">
      <div className="order-2 flex min-h-0 flex-col border-hairline md:order-1 md:border-r">
        <div className="border-b border-hairline bg-mist px-4 py-3">
          <div className="flex gap-2 overflow-x-auto" role="tablist" aria-label="City">
            {MARKETS.map((m) => (
              <button
                key={m.slug}
                type="button"
                role="tab"
                aria-selected={city === m.slug}
                className="chip"
                data-active={city === m.slug}
                onClick={() => {
                  setCity(m.slug as CitySlug);
                  setSelected(null);
                }}
              >
                {m.name}
              </button>
            ))}
          </div>
        </div>
        <ul className="min-h-0 flex-1 divide-y divide-hairline overflow-y-auto">
          {ordered.map((s) => {
            const here = tablesBySpot.get(s.id) ?? [];
            const active = s.id === selected;
            return (
              <li key={s.id} className={active ? 'bg-accent-tint' : ''}>
                <button type="button" className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-mist" aria-pressed={active} onClick={() => setSelected(s.id)}>
                  <MapPin aria-hidden className="mt-0.5 h-4 w-4 flex-none text-accent" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{s.name}</span>
                    <span className="block text-xs text-muted">
                      {spotKindLabel(s.kind)} | {s.district}
                    </span>
                    {active && SPOT_KIND_INFO[s.kind as SpotKind] && <span className="mt-0.5 block text-xs text-ink-soft">{SPOT_KIND_INFO[s.kind as SpotKind].detail}</span>}
                  </span>
                  {here.length > 0 && <span className="mono tag tag-accent">{here.length === 1 ? here[0].code : `${here.length} tables`}</span>}
                </button>
                {active && here.length > 0 && (
                  <ul className="space-y-2 px-4 pb-4">
                    {here.map((t) => (
                      <li key={t.id}>
                        <Link href={`/tables/${t.id}`} className="card block p-3 hover:border-accent">
                          <span className="block text-sm font-semibold text-ink">{t.title}</span>
                          <span className="mono mt-1 block text-xs text-ink-soft">
                            {t.code} | {fmtDate(t.event_date)} | {slotTimes(t.time_slot)}
                          </span>
                          <span className="mt-1 block text-xs text-muted">
                            {label.chip(t.intent_tag)} | {seatsLine(t)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
          {ordered.length === 0 && (
            <li className="p-4">
              <div className="card motion-fade flex items-start gap-3 p-5">
                <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-[6px] bg-accent-tint text-accent-strong" aria-hidden>
                  <MapPin className="h-4 w-4" />
                </span>
                <div className="space-y-1">
                  <p className="text-[15px] font-semibold text-ink">No listed spots in {market.name} yet.</p>
                  <p className="text-sm leading-relaxed text-ink-soft">
                    Public cafes, parks and restaurants show up here once they are listed. Try another city above.
                  </p>
                </div>
              </div>
            </li>
          )}
        </ul>
      </div>
      <div className="relative order-1 h-[52vh] min-h-[320px] md:order-2 md:h-auto">
        <SpotMapCanvas pins={pins} selectedId={selected} onSelect={setSelected} center={center} zoom={sel ? 15 : 13} />
      </div>
    </div>
  );
}
