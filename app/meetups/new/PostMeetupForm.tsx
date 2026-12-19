'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Turnstile, ensureBotToken } from '@/components/forms/Turnstile';
import { postJson } from '@/lib/client/api';
import { CHIPS, GROUP_SIZES, LIMITS, MARKETS, TIME_SLOTS, type CitySlug, type TimeSlot } from '@/lib/markets';
import { PLACE_MAX, PLACE_PLACEHOLDER, PUBLIC_PLACE_CONFIRMATION } from '@/lib/board/place';
import { isBookable } from '@/lib/board/expiry';
import { fmtDate, slotTimes } from '@/lib/board/format';

function pickFirstOpenSlot(city: CitySlug, cityDates: string[]): { date: string; slot: TimeSlot } {
  const now = new Date();
  const preferredOrder: TimeSlot[] = ['afternoon', 'evening', 'morning'];
  for (const d of cityDates) {
    for (const s of preferredOrder) {
      if (isBookable(city, d, s, now)) return { date: d, slot: s };
    }
  }
  return { date: cityDates[0] ?? '', slot: 'afternoon' };
}

/** Post a meetup card. Streamlined flow with smart slot defaults, plain category pills, and animated confirmation. */
export function PostMeetupForm({ cities, homeCity, dates }: { cities: CitySlug[]; homeCity: CitySlug; dates: Record<string, string[]> }) {
  const router = useRouter();
  const initialPick = pickFirstOpenSlot(homeCity, dates[homeCity] ?? []);
  const [city, setCity] = useState<CitySlug>(homeCity);
  const [place, setPlace] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialPick.date);
  const [slot, setSlot] = useState<TimeSlot>(initialPick.slot);
  const [group, setGroup] = useState<string>('small_3_4');
  const [intent, setIntent] = useState<string>('coffee_hangouts');
  const [note, setNote] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [posted, setPosted] = useState<{ id: string; code: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const now = new Date();
  const cityDates = (dates[city] ?? []).filter((d) => TIME_SLOTS.some((s) => isBookable(city, d, s.key, now)));

  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    if (!isBookable(city, nextDate, slot, new Date())) {
      const openSlot = TIME_SLOTS.find((s) => isBookable(city, nextDate, s.key, new Date()));
      if (openSlot) setSlot(openSlot.key);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 3) return setError('Give your plan a short title.');
    if (place.trim().length < 3) return setError('Name a public place or neighborhood.');
    if (!confirmed) return setError('Confirm the place is public: no private homes or hotel rooms.');
    setBusy(true);
    const activeToken = await ensureBotToken(token);
    if (!activeToken) {
      setBusy(false);
      return setError('Please complete the bot check.');
    }
    const r = await postJson<{ id: string; code: string }>('/api/tables', {
      city,
      place,
      public_place_confirmed: confirmed,
      title,
      event_date: date,
      time_slot: slot,
      group_size: group,
      intent_tag: intent,
      note,
      turnstile: activeToken,
    });
    if (!r.ok) {
      setBusy(false);
      setError(r.error);
      setToken(null);
      setTsKey((k) => k + 1);
      return;
    }
    setPosted({ id: r.data.id, code: r.data.code });
    router.prefetch(`/meetups/${r.data.id}`);
    window.setTimeout(() => {
      router.push(`/meetups/${r.data.id}?posted=1`);
    }, 520);
  };

  if (posted) {
    return (
      <div className="post-confirm flex items-center gap-4 p-5" role="status" aria-live="polite">
        <span className="post-confirm-badge" aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
            <path d="M4.5 10.5L8.2 14.2L15.5 6.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <div className="post-confirm-copy space-y-0.5">
          <p className="text-[15px] font-semibold text-ink">
            Meetup posted <span className="code ml-1.5 text-xs text-accent-strong">{posted.code}</span>
          </p>
          <p className="text-sm text-ink-soft">Opening your live meetup card...</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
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
                  const pick = pickFirstOpenSlot(c, dates[c] ?? []);
                  setCity(c);
                  setDate(pick.date);
                  setSlot(pick.slot);
                }}
              >
                {MARKETS.find((m) => m.slug === c)?.name}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <label className="block">
        <span className="flex items-baseline justify-between">
          <span className="label">Plan title</span>
          <span className="hint num">{title.length}/{LIMITS.tableTitle}</span>
        </span>
        <input
          className="field"
          value={title}
          maxLength={LIMITS.tableTitle}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Evening movie, lunch, or weekend day trip"
          required
        />
      </label>

      <div className="space-y-2.5">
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
          <span className="hint mt-1 block">A cafe, park, mall or restaurant with other people around.</span>
        </label>
        <label
          className={`flex cursor-pointer items-start gap-3 rounded-[8px] border p-3.5 text-sm leading-relaxed text-ink transition-colors ${
            confirmed ? 'border-[#8EAF9D] bg-[#E8F1E9]/70' : 'border-hairline bg-white hover:bg-[#F8FAF8]'
          }`}
        >
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 flex-none accent-[#355E54]"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            required
          />
          <span>{PUBLIC_PLACE_CONFIRMATION}</span>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
        <label className="block">
          <span className="label">Day</span>
          <div className="relative">
            <select
              className="num h-11 w-full cursor-pointer appearance-none rounded-[8px] border-0 bg-[#0D1B1E]/[0.045] pl-3 pr-9 text-[16px] text-ink transition-colors duration-150 hover:bg-[#0D1B1E]/[0.07] focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#355E54]/40 sm:text-[14px]"
              value={date}
              onChange={(e) => handleDateChange(e.target.value)}
            >
              {cityDates.map((d) => (
                <option key={d} value={d}>
                  {fmtDate(d)}
                </option>
              ))}
            </select>
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            >
              <path d="M4 6.25L8 10.25L12 6.25" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </label>
        <fieldset>
          <legend className="label">Time</legend>
          <div className="flex flex-wrap gap-2">
            {TIME_SLOTS.map((s) => {
              const available = date ? isBookable(city, date, s.key, now) : true;
              return (
                <button
                  key={s.key}
                  type="button"
                  className="chip disabled:cursor-not-allowed disabled:opacity-40"
                  aria-pressed={slot === s.key}
                  disabled={!available}
                  onClick={() => setSlot(s.key)}
                >
                  {s.label} <span className="num text-[11px] text-muted">{slotTimes(s.key)}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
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
          <legend className="label">Category</legend>
          <div className="flex flex-wrap gap-2">
            {CHIPS.map((c) => (
              <button key={c.key} type="button" className="chip" aria-pressed={intent === c.key} onClick={() => setIntent(c.key)}>
                {c.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <label className="block">
        <span className="flex items-baseline justify-between">
          <span className="label">Quick note (optional)</span>
          <span className="hint num">{note.length}/{LIMITS.tableNote}</span>
        </span>
        <textarea
          className="field min-h-[68px]"
          value={note}
          maxLength={LIMITS.tableNote}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Meeting near the entrance 10 minutes early."
        />
        <span className="hint mt-1 block">No links, handles, phone numbers or emails.</span>
      </label>

      <Turnstile key={tsKey} onToken={setToken} />
      {error && (
        <p className="motion-fade text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn-primary" disabled={busy}>
        {busy ? 'Posting...' : 'Post meetup'}
      </button>
    </form>
  );
}
