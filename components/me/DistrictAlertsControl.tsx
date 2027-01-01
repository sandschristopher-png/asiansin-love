'use client';

import { useState } from 'react';
import { T } from '@/components/i18n/T';
import { useT } from '@/lib/i18n/siteClient';
import { postJson } from '@/lib/client/api';
import { showBanner } from '@/lib/feedback/banner';
import { MARKETS, cityName, getMarket, type CitySlug } from '@/lib/markets';

export interface DistrictAlertItem {
  city: CitySlug;
  district: string;
}

function namedDistricts(city: CitySlug): string[] {
  return (getMarket(city)?.districts ?? []).filter((d) => d !== 'Other');
}

/** Local Pass instant district alerts manager on My board. */
export function DistrictAlertsControl({
  initialAlerts,
  defaultCity,
}: {
  initialAlerts: DistrictAlertItem[];
  defaultCity: CitySlug;
}) {
  const t = useT();
  const [alerts, setAlerts] = useState<DistrictAlertItem[]>(initialAlerts);
  const [city, setCity] = useState<CitySlug>(defaultCity);
  const districts = namedDistricts(city);
  const [district, setDistrict] = useState<string>(districts[0] ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onCityChange = (next: CitySlug) => {
    setCity(next);
    const list = namedDistricts(next);
    setDistrict(list[0] ?? '');
    setError(null);
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!district) return;
    if (alerts.some((a) => a.city === city && a.district === district)) {
      return setError(t('You are already watching this neighborhood.'));
    }
    setBusy(true);
    setError(null);
    const r = await postJson<{ ok: boolean }>('/api/city-alerts', { city, district });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setAlerts((prev) => [...prev, { city, district }]);
    showBanner({ title: t('District alert saved') });
  };

  const remove = async (item: DistrictAlertItem) => {
    setBusy(true);
    setError(null);
    const r = await postJson<{ ok: boolean }>('/api/city-alerts', item, 'DELETE');
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setAlerts((prev) => prev.filter((a) => !(a.city === item.city && a.district === item.district)));
  };

  return (
    <div className="mt-5 border-t border-hairline/50 pt-4">
      <h3 className="text-sm font-semibold text-ink"><T>Instant district alerts</T></h3>
      <p className="mt-1 text-xs leading-relaxed text-ink-soft">
        <T>Get an email right away when a new meetup is posted in a neighborhood you watch.</T>
      </p>

      {alerts.length > 0 && (
        <ul className="mt-3 divide-y divide-hairline/50">
          {alerts.map((a) => (
            <li key={`${a.city}:${a.district}`} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="text-ink">
                <span className="font-medium"><T>{a.district}</T></span>{' '}
                <span className="text-muted">· <T>{cityName(a.city)}</T></span>
              </span>
              <button
                type="button"
                className="btn-quiet text-xs"
                disabled={busy}
                onClick={() => remove(a)}
              >
                <T>Remove</T>
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={add} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <select
          aria-label={t('City')}
          className="field text-sm sm:w-auto"
          value={city}
          onChange={(e) => onCityChange(e.target.value as CitySlug)}
        >
          {MARKETS.map((m) => (
            <option key={m.slug} value={m.slug}>
              {t(m.name)}
            </option>
          ))}
        </select>
        <select
          aria-label={t('Neighborhood')}
          className="field text-sm sm:flex-1"
          value={district}
          onChange={(e) => { setDistrict(e.target.value); setError(null); }}
        >
          {districts.map((d) => (
            <option key={d} value={d}>
              {t(d)}
            </option>
          ))}
        </select>
        <button type="submit" className="btn-secondary shrink-0" disabled={busy || !district}>
          <T>{busy ? 'Saving' : 'Watch'}</T>
        </button>
      </form>
      {error && <p className="mt-2 text-xs text-danger" role="alert">{error}</p>}
    </div>
  );
}
