/**
 * The palette for code that cannot read CSS variables: the share image, the web manifest, the browser theme colour and the
 * check-in QR code. The source of truth is @theme in app/globals.css; npm run brand:test checks that the two match.
 */
export const PALETTE = {
  canvas: '#F7F4EA',
  card: '#FFFFFF',
  band: '#EAEFE7',
  ink: '#383D3B',
  muted: '#5D645F',
  mint: '#D0E4D2',
  accent: '#446B50',
  line: '#A7BEA9',
  control: '#788D78',
} as const;
