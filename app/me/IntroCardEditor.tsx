'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, ChevronDown } from 'lucide-react';
import { Turnstile, ensureBotToken } from '@/components/forms/Turnstile';
import { postJson } from '@/lib/client/api';
import { CHIPS, LANGUAGES, LIMITS, MARKETS, type CitySlug } from '@/lib/markets';
import type { IntroCardRow } from '@/lib/board/types';

const MAX_SIDE = 1080;
const MAX_BYTES = 1024 * 1024;

/**
 * Re-encodes the chosen photo to WebP on a canvas. Drawing to a canvas drops every metadata chunk (EXIF, GPS, XMP), so
 * the upload carries pixels only. Orientation is applied first so the photo is upright.
 */
async function toWebp(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const q of [0.82, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', q));
    if (!blob || blob.type !== 'image/webp') throw new Error('webp');
    if (blob.size <= MAX_BYTES) return blob;
  }
  throw new Error('size');
}

export function IntroCardEditor({ card, photoUrl }: { card: IntroCardRow | null; photoUrl: string | null }) {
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
  const [adult, setAdult] = useState(Boolean(card));
  const [token, setToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [busy, setBusy] = useState<null | 'photo' | 'save'>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const market = MARKETS.find((m) => m.slug === city) ?? MARKETS[0];
  const toggle = (list: string[], v: string, max: number) => (list.includes(v) ? list.filter((x) => x !== v) : list.length >= max ? list : [...list, v]);

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy('photo');
    try {
      const blob = await toWebp(file);
      const form = new FormData();
      form.set('photo', new File([blob], 'photo.webp', { type: 'image/webp' }));
      const res = await fetch('/api/intro/photo', { method: 'POST', body: form });
      const data = (await res.json().catch(() => ({}))) as { path?: string; error?: string };
      if (!res.ok || !data.path) throw new Error(data.error || 'upload');
      setPhoto(data.path);
      updatePreviewBlob(URL.createObjectURL(blob));
    } catch (e) {
      const m = e instanceof Error ? e.message : '';
      setError(m === 'webp' ? 'This browser cannot prepare the photo. Try another browser.' : m === 'size' ? 'That photo is too large.' : m && m !== 'upload' && m !== 'canvas' ? m : 'Could not use that photo.');
    } finally {
      setBusy(null);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (!adult) return setError('Confirm you are 18 or older.');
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
      turnstile: activeToken,
    });
    setBusy(null);
    setToken(null);
    setTsKey((k) => k + 1);
    if (!r.ok) return setError(r.error);
    setSaved(true);
    router.refresh();
  };

  return (
    <form onSubmit={save} className="space-y-5" noValidate>
      <div className="flex items-center gap-4">
        <div className="relative h-24 w-24 flex-none overflow-hidden rounded-full border border-ink/[0.08] bg-accent-tint">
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

      <label className="block">
        <span className="label">First name or nickname</span>
        <input className="field" value={name} maxLength={LIMITS.displayName} onChange={(e) => setName(e.target.value)} required />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">City</span>
          <div className="relative">
            <select
              className="h-11 w-full cursor-pointer appearance-none rounded-[8px] border-0 bg-[#0D1B1E]/[0.045] pl-3 pr-9 text-[16px] text-ink transition-colors duration-150 hover:bg-[#0D1B1E]/[0.07] focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#355E54]/40 sm:text-[14px]"
              value={city}
              onChange={(e) => {
                setCity(e.target.value as CitySlug);
                setDistrict('');
              }}
            >
              {MARKETS.map((m) => (
                <option key={m.slug} value={m.slug}>{m.name}</option>
              ))}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          </div>
        </label>
        <label className="block">
          <span className="label">District</span>
          <div className="relative">
            <select
              className="h-11 w-full cursor-pointer appearance-none rounded-[8px] border-0 bg-[#0D1B1E]/[0.045] pl-3 pr-9 text-[16px] text-ink transition-colors duration-150 hover:bg-[#0D1B1E]/[0.07] focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#355E54]/40 sm:text-[14px]"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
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
      </div>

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

      <fieldset>
        <legend className="label">Looking for (up to 2)</legend>
        <div className="flex flex-wrap gap-2">
          {CHIPS.map((c) => (
            <button key={c.key} type="button" className="chip" aria-pressed={looking.includes(c.key)} onClick={() => setLooking((l) => toggle(l, c.key, LIMITS.lookingForMax))}>
              {c.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Languages (up to 3)</legend>
        <div className="flex flex-wrap gap-2">
          {LANGUAGES.map((l) => (
            <button key={l} type="button" className="chip" aria-pressed={langs.includes(l)} onClick={() => setLangs((x) => toggle(x, l, LIMITS.languagesMax))}>
              {l}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="label">Short intro</span>
        <textarea className="field min-h-[84px]" value={intro} maxLength={LIMITS.intro} onChange={(e) => setIntro(e.target.value)} placeholder="Remote designer, new to Lahug. Looking for a quiet cafe crew and weekend walks." />
        <span className="hint">
          <span className="num">{intro.length}/{LIMITS.intro}</span> Links, handles, phone numbers, and emails are removed or blocked.
        </span>
      </label>

      <label className="flex items-start gap-2 text-sm text-ink">
        <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-0.5 accent-[#326273]" />
        I am 18 or older and I will meet only at public venues.
      </label>

      <Turnstile key={tsKey} onToken={setToken} />
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      {saved && (
        <div className="post-confirm flex flex-wrap items-center justify-between gap-3 p-3.5" role="status">
          <div className="flex items-center gap-3">
            <span className="post-confirm-badge" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                <path d="M4.5 10.5L8.2 14.2L15.5 6.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="post-confirm-copy text-sm font-medium text-ink">
              {card ? 'Intro card saved.' : 'Posted. Your card is live for 7 days.'}
            </span>
          </div>
          <Link href="/meetups/new" className="link-quiet text-sm">
            Post a meetup
          </Link>
        </div>
      )}
      <button
        type="submit"
        className="inline-flex items-center justify-center whitespace-nowrap leading-none font-semibold text-[14px] tracking-[-0.01em] h-10 px-6 rounded-full bg-[#D5E8E0] text-[#0D1B1E] ring-1 ring-inset ring-[#8EAF9D]/45 hover:bg-[#C1E3D8] hover:ring-[#7AA18E]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#355E54]/40 transition-colors duration-150 active:scale-[0.98] antialiased disabled:opacity-60 disabled:cursor-not-allowed"
        disabled={busy !== null}
      >
        {busy === 'save' ? 'Saving' : card ? 'Save card' : 'Post my intro card'}
      </button>
    </form>
  );
}
