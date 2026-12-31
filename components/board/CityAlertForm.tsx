'use client';

import { useState } from 'react';
import { T } from '@/components/i18n/T';
import { useT } from '@/lib/i18n/siteClient';
import { postJson } from '@/lib/client/api';
import { normalizeEmail } from '@/lib/authCode';
import type { CitySlug } from '@/lib/markets';

/** Open, flat inline email alert signup for an empty city board. No card box, shadow, or icons. */
export function CityAlertForm({ city, cityName }: { city: CitySlug; cityName: string }) {
  const t = useT();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const clean = normalizeEmail(email);
    if (!clean) {
      setError(t('Enter a valid email address.'));
      return;
    }
    setBusy(true);
    const res = await postJson<{ ok: true }>('/api/city-alerts', { city, email: clean });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSaved(true);
  };

  if (saved) {
    return (
      <p role="status" className="mt-5 text-[14px] font-medium text-accent-strong">
        <T tr={{ city: cityName }}>{'You are on the list for {city}.'}</T>
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="mt-5 max-w-[420px] space-y-2" noValidate>
      <label className="block text-[13px] font-medium text-muted" htmlFor={`city-alert-${city}`}>
        <T tr={{ city: cityName }}>{'Get an email when a meetup is posted in {city}.'}</T>
      </label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          id={`city-alert-${city}`}
          type="email"
          inputMode="email"
          autoComplete="email"
          className="field flex-1"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(null);
          }}
          placeholder="you@example.com"
          aria-label={t('Email')}
        />
        <button type="submit" className="btn-secondary shrink-0" disabled={busy}>
          <T>{busy ? 'Saving' : 'Notify me'}</T>
        </button>
      </div>
      {error && (
        <p role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
