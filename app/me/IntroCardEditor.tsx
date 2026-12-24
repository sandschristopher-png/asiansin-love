'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, ChevronDown } from 'lucide-react';
import { FieldBubble, useFieldBubble } from '@/components/feedback/FieldBubble';
import { Turnstile, ensureBotToken } from '@/components/forms/Turnstile';
import { showBanner } from '@/lib/feedback/banner';
import { postJson } from '@/lib/client/api';
import { CHIPS, LANGUAGES, LIMITS, MARKETS, type CitySlug } from '@/lib/markets';
import { BIRTH_YEAR_KEY, checkBirthYear } from '@/lib/birthYear';
import type { IntroCardRow } from '@/lib/board/types';

const FIELDS = ['name', 'city', 'district', 'status', 'looking', 'languages', 'intro', 'birth', 'adult'] as const;
type IntroField = (typeof FIELDS)[number];
const isField = (f: string | undefined): f is IntroField => FIELDS.includes(f as IntroField);

const MAX_SIDE = 1080;
const MAX_BYTES = 1024 * 1024;

/** The photo, upright. Older Safari cannot open every file with createImageBitmap, but an <img> can. */
async function openPhoto(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/**
 * Resizes and re-encodes the chosen photo on a canvas. Drawing to a canvas drops every metadata chunk (EXIF, GPS, XMP), so
 * the upload carries pixels only. Safari cannot write WebP and hands back a PNG instead, so it gets a JPEG; the server
 * stores WebP either way.
 */
async function preparePhoto(file: File): Promise<Blob> {
  const photo = await openPhoto(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(photo.width, photo.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(photo.width * scale);
  canvas.height = Math.round(photo.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  // JPEG has no transparency: without this, clear areas turn black.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
  if ('close' in photo) photo.close();
  const encode = (type: string, q: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, q));
  for (const q of [0.82, 0.7, 0.55]) {
    let blob = await encode('image/webp', q);
    if (blob?.type !== 'image/webp') blob = await encode('image/jpeg', q);
    if (!blob) throw new Error('canvas');
    if (blob.size <= MAX_BYTES) return blob;
  }
  throw new Error('size');
}

export function IntroCardEditor({ card, photoUrl, askBirthYear }: { card: IntroCardRow | null; photoUrl: string | null; askBirthYear: boolean }) {
  const router = useRouter();
  const [name, setName] = useState(card?.display_name ?? '');
  const [city, setCity] = useState<CitySlug>(card?.city ?? 'cebu-city');
  const [district, setDistrict] = useState(card?.district ?? '');
  const [status, setStatus] = useState<'living_here' | 'visiting'>(card?.status ?? 'living_here');
  const [month, setMonth] = useState(card?.visiting_month?.slice(0, 7) ?? '');
  const [looking, setLooking] = useState<string[]>(card?.looking_for ?? []);
  const [langs, setLangs] = useState<string[]>(card?.languages ?? ['English']);
  const [intro, setIntro] = useState(card?.intro ?? '');
  const [photo, setPhoto] = useState<string | null>(card?.photo_url ?? null);
  const [preview, setPreview] = useState<string | null>(photoUrl);
  const blobUrlRef = useRef<string | null>(null);

  const updatePreviewBlob = (nextBlobUrl: string | null) => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    blobUrlRef.current = nextBlobUrl;
    setPreview(nextBlobUrl);
  };

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, []);
  const [birthYear, setBirthYear] = useState('');
  // Typed on /join a moment ago in this browser: fill it in.
  useEffect(() => {
    if (!askBirthYear) return;
    try {
      const saved = localStorage.getItem(BIRTH_YEAR_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setBirthYear(saved);
    } catch {
      // storage unavailable: the member types it here
    }
  }, [askBirthYear]);
  const [adult, setAdult] = useState(Boolean(card));
  const [token, setToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [busy, setBusy] = useState<null | 'photo' | 'save'>(null);
  const [error, setError] = useState<string | null>(null);
  const { nudge, show, clear } = useFieldBubble<IntroField>();

  const market = MARKETS.find((m) => m.slug === city) ?? MARKETS[0];
  const toggle = (list: string[], v: string, max: number) => (list.includes(v) ? list.filter((x) => x !== v) : list.length >= max ? list : [...list, v]);

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy('photo');
    try {
      const blob = await preparePhoto(file);
      const form = new FormData();
      form.set('photo', new File([blob], blob.type === 'image/webp' ? 'photo.webp' : 'photo.jpg', { type: blob.type }));
      const res = await fetch('/api/intro/photo', { method: 'POST', body: form });
      const data = (await res.json().catch(() => ({}))) as { path?: string; error?: string };
      if (!res.ok || !data.path) throw new Error(data.error || 'upload');
      setPhoto(data.path);
      updatePreviewBlob(URL.createObjectURL(blob));
    } catch (e) {
      const m = e instanceof Error ? e.message : '';
      setError(m === 'size' ? 'That photo is too large.' : m && m !== 'upload' && m !== 'canvas' ? m : 'Could not use that photo.');
    } finally {
      setBusy(null);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return show('name', 'Add your first name or a nickname');
    if (!district) return show('district', 'Pick a district first');
    if (looking.length === 0) return show('looking', 'Pick one or two');
    if (langs.length === 0) return show('languages', 'Pick at least one language');
    if (!intro.trim()) return show('intro', 'Write a short intro first');
    if (askBirthYear) {
      const born = checkBirthYear(birthYear, new Date());
      if (!born.ok) return show('birth', born.error);
    }
    if (!adult) return show('adult', "Please confirm you're 18+ first");
    setBusy('save');
    const activeToken = await ensureBotToken(token);
    if (!activeToken) {
      setBusy(null);
      return setError('Please complete the bot check.');
    }
    const r = await postJson('/api/intro', {
      display_name: name,
      city,
      district,
      status,
      visiting_month: status === 'visiting' ? month : null,
      looking_for: looking,
      languages: langs,
      intro,
      photo_url: photo,
      is_adult_confirmed: adult,
      ...(askBirthYear ? { birth_year: birthYear } : {}),
      turnstile: activeToken,
    });
    setBusy(null);
    setToken(null);
    setTsKey((k) => k + 1);
    if (!r.ok) return isField(r.field) ? show(r.field, r.error) : setError(r.error);
    try {
      localStorage.removeItem(BIRTH_YEAR_KEY);
    } catch {
      // storage unavailable: nothing was kept
    }
    if (card) showBanner({ title: 'Intro card saved' });
    else showBanner({ icon: 'card', title: 'Your card is live for 7 days', preview: 'Next: post a meetup', href: '/meetups/new' });
    router.refresh();
  };

  return (
    <form onSubmit={save} className="space-y-5" noValidate>
      <div className="flex items-center gap-4">
        <div className="relative h-24 w-24 flex-none overflow-hidden rounded-full bg-accent-tint">
          {preview ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview}
                alt="Your intro card photo"
                className="h-full w-full object-cover"
                draggable={false}
                data-protect-photo
              />
              <div aria-hidden="true" data-protect-photo className="absolute inset-0 z-10 select-none" />
            </>
          ) : (
            <span className="flex h-full w-full items-center justify-center text-muted">
              <Camera aria-hidden className="h-6 w-6" />
            </span>
          )}
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-4">
            <label className="btn-quiet -ml-1 cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
              {busy === 'photo' ? 'Preparing' : preview ? 'Change photo' : 'Add a photo'}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => pickPhoto(e.target.files?.[0])} disabled={busy !== null} />
            </label>
            {preview && (
              <button
                type="button"
                className="btn-quiet"
                onClick={() => {
                  setPhoto(null);
                  updatePreviewBlob(null);
                }}
              >
                Remove photo
              </button>
            )}
          </div>
          <p className="hint">One clear photo of you. Re-encoded in your browser; location and camera data are removed.</p>
        </div>
      </div>

      <FieldBubble field="name" nudge={nudge}>
        <label className="block">
          <span className="label">First name or nickname</span>
          <input className="field" value={name} maxLength={LIMITS.displayName} onChange={(e) => { setName(e.target.value); clear('name'); }} required />
        </label>
      </FieldBubble>

      <div className="grid gap-4 sm:grid-cols-2">
        <FieldBubble field="city" nudge={nudge}>
          <label className="block">
            <span className="label">City</span>
            <div className="relative">
              <select
                className="field field-select"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value as CitySlug);
                  setDistrict('');
                  clear();
                }}
              >
                {MARKETS.map((m) => (
                  <option key={m.slug} value={m.slug}>{m.name}</option>
                ))}
              </select>
              <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            </div>
          </label>
        </FieldBubble>
        <FieldBubble field="district" nudge={nudge}>
          <label className="block">
            <span className="label">District</span>
            <div className="relative">
              <select
                className="field field-select"
                value={district}
                onChange={(e) => { setDistrict(e.target.value); clear('district'); }}
                required
              >
                <option value="">Pick a district</option>
                {market.districts.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            </div>
          </label>
        </FieldBubble>
      </div>

      <FieldBubble field="status" nudge={nudge}>
        <fieldset>
          <legend className="label">Status</legend>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="chip" aria-pressed={status === 'living_here'} onClick={() => setStatus('living_here')}>Living here</button>
            <button type="button" className="chip" aria-pressed={status === 'visiting'} onClick={() => setStatus('visiting')}>Visiting</button>
            {status === 'visiting' && (
              <input type="month" className="field num w-auto" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Visiting month (optional)" />
            )}
          </div>
        </fieldset>
      </FieldBubble>

      <FieldBubble field="looking" nudge={nudge}>
        <fieldset>
          <legend className="label">Looking for (up to 2)</legend>
          <div className="flex flex-wrap gap-2">
            {CHIPS.map((c) => (
              <button key={c.key} type="button" className="chip" aria-pressed={looking.includes(c.key)} onClick={() => { setLooking((l) => toggle(l, c.key, LIMITS.lookingForMax)); clear('looking'); }}>
                {c.label}
              </button>
            ))}
          </div>
        </fieldset>
      </FieldBubble>

      <FieldBubble field="languages" nudge={nudge}>
        <fieldset>
          <legend className="label">Languages (up to 3)</legend>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <button key={l} type="button" className="chip" aria-pressed={langs.includes(l)} onClick={() => { setLangs((x) => toggle(x, l, LIMITS.languagesMax)); clear('languages'); }}>
                {l}
              </button>
            ))}
          </div>
        </fieldset>
      </FieldBubble>

      <FieldBubble field="intro" nudge={nudge}>
        <label className="block">
          <span className="label">Short intro</span>
          <textarea className="field min-h-[84px]" value={intro} maxLength={LIMITS.intro} onChange={(e) => { setIntro(e.target.value); clear('intro'); }} placeholder="Remote designer, new to Lahug. Looking for a quiet cafe crew and weekend walks." />
          <span className="hint">
            <span className="num">{intro.length}/{LIMITS.intro}</span> Links, handles, phone numbers, and emails are removed or blocked.
          </span>
        </label>
      </FieldBubble>

      {askBirthYear && (
        <FieldBubble field="birth" nudge={nudge}>
          <label className="block">
            <span className="label">Birth year</span>
            <input
              className="field num sm:max-w-[200px]"
              value={birthYear}
              onChange={(e) => { setBirthYear(e.target.value.replace(/\D/g, '')); clear('birth'); }}
              inputMode="numeric"
              autoComplete="bday-year"
              maxLength={4}
              required
            />
            <span className="hint mt-1 block">Private, and saved once. Hosts and guests are always within 20 years of each other.</span>
          </label>
        </FieldBubble>
      )}

      <FieldBubble field="adult" nudge={nudge} pointer={9}>
        <label className="flex items-start gap-2.5 text-sm text-ink">
          <input type="checkbox" checked={adult} onChange={(e) => { setAdult(e.target.checked); clear('adult'); }} className="check mt-px" />
          I am 18 or older and I will meet only at public venues.
        </label>
      </FieldBubble>

      <Turnstile key={tsKey} onToken={setToken} />
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      <button
        type="submit"
        className="btn-primary"
        disabled={busy !== null}
      >
        {busy === 'save' ? 'Saving' : card ? 'Save card' : 'Post my intro card'}
      </button>
    </form>
  );
}
