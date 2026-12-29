'use client';

import { useT } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, ChevronDown } from 'lucide-react';
import { FieldBubble, useFieldBubble } from '@/components/feedback/FieldBubble';
import { Turnstile, ensureBotToken } from '@/components/forms/Turnstile';
import { showBanner } from '@/lib/feedback/banner';
import { postJson } from '@/lib/client/api';
import { CHIPS, LANGUAGES, LIMITS, MARKETS, type CitySlug } from '@/lib/markets';
import type { IntroCardRow } from '@/lib/board/types';

const FIELDS = ['name', 'city', 'district', 'status', 'looking', 'languages', 'intro', 'adult'] as const;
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

export function IntroCardEditor({ card, photoUrl }: { card: IntroCardRow | null; photoUrl: string | null }) {
  const router = useRouter();
  const t = useT();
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
      setError(t(m === 'size' ? 'That photo is too large.' : m && m !== 'upload' && m !== 'canvas' ? m : 'Could not use that photo.'));
    } finally {
      setBusy(null);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return show('name', t('Add your first name or a nickname'));
    if (!district) return show('district', t('Pick a district first'));
    if (looking.length === 0) return show('looking', t('Pick one or two'));
    if (langs.length === 0) return show('languages', t('Pick at least one language'));
    if (!intro.trim()) return show('intro', t('Write a short intro first'));
    if (!adult) return show('adult', t("Please confirm you're 18+ first"));
    setBusy('save');
    const activeToken = await ensureBotToken(token);
    if (!activeToken) {
      setBusy(null);
      return setError(t('Please complete the bot check.'));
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
    if (!r.ok) return isField(r.field) ? show(r.field, r.error) : setError(r.error);
    if (card) showBanner({ title: t('Intro card saved') });
    else showBanner({ icon: 'card', title: t('Your card is live for 7 days'), preview: t('Next: post a meetup'), href: '/meetups/new' });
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
                alt={t('Your intro card photo')}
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
              <T>{busy === 'photo' ? 'Preparing' : preview ? 'Change photo' : 'Add a photo'}</T>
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
                <T>Remove photo</T>
              </button>
            )}
          </div>
          <p className="hint"><T>One clear photo of you. Re-encoded in your browser; location and camera data are removed.</T></p>
        </div>
      </div>

      <FieldBubble field="name" nudge={nudge}>
        <label className="block">
          <span className="label"><T>First name or nickname</T></span>
          <input className="field" value={name} maxLength={LIMITS.displayName} onChange={(e) => { setName(e.target.value); clear('name'); }} required />
        </label>
      </FieldBubble>

      <div className="grid gap-4 sm:grid-cols-2">
        <FieldBubble field="city" nudge={nudge}>
          <label className="block">
            <span className="label"><T>City</T></span>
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
                  <option key={m.slug} value={m.slug}>{t(m.name)}</option>
                ))}
              </select>
              <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            </div>
          </label>
        </FieldBubble>
        <FieldBubble field="district" nudge={nudge}>
          <label className="block">
            <span className="label"><T>District</T></span>
            <div className="relative">
              <select
                className="field field-select"
                value={district}
                onChange={(e) => { setDistrict(e.target.value); clear('district'); }}
                required
              >
                <option value=""><T>Pick a district</T></option>
                {market.districts.map((d) => (
                  <option key={d} value={d}>{t(d)}</option>
                ))}
              </select>
              <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            </div>
          </label>
        </FieldBubble>
      </div>

      <FieldBubble field="status" nudge={nudge}>
        <fieldset>
          <legend className="label"><T>Status</T></legend>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="chip" aria-pressed={status === 'living_here'} onClick={() => setStatus('living_here')}><T>Living here</T></button>
            <button type="button" className="chip" aria-pressed={status === 'visiting'} onClick={() => setStatus('visiting')}><T>Visiting</T></button>
            {status === 'visiting' && (
              <input type="month" className="field num w-auto" value={month} onChange={(e) => setMonth(e.target.value)} aria-label={t('Visiting month (optional)')} />
            )}
          </div>
        </fieldset>
      </FieldBubble>

      <FieldBubble field="looking" nudge={nudge}>
        <fieldset>
          <legend className="label"><T>Looking for (up to 2)</T></legend>
          <div className="flex flex-wrap gap-2">
            {CHIPS.map((c) => (
              <button key={c.key} type="button" className="chip" aria-pressed={looking.includes(c.key)} onClick={() => { setLooking((l) => toggle(l, c.key, LIMITS.lookingForMax)); clear('looking'); }}>
                <T>{c.label}</T>
              </button>
            ))}
          </div>
        </fieldset>
      </FieldBubble>

      <FieldBubble field="languages" nudge={nudge}>
        <fieldset>
          <legend className="label"><T>Languages (up to 3)</T></legend>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <button key={l} type="button" className="chip" aria-pressed={langs.includes(l)} onClick={() => { setLangs((x) => toggle(x, l, LIMITS.languagesMax)); clear('languages'); }}>
                <T>{l}</T>
              </button>
            ))}
          </div>
        </fieldset>
      </FieldBubble>

      <FieldBubble field="intro" nudge={nudge}>
        <label className="block">
          <span className="label"><T>Short intro</T></span>
          <textarea className="field min-h-[84px]" value={intro} maxLength={LIMITS.intro} onChange={(e) => { setIntro(e.target.value); clear('intro'); }} placeholder={t('Remote designer, new to Lahug. Looking for a quiet cafe crew and weekend walks.')} />
          <span className="hint">
            <span className="num">{intro.length}/{LIMITS.intro}</span> <T>Links, handles, phone numbers, and emails are removed or blocked.</T>
          </span>
        </label>
      </FieldBubble>

      <FieldBubble field="adult" nudge={nudge} pointer={9}>
        <label className="flex items-start gap-2.5 text-sm text-ink">
          <input type="checkbox" checked={adult} onChange={(e) => { setAdult(e.target.checked); clear('adult'); }} className="check mt-px" />
          <T>I am 18 or older and I will meet only at public venues.</T>
        </label>
      </FieldBubble>

      <Turnstile key={tsKey} onToken={setToken} />
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      <button
        type="submit"
        className="btn-primary"
        disabled={busy !== null}
      >
        <T>{busy === 'save' ? 'Saving' : card ? 'Save card' : 'Post my intro card'}</T>
      </button>
    </form>
  );
}
