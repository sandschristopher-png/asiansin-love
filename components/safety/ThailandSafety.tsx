import { EMERGENCY, THAILAND_NOTES } from '@/lib/safety/emergency';

/**
 * Emergency numbers for Thailand: three tel: buttons that are always visible, then a native disclosure with the rest, so
 * it works without JavaScript. Flat, 8px corners. The muted red outline is used here and nowhere else.
 */
export function ThailandSafety({ title = 'Need help in Bangkok?', heading: H = 'h2' }: { title?: string; heading?: 'h2' | 'h3' }) {
  return (
    <section aria-label="Emergency numbers in Thailand" className="safety-panel space-y-4 p-5">
      <div className="space-y-1.5">
        <H className="text-[18px] font-semibold leading-snug text-ink">{title}</H>
        <p className="text-sm font-medium leading-relaxed text-ink">{THAILAND_NOTES.warning}</p>
      </div>
      <div className="grid gap-2">
        {EMERGENCY.Thailand.map((e) => (
          <a key={e.number} href={`tel:${e.number}`} className={`num ${e.primary ? 'btn-safety-primary' : 'btn-safety'}`}>
            Call {e.number} ({e.where})
          </a>
        ))}
      </div>
      <details className="safety-more">
        <summary className="min-h-[44px] cursor-pointer rounded-[6px] py-3 text-sm font-semibold text-ink">Which number to call, and more help</summary>
        <div className="space-y-3 pb-1 text-sm leading-relaxed text-ink-soft">
          <dl className="space-y-3">
            {EMERGENCY.Thailand.map((e) => (
              <div key={e.number}>
                <dt className="num font-semibold text-ink">{e.number} {e.where}</dt>
                <dd>{e.detail}</dd>
              </div>
            ))}
          </dl>
          <p>{THAILAND_NOTES.other}</p>
          <p>{THAILAND_NOTES.app}</p>
          <p>{THAILAND_NOTES.landmark}</p>
        </div>
      </details>
    </section>
  );
}
