import type { Spot, BoardTable } from '@/lib/board/types';

/**
 * Static, flat Spot Map preview for the landing page: a hand-drawn Cebu City basemap in the /map colors (mist land, white
 * streets with hairline casings, cyan-tinted water, soft green parks) with the listed spots and live table pins on top. No
 * tiles and no script, so it renders instantly and still reads as a finished map when no spots are listed yet.
 *
 * Geometry is simplified and only meant to orient: the coast along the Mactan Channel, the main avenues and the districts
 * the board uses. Pins are projected with the same fixed frame, so they land in the right district.
 */

const W = 640;
const H = 440;
// Fixed frame around central Cebu City. The longitude span keeps the frame true to scale at this latitude (640 x 440).
const NORTH = 10.349;
const SOUTH = 10.287;
const WEST = 123.8512;
const EAST = 123.9428;

const x = (lng: number) => ((lng - WEST) / (EAST - WEST)) * W;
const y = (lat: number) => ((NORTH - lat) / (NORTH - SOUTH)) * H;
type LatLng = readonly [number, number];
const path = (pts: readonly LatLng[]) => pts.map(([la, ln], i) => `${i ? 'L' : 'M'}${x(ln).toFixed(1)} ${y(la).toFixed(1)}`).join(' ');

// /map palette (lib/mapPalette.ts) on the site tokens.
const LAND = '#F1F4F4';
const STREET = '#FFFFFF';
const CASING = '#DDE4E4';
const WATER = '#D6E6E7';
const PARK = '#E3EEE8';
const DISTRICT = '#E8EEEE';
const LABEL = '#566669';

// Coastline along the Mactan Channel, south to north.
const COAST: LatLng[] = [
  [10.287, 123.8975], [10.2905, 123.9015], [10.2935, 123.907], [10.2975, 123.911], [10.303, 123.915], [10.309, 123.9195],
  [10.315, 123.924], [10.3215, 123.9285], [10.3285, 123.933], [10.3355, 123.9365], [10.3425, 123.9395], [10.349, 123.9415],
];
const LAND_SHAPE: LatLng[] = [[SOUTH, WEST], ...COAST, [NORTH, WEST]];

const MAJOR: LatLng[][] = [
  // Osmena Boulevard, downtown to Capitol
  [[10.2935, 123.902], [10.299, 123.8985], [10.305, 123.8958], [10.3105, 123.893], [10.317, 123.891]],
  // Gorordo Avenue, Fuente to Lahug
  [[10.3105, 123.893], [10.316, 123.896], [10.3215, 123.898], [10.328, 123.899], [10.3345, 123.8985]],
  // Archbishop Reyes Avenue, Lahug to Ayala and on to the coast
  [[10.3215, 123.898], [10.32, 123.903], [10.318, 123.909], [10.316, 123.915]],
  // Juan Luna and Gov. M. Cuenco, Ayala north to Banilad
  [[10.318, 123.909], [10.325, 123.91], [10.332, 123.9105], [10.339, 123.911], [10.344, 123.9125], [NORTH, 123.914]],
  // Coastal road
  [[10.296, 123.906], [10.304, 123.912], [10.312, 123.918], [10.32, 123.923], [10.329, 123.929], [10.337, 123.933], [NORTH, 123.937]],
  // Salinas Drive, Lahug to IT Park
  [[10.3345, 123.8985], [10.3318, 123.903], [10.3302, 123.9088], [10.33, 123.9105]],
];
const SECONDARY: LatLng[][] = [
  [[10.299, 123.8985], [10.294, 123.888], [10.289, 123.876], [SOUTH, 123.87]],
  [[10.305, 123.8958], [10.301, 123.888], [10.298, 123.879], [10.296, 123.87], [10.2948, WEST]],
  [[10.317, 123.891], [10.322, 123.884], [10.326, 123.876], [10.3292, 123.866], [10.3315, WEST]],
  [[10.3345, 123.8985], [10.34, 123.892], [10.346, 123.887], [NORTH, 123.885]],
  [[10.344, 123.9125], [10.342, 123.92], [10.34, 123.928], [10.3385, 123.9345]],
  [[10.318, 123.909], [10.314, 123.915], [10.3105, 123.9185]],
  [[10.325, 123.91], [10.3255, 123.918], [10.3265, 123.926]],
];
// Wooded hills toward Busay, top left.
const HILLS: LatLng[] = [
  [NORTH, WEST], [NORTH, 123.8805], [10.3472, 123.8792], [10.345, 123.8772], [10.3433, 123.8738], [10.3412, 123.8712],
  [10.3385, 123.8702], [10.3362, 123.8668], [10.3348, 123.8622], [10.3322, 123.8592], [10.3296, 123.8566], [10.3282, WEST],
];
const DISTRICTS: { name: string; at: LatLng; block?: readonly [LatLng, LatLng] }[] = [
  { name: 'IT PARK', at: [10.3345, 123.9058], block: [[10.3318, 123.902], [10.328, 123.9085]] },
  { name: 'AYALA', at: [10.3158, 123.9128], block: [[10.3198, 123.903], [10.316, 123.9078]] },
  { name: 'BANILAD', at: [10.3472, 123.9035] },
  { name: 'LAHUG', at: [10.3392, 123.8925] },
  { name: 'MABOLO', at: [10.3228, 123.9172] },
  { name: 'CAPITOL', at: [10.3205, 123.8862] },
  { name: 'FUENTE', at: [10.3062, 123.8878] },
  { name: 'DOWNTOWN', at: [10.2978, 123.8915] },
];

type Pin = { key: string; px: number; py: number; code: string | null };

