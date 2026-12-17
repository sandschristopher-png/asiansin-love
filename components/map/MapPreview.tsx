import type { Spot, BoardTable } from '@/lib/board/types';

/**
 * Static, flat Spot Map preview (no tiles, no script): public spots and live table pins projected into a squared panel.
 * The interactive map lives on /map.
 */
export function MapPreview({ spots, tables, title }: { spots: Spot[]; tables: BoardTable[]; title: string }) {
  const W = 640;
  const H = 440;
  const pts = [...spots.map((s) => [s.lat, s.lng]), ...tables.map((t) => [t.lat, t.lng])];
  const lats = pts.map((p) => p[0]);
  const lngs = pts.map((p) => p[1]);
  const minLat = lats.length ? Math.min(...lats) : 0;
  const maxLat = lats.length ? Math.max(...lats) : 1;
  const minLng = lngs.length ? Math.min(...lngs) : 0;
  const maxLng = lngs.length ? Math.max(...lngs) : 1;
  const padX = 70;
  const padY = 60;
  const sx = (lng: number) => padX + ((lng - minLng) / Math.max(1e-6, maxLng - minLng)) * (W - padX * 2);
  const sy = (lat: number) => H - padY - ((lat - minLat) / Math.max(1e-6, maxLat - minLat)) * (H - padY * 2);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} className="block h-auto w-full">
      <rect width={W} height={H} fill="#EEF5F5" />
      {/* Flat street grid */}
      {[80, 170, 260, 350].map((y) => (
        <rect key={`h${y}`} x={0} y={y} width={W} height={6} fill="#FFFFFF" />
      ))}
      {[110, 250, 390, 530].map((x) => (
        <rect key={`v${x}`} x={x} y={0} width={6} height={H} fill="#FFFFFF" />
      ))}
      <rect x={0} y={H - 46} width={W} height={46} fill="#D3E4E5" />
      <rect x={300} y={110} width={120} height={70} rx={6} fill="#DCEFE5" />
      {spots.map((s) => (
        <g key={s.id} transform={`translate(${sx(s.lng)}, ${sy(s.lat)})`}>
          <rect x={-9} y={-9} width={18} height={18} rx={6} fill="#4E878C" stroke="#FFFFFF" strokeWidth={3} />
        </g>
      ))}
      {tables.slice(0, 4).map((t, i, list) => {
        // Nudge a label up when an earlier one sits close by, so codes never overlap.
        const x = sx(t.lng) + 12;
        let y = sy(t.lat) - 26;
        for (const prev of list.slice(0, i)) {
          if (Math.abs(sx(prev.lng) + 12 - x) < 70 && Math.abs(sy(prev.lat) - 26 - y) < 28) y -= 30;
        }
        return (
        <g key={t.id} transform={`translate(${x}, ${y})`}>
          <rect x={0} y={0} width={64} height={24} rx={6} fill="#326273" />
          <text x={32} y={16} textAnchor="middle" fontSize={12} fontWeight={600} fill="#FFFFFF" fontFamily="ui-monospace, monospace">
            {t.code}
          </text>
        </g>
        );
      })}
    </svg>
  );
}
