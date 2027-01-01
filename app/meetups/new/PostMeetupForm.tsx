'use client';

import { useT } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { FieldBubble, useFieldBubble } from '@/components/feedback/FieldBubble';
import { Turnstile, ensureBotToken } from '@/components/forms/Turnstile';
import { postJson } from '@/lib/client/api';
import { CHIPS, GROUP_SIZES, LIMITS, MARKETS, TIME_SLOTS, cityName, type CitySlug, type TimeSlot } from '@/lib/markets';
import { PLACE_MAX, PLACE_PLACEHOLDER, PUBLIC_PLACE_CONFIRMATION } from '@/lib/board/place';
import { isBookable } from '@/lib/board/expiry';
import { fmtDate, slotTimes } from '@/lib/board/format';

const FIELDS = ['city', 'title', 'place', 'confirmed', 'date', 'note'] as const;
type PostField = (typeof FIELDS)[number];
const isField = (f: string | undefined): f is PostField => FIELDS.includes(f as PostField);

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
export function PostMeetupForm({
  cities,
  homeCity,
  dates,
  localPass = false,
  intro,
}: {
  cities: CitySlug[];
  homeCity: CitySlug;
  dates: Record<string, string[]>;
  localPass?: boolean;
  intro: ReactNode;
}) {
  const router = useRouter();
  const t = useT();
  const initialPick = pickFirstOpenSlot(homeCity, dates[homeCity] ?? []);
  const [city, setCity] = useState<CitySlug>(homeCity);
  const [place, setPlace] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialPick.date);
  const [slot, setSlot] = useState<TimeSlot>(initialPick.slot);
  const [group, setGroup] = useState<string>(GROUP_SIZES[0].key);
  const [intent, setIntent] = useState<string>('coffee_hangouts');
  const [ladiesOnly, setLadiesOnly] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const [note, setNote] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [posted, setPosted] = useState<{ id: string; code: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { nudge, show, clear } = useFieldBubble<PostField>();

  const market = MARKETS.find((m) => m.slug === city);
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
    if (title.trim().length < 3) return show('title', t('Give your meetup a short title'));
    if (place.trim().length < 3) return show('place', t('Name a public place or neighborhood'));
    if (!confirmed) return show('confirmed', t('Please confirm the place is public first'));
    setBusy(true);
    const activeToken = await ensureBotToken(token);
    if (!activeToken) {
      setBusy(false);
      return setError(t('Please complete the bot check.'));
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
      ladies_only: ladiesOnly,
      is_private: localPass && isPrivate,
      note,
      turnstile: activeToken,
    });
    if (!r.ok) {
      setBusy(false);
      if (isField(r.field)) show(r.field, r.error);
      else setError(r.error);
      setToken(null);
      setTsKey((k) => k + 1);
      return;
    }
    setPosted({ id: r.data.id, code: r.data.code });
    router.prefetch(`/meetups/${r.data.id}`);
    window.setTimeout(() => {
      router.push(`/meetups/${r.data.id}?posted=1`);
      // Boards already loaded in this visit do not have the new meetup yet.
      router.refresh();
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
            <T>Meetup posted</T> <span className="code ml-1.5 text-xs text-accent-strong">{posted.code}</span>
          </p>
          <p className="text-sm text-ink-soft"><T>Opening your live meetup card...</T></p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <FieldBubble field="city" nudge={nudge} className="space-y-5">
        {intro}
        {cities.length > 1 && (
          <fieldset>
            <legend className="label"><T>City</T></legend>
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
                    clear();
                    setDate(pick.date);
                    setSlot(pick.slot);
                  }}
                >
                  <T>{cityName(c)}</T>
                </button>
              ))}
            </div>
          </fieldset>
        )}
      </FieldBubble>

      <FieldBubble field="title" nudge={nudge}>
        <label className="block">
          <span className="flex items-baseline justify-between">
            <span className="label"><T>Meetup title</T></span>
            <span className="hint num">{title.length}/{LIMITS.tableTitle}</span>
          </span>
          <input
            className="field"
            value={title}
            maxLength={LIMITS.tableTitle}
            onChange={(e) => { setTitle(e.target.value); clear('title'); }}
            placeholder={t('Evening movie, lunch, or weekend day trip')}
            required
          />
        </label>
      </FieldBubble>

      <div className="space-y-2.5">
        <FieldBubble field="place" nudge={nudge}>
          <label className="block">
            <span className="label"><T>Public place or neighborhood</T></span>
            <input
              className="field"
              value={place}
              maxLength={PLACE_MAX}
              onChange={(e) => { setPlace(e.target.value); clear('place'); }}
              placeholder={t(market?.placeExample ?? PLACE_PLACEHOLDER)}
              autoComplete="off"
              required
            />
            <span className="hint mt-1 block"><T>A cafe, park, mall or restaurant with other people around.</T></span>
          </label>
        </FieldBubble>
        <FieldBubble field="confirmed" nudge={nudge} pointer={24}>
          <label
            className={`flex cursor-pointer items-start gap-3 rounded-[8px] border p-3.5 text-sm leading-relaxed text-ink transition-colors ${
              confirmed ? 'border-accent bg-accent-tint' : 'border-control bg-white hover:border-accent'
            }`}
          >
            <input
              type="checkbox"
              className="check mt-0.5"
              checked={confirmed}
              onChange={(e) => { setConfirmed(e.target.checked); clear('confirmed'); }}
              required
            />
            <span><T>{PUBLIC_PLACE_CONFIRMATION}</T></span>
          </label>
        </FieldBubble>
      </div>

      <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
        <FieldBubble field="date" nudge={nudge}>
          <label className="block">
            <span className="label"><T>Day</T></span>
            <div className="relative">
              <select
                className="field field-select num"
                value={date}
                onChange={(e) => handleDateChange(e.target.value)}
              >
                {cityDates.map((d) => (
                  <option key={d} value={d}>
                    {t(fmtDate(d))}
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
        </FieldBubble>
        <fieldset>
          <legend className="label"><T>Time</T></legend>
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
                  onClick={() => { setSlot(s.key); clear('date'); }}
                >
                  <T>{s.label}</T> <span className="num text-[11px] text-muted"><T>{slotTimes(s.key)}</T></span>
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset>
          <legend className="label"><T>Group size</T></legend>
          <div className="flex flex-wrap gap-2">
            {GROUP_SIZES.map((g) => (
              <button key={g.key} type="button" className="chip" aria-pressed={group === g.key} onClick={() => setGroup(g.key)}>
                <T>{g.label}</T>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="label"><T>Category</T></legend>
          <div className="flex flex-wrap gap-2">
            {CHIPS.map((c) => (
              <button key={c.key} type="button" className="chip" aria-pressed={intent === c.key} onClick={() => setIntent(c.key)}>
                <T>{c.label}</T>
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <label
        className={`flex cursor-pointer items-start gap-3 rounded-[8px] border p-3.5 text-sm leading-relaxed text-ink transition-colors ${
          ladiesOnly ? 'border-accent bg-accent-tint' : 'border-control bg-white hover:border-accent'
        }`}
      >
        <input
          type="checkbox"
          className="check mt-0.5"
          checked={ladiesOnly}
          onChange={(e) => setLadiesOnly(e.target.checked)}
        />
        <span>
          <span className="font-medium text-ink"><T>Ladies only</T></span>
          <span className="hint mt-0.5 block"><T>Optional. Shown on the meetup card so guests know before asking for a seat.</T></span>
        </span>
      </label>

      {localPass && (
        <label
          className={`flex cursor-pointer items-start gap-3 rounded-[8px] border p-3.5 text-sm leading-relaxed text-ink transition-colors ${
            isPrivate ? 'border-accent bg-accent-tint' : 'border-control bg-white hover:border-accent'
          }`}
        >
          <input
            type="checkbox"
            className="check mt-0.5"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
          />
          <span>
            <span className="font-medium text-ink"><T>Private invite link</T></span>
            <span className="hint mt-0.5 block"><T>Optional. Hidden from public city boards. Only people with the link can ask for a seat.</T></span>
          </span>
        </label>
      )}

      <FieldBubble field="note" nudge={nudge}>
        <label className="block">
          <span className="flex items-baseline justify-between">
            <span className="label"><T>Quick note (optional)</T></span>
            <span className="hint num">{note.length}/{LIMITS.tableNote}</span>
          </span>
          <textarea
            className="field min-h-[68px]"
            value={note}
            maxLength={LIMITS.tableNote}
            onChange={(e) => { setNote(e.target.value); clear('note'); }}
            placeholder={t('Meeting near the entrance 10 minutes early.')}
          />
          <span className="hint mt-1 block"><T>No links, handles, phone numbers or emails.</T></span>
          {market?.outdoorTip && <span className="hint mt-1 block"><T>{market.outdoorTip}</T></span>}
        </label>
      </FieldBubble>

      <Turnstile key={tsKey} onToken={setToken} />
      {error && (
        <p className="motion-fade text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn-primary" disabled={busy}>
        <T>{busy ? 'Posting...' : 'Post meetup'}</T>
      </button>
    </form>
  );
}