function placePins(spots: Spot[], tables: BoardTable[]): Pin[] {
  const codes = new Map<string, string[]>();
  for (const t of tables) codes.set(t.spot_id, [...(codes.get(t.spot_id) ?? []), t.code]);
  const raw: Pin[] = [
    ...spots.map((s) => ({ key: s.id, px: x(s.lng), py: y(s.lat), code: codes.get(s.id)?.[0] ?? null })),
    ...tables.filter((t) => !spots.some((s) => s.id === t.spot_id)).map((t) => ({ key: t.id, px: x(t.lng), py: y(t.lat), code: t.code })),
  ].filter((p) => p.px > 14 && p.px < W - 14 && p.py > 14 && p.py < H - 30);
  // Tables first so their code chips win the space; nudge any pin that would sit on top of an earlier one.
  raw.sort((a, b) => Number(Boolean(b.code)) - Number(Boolean(a.code)));
  const placed: Pin[] = [];
  for (const p of raw) {
    let px = p.px;
    while (placed.some((q) => Math.abs(q.px - px) < 24 && Math.abs(q.py - p.py) < (q.code || p.code ? 40 : 24))) px += 26;
    placed.push({ ...p, px });
  }
  return placed;
}

export function MapPreview({ spots, tables, title }: { spots: Spot[]; tables: BoardTable[]; title: string }) {
  const pins = placePins(spots, tables);
  const split = y(10.305);
  const km = (0.008983 / (NORTH - SOUTH)) * H; // 1 km of latitude, in px

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} className="block h-auto w-full" fontFamily="inherit">
      <defs>
        <clipPath id="mp-land">
          <path d={`${path(LAND_SHAPE)} Z`} />
        </clipPath>
        {/* Minor streets: two grids at the angles uptown and downtown Cebu actually run at. */}
        <pattern id="mp-streets-n" width="30" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
          <path d="M0 0H30M0 0V22" stroke={STREET} strokeWidth="1.6" />
        </pattern>
        <pattern id="mp-streets-s" width="22" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
          <path d="M0 0H22M0 0V26" stroke={STREET} strokeWidth="1.6" />
        </pattern>
      </defs>

      <rect width={W} height={H} fill={WATER} />
      <g clipPath="url(#mp-land)">
        <rect width={W} height={H} fill={LAND} />
        <rect width={W} height={split} fill="url(#mp-streets-n)" />
        <rect y={split} width={W} height={H - split} fill="url(#mp-streets-s)" />
        <path d={`${path(HILLS)} Z`} fill={PARK} />
        {DISTRICTS.filter((d) => d.block).map((d) => {
          const [[n, w], [s, e]] = d.block!;
          return <rect key={d.name} x={x(w)} y={y(n)} width={x(e) - x(w)} height={y(s) - y(n)} rx={4} fill={DISTRICT} />;
        })}
        <rect x={x(123.896)} y={y(10.3095)} width={x(123.8995) - x(123.896)} height={y(10.307) - y(10.3095)} rx={3} fill={PARK} />
        <rect x={x(123.903)} y={y(10.295)} width={x(123.906) - x(123.903)} height={y(10.2925) - y(10.295)} rx={3} fill={PARK} />
        {SECONDARY.map((r, i) => (
          <path key={`sc${i}`} d={path(r)} fill="none" stroke={CASING} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {MAJOR.map((r, i) => (
          <path key={`mc${i}`} d={path(r)} fill="none" stroke={CASING} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {SECONDARY.map((r, i) => (
          <path key={`s${i}`} d={path(r)} fill="none" stroke={STREET} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {MAJOR.map((r, i) => (
          <path key={`m${i}`} d={path(r)} fill="none" stroke={STREET} strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        <circle cx={x(123.893)} cy={y(10.3105)} r={7} fill={PARK} stroke={STREET} strokeWidth={2.5} />
      </g>
      <path d={path(COAST)} fill="none" stroke="#C3D8DA" strokeWidth={1.2} />

      <g fill={LABEL} fontSize={10.5} fontWeight={600} letterSpacing="0.12em" textAnchor="middle">
        {DISTRICTS.map((d) => (
          <text key={d.name} x={x(d.at[1])} y={y(d.at[0])} stroke={LAND} strokeWidth={3} paintOrder="stroke">
            {d.name}
          </text>
        ))}
      </g>
      <text
        transform={`translate(${x(123.9318)} ${y(10.3035)}) rotate(-54)`}
        fill="#4E878C"
        fontSize={10.5}
        fontWeight={600}
        letterSpacing="0.16em"
        textAnchor="middle"
      >
        MACTAN CHANNEL
      </text>

      <g transform={`translate(20 ${H - 22})`} aria-hidden>
        <path d={`M0 -4V0H${km.toFixed(1)}V-4`} fill="none" stroke={LABEL} strokeWidth={1.5} />
        <text x={km + 8} y={1} fill={LABEL} fontSize={10.5} fontWeight={600} fontFamily="var(--font-mono-face), ui-monospace, monospace">
          1 km
        </text>
      </g>

      {pins.map((p) => (
        <g key={p.key} transform={`translate(${p.px.toFixed(1)} ${p.py.toFixed(1)})`}>
          <rect x={-11} y={-11} width={22} height={22} rx={6} fill={p.code ? '#326273' : '#4E878C'} stroke="#FFFFFF" strokeWidth={2} />
          {p.code && (
            <g transform="translate(0 15)">
              <rect x={-24} y={0} width={48} height={17} rx={6} fill="#FFFFFF" stroke="#C9D4D5" />
              <text
                x={0}
                y={12}
                textAnchor="middle"
                fontSize={10}
                fontWeight={600}
                fill="#192325"
                fontFamily="var(--font-mono-face), ui-monospace, monospace"
              >
                {p.code}
              </text>
            </g>
          )}
        </g>
      ))}
    </svg>
  );
}
