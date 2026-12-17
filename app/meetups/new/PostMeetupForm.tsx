'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Turnstile } from '@/components/forms/Turnstile';
import { postJson } from '@/lib/client/api';
import { CHIPS, GROUP_SIZES, LIMITS, MARKETS, TIME_SLOTS, type CitySlug } from '@/lib/markets';
import { PLACE_MAX, PLACE_PLACEHOLDER, PUBLIC_PLACE_CONFIRMATION } from '@/lib/board/place';
import { fmtDate, slotTimes } from '@/lib/board/format';

/** Post a meetup card. The place is free text with a public-place confirmation; the server checks both again. */
export function PostMeetupForm({ cities, homeCity, dates }: { cities: CitySlug[]; homeCity: CitySlug; dates: Record<string, string[]> }) {
  const router = useRouter();
  const [city, setCity] = useState<CitySlug>(homeCity);
  const [place, setPlace] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(dates[homeCity]?.[0] ?? '');
  const [slot, setSlot] = useState<string>('afternoon');
  const [group, setGroup] = useState<string>('small_3_4');
  const [intent, setIntent] = useState<string>('coffee_hangouts');
  const [note, setNote] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (place.trim().length < 3) return setError('Name a public place or neighborhood.');
    if (!confirmed) return setError('Confirm the place is public: no private homes or hotel rooms.');
    if (!token) return setError('Please complete the bot check.');
    setBusy(true);
    const r = await postJson<{ id: string }>('/api/tables', {
      city,
      place,
      public_place_confirmed: confirmed,
      title,
      event_date: date,
      time_slot: slot,
      group_size: group,
      intent_tag: intent,
      note,
      turnstile: token,
    });
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      setToken(null);
      setTsKey((k) => k + 1);
      return;
    }
    router.push(`/meetups/${r.data.id}`);
  };

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {cities.length > 1 && (
        <fieldset>
          <legend className="label">City</legend>
          <div className="flex flex-wrap gap-2">
            {cities.map((c) => (
              <button
                key={c}
                type="button"
                className="chip"
                aria-pressed={city === c}
                onClick={() => {
                  setCity(c);
                  setDate(dates[c]?.[0] ?? '');
                }}
              >
                {MARKETS.find((m) => m.slug === c)?.name}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <label className="block">
        <span className="label">Title</span>
        <input className="field" value={title} maxLength={LIMITS.tableTitle} onChange={(e) => setTitle(e.target.value)} placeholder="Slow coffee and city tips" required />
        <span className="hint mono">{title.length}/{LIMITS.tableTitle}</span>
      </label>

      <div className="space-y-3">
        <label className="block">
          <span className="label">Public place or neighborhood</span>
          <input
            className="field"
            value={place}
            maxLength={PLACE_MAX}
            onChange={(e) => setPlace(e.target.value)}
            placeholder={PLACE_PLACEHOLDER}
            autoComplete="off"
            required
          />
          <span className="hint">A cafe, park, mall or restaurant with other people around. No addresses or unit numbers.</span>
        </label>
        <label className="flex items-start gap-3 rounded-[8px] border border-hairline bg-white p-4 text-sm leading-relaxed text-ink">
          <input type="checkbox" className="mt-1 h-4 w-4 flex-none accent-[#326273]" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} required />
          <span>{PUBLIC_PLACE_CONFIRMATION}</span>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">Day</span>
          <select className="field mono" value={date} onChange={(e) => setDate(e.target.value)}>
            {(dates[city] ?? []).map((d) => (
              <option key={d} value={d}>
                {fmtDate(d)}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend className="label">Time slot</legend>
          <div className="flex flex-wrap gap-2">
            {TIME_SLOTS.map((s) => (
              <button key={s.key} type="button" className="chip" aria-pressed={slot === s.key} onClick={() => setSlot(s.key)}>
                {s.label} <span className="mono text-[11px] text-muted">{slotTimes(s.key)}</span>
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <fieldset>
        <legend className="label">Group size</legend>
        <div className="flex flex-wrap gap-2">
          {GROUP_SIZES.map((g) => (
            <button key={g.key} type="button" className="chip" aria-pressed={group === g.key} onClick={() => setGroup(g.key)}>
              {g.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">What is it for?</legend>
        <div className="flex flex-wrap gap-2">
          {CHIPS.map((c) => (
            <button key={c.key} type="button" className="chip" aria-pressed={intent === c.key} onClick={() => setIntent(c.key)}>
              {c.label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="label">Note (optional)</span>
        <textarea className="field min-h-[84px]" value={note} maxLength={LIMITS.tableNote} onChange={(e) => setNote(e.target.value)} placeholder="I will be at a window table with a green notebook." />
        <span className="hint">
          <span className="mono">{note.length}/{LIMITS.tableNote}</span> No links, handles, phone numbers or emails.
        </span>
      </label>

      <Turnstile key={tsKey} onToken={setToken} />
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn-primary" disabled={busy}>
        {busy ? 'Posting' : 'Post meetup card'}
      </button>
    </form>
  );
}
