'use client';

import { useT } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Sheet } from '@/components/feedback/Sheet';
import { isCitySlug, type CitySlug } from '@/lib/markets';

type ChannelKey = 'telegram' | 'line' | 'messenger' | 'whatsapp' | 'viber' | 'sms';

const CHANNEL_LABELS: Record<ChannelKey, string> = {
  telegram: 'Telegram',
  line: 'LINE',
  messenger: 'Messenger',
  whatsapp: 'WhatsApp',
  viber: 'Viber',
  sms: 'SMS',
};

/** Official brand SVG glyphs and share/copy/SMS icons: monochrome site accent (ink on hover) with balanced editorial weight. */
function ChannelIcon({ kind, className: cls = 'h-9 w-9 flex-none text-accent transition-colors group-hover:text-ink' }: { kind: ChannelKey | 'copy' | 'copied' | 'share'; className?: string }) {
  if (kind === 'line') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
      </svg>
    );
  }
  if (kind === 'messenger') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2.25c-5.48 0-9.75 4-9.75 9.38 0 2.81 1.17 5.25 3.07 6.97.16.14.25.34.26.55l.05 1.72c.02.55.59.91 1.09.69l1.93-.85c.16-.08.35-.1.53-.05.88.24 1.81.37 2.82.37 5.48 0 9.75-4 9.75-9.4S17.48 2.25 12 2.25zm0 17.06c-.85 0-1.69-.12-2.47-.34a1.55 1.55 0 00-1.09.1l-1.32.58-.03-1.08a1.55 1.55 0 00-.51-1.1c-1.6-1.45-2.53-3.51-2.53-5.84 0-4.47 3.48-7.65 7.95-7.65s7.95 3.18 7.95 7.65-3.48 7.68-7.95 7.68zm4.45-9.95l-2.85 3.01a.52.52 0 01-.71.03l-2.08-1.56a1.3 1.3 0 00-1.88.35L6.27 15.4c-.29.45.26.95.68.63l2.85-3.01a.52.52 0 01.71-.03l2.08 1.56c.6.45 1.46.3 1.88-.35l2.66-4.21c.29-.45-.26-.95-.68-.63z" />
      </svg>
    );
  }
  if (kind === 'telegram') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M20.72 4.63L3.16 11.4c-1.15.46-1.14 1.11-.21 1.4l4.51 1.41 10.43-6.58c.49-.3.95-.14.57.2l-8.45 7.63-.31 4.58c.46 0 .66-.21.92-.46l2.2-2.14 4.58 3.38c.84.47 1.45.23 1.66-.78l3-14.12c.31-1.23-.47-1.79-1.34-1.29z" />
      </svg>
    );
  }
  if (kind === 'whatsapp') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M17.3 14.32c-.28-.14-1.68-.83-1.94-.92-.26-.1-.45-.14-.64.14-.19.29-.73.92-.9 1.11-.16.19-.34.21-.62.07-.29-.14-1.21-.45-2.3-1.42-.85-.75-1.42-1.69-1.59-1.98-.17-.29-.02-.44.12-.58.13-.13.29-.34.43-.5.14-.17.19-.29.28-.48.1-.19.05-.36-.02-.5-.07-.14-.64-1.55-.88-2.12-.23-.56-.47-.48-.64-.49h-.55c-.19 0-.5.07-.76.36-.26.29-1 1-1 2.4s1.02 2.76 1.17 2.95c.14.19 2.02 3.08 4.89 4.32.68.3 1.21.47 1.63.61.69.21 1.31.18 1.8.11.55-.08 1.68-.68 1.92-1.35.23-.67.23-1.24.16-1.35-.07-.12-.26-.19-.55-.34zM12.04 2.25c-5.32 0-9.65 4.33-9.65 9.65 0 1.7.45 3.36 1.29 4.82L2.3 21.75l5.13-1.34a9.61 9.61 0 004.61 1.18c5.32 0 9.65-4.33 9.65-9.65 0-2.58-1-5-2.83-6.83a9.58 9.58 0 00-6.82-2.86zm0 17.68c-1.44 0-2.85-.39-4.09-1.12l-.29-.17-3.04.8.81-2.96-.19-.3a7.98 7.98 0 01-1.23-4.27c0-4.42 3.6-8.02 8.03-8.02 2.14 0 4.16.84 5.67 2.35a7.97 7.97 0 012.35 5.68c0 4.42-3.6 8.01-8.02 8.01z" />
      </svg>
    );
  }
  if (kind === 'viber') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2.35c-5.38 0-9.4 3.55-9.4 8.78 0 2.58 1.07 4.82 2.9 6.32v3.2c0 .48.55.75.93.45l2.7-2.12c.91.22 1.88.34 2.87.34 5.38 0 9.4-3.56 9.4-8.79 0-5.22-4.02-8.18-9.4-8.18zm0 15.27c-.93 0-1.84-.12-2.68-.36a1.1 1.1 0 00-.98.19l-1.56 1.22v-1.76c0-.37-.17-.71-.46-.94-1.5-1.18-2.32-2.89-2.32-4.84 0-4.27 3.27-7.08 7.7-7.08s7.7 2.41 7.7 6.48c0 4.28-3.27 7.09-7.4 7.09zm4.18-4.27c-.35-.29-1.3-.87-1.66-1.01-.36-.14-.62-.12-.85.19-.22.3-.57.73-.72.87-.15.14-.31.17-.57.05a6.9 6.9 0 01-2.05-1.27 7.6 7.6 0 01-1.41-1.75c-.14-.26-.02-.4.12-.54.12-.12.27-.3.4-.46.13-.15.18-.26.27-.44.09-.18.04-.33-.02-.47-.06-.13-.58-1.42-.8-1.94-.2-.5-.42-.43-.58-.44h-.5c-.18 0-.46.06-.7.33-.24.26-.91.9-.91 2.18s.93 2.52 1.07 2.7c.13.18 1.84 2.81 4.46 3.94 1.65.72 2.31.78 3.13.65.51-.08 1.54-.63 1.75-1.24.22-.61.22-1.13.15-1.24-.06-.11-.24-.18-.58-.41zm-3.68-7.48a.52.52 0 000 1.04c2.12 0 3.84 1.72 3.84 3.84a.52.52 0 101.04 0 4.89 4.89 0 00-4.88-4.88zm0 1.92a.52.52 0 000 1.04c1.06 0 1.92.86 1.92 1.92a.52.52 0 101.04 0 2.96 2.96 0 00-2.96-2.96z" />
      </svg>
    );
  }
  if (kind === 'sms') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2.5C6.48 2.5 2 6.42 2 11.25c0 2.56 1.26 4.86 3.27 6.46-.14 1.38-.78 2.6-1.45 3.4-.23.28-.03.7.33.67 1.8-.14 3.63-.77 4.96-1.56.92.25 1.89.38 2.89.38 5.52 0 10-3.92 10-8.75S17.52 2.5 12 2.5zM8 10a1.35 1.35 0 100 2.7A1.35 1.35 0 008 10zm4 0a1.35 1.35 0 100 2.7 1.35 1.35 0 000-2.7zm4 0a1.35 1.35 0 100 2.7 1.35 1.35 0 000-2.7z"
        />
      </svg>
    );
  }
  if (kind === 'share') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v12" />
        <path d="M7.5 7.5L12 3l4.5 4.5" />
        <path d="M5 14v5a2 2 0 002 2h10a2 2 0 002-2v-5" />
      </svg>
    );
  }
  if (kind === 'copied') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    );
  }
  return (
    <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
    </svg>
  );
}

/** Each city's popular messaging apps plus SMS. Everything else is one tap away under More apps. */
export const CITY_CHANNELS: Record<CitySlug, readonly ChannelKey[]> = {
  manila: ['messenger', 'viber', 'whatsapp', 'sms'],
  'cebu-city': ['messenger', 'viber', 'whatsapp', 'sms'],
  'phnom-penh': ['telegram', 'messenger', 'whatsapp', 'sms'],
  bangkok: ['line', 'messenger', 'whatsapp', 'sms'],
  'chiang-mai': ['line', 'messenger', 'whatsapp', 'sms'],
};
const DEFAULT_CHANNELS: readonly ChannelKey[] = ['messenger', 'whatsapp', 'telegram', 'sms'];
const channelsFor = (city?: string | null) => (city && isCitySlug(city) ? CITY_CHANNELS[city] : DEFAULT_CHANNELS);

function useHasNativeShare(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => typeof navigator !== 'undefined' && typeof navigator.share === 'function',
    () => false,
  );
}

function isAppleMobile(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const el = document.createElement('textarea');
      el.value = value;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand('copy');
      el.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function openPopup(href: string) {
  window.open(href, '_blank', 'noopener,noreferrer');
}

async function triggerChannel(channel: ChannelKey, url: string, text: string, onNote: (msg: string) => void) {
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(text);
  const combined = encodeURIComponent(`${text} ${url}`);

  if (channel === 'line') {
    openPopup(`https://social-plugins.line.me/lineit/share?url=${encodedUrl}&text=${encodedText}`);
    return;
  }
  if (channel === 'telegram') {
    openPopup(`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`);
    return;
  }
  if (channel === 'whatsapp') {
    openPopup(`https://wa.me/?text=${combined}`);
    return;
  }
  if (channel === 'messenger') {
    if (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
      window.location.href = `fb-messenger://share/?link=${encodedUrl}`;
      return;
    }
    const copied = await copyText(url);
    openPopup('https://www.messenger.com/');
    onNote(copied ? 'Link copied. Paste it into Messenger.' : 'Opened Messenger.');
    return;
  }
  if (channel === 'viber') {
    const mobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (!mobile) {
      await copyText(url);
    }
    window.location.href = `viber://forward?text=${combined}`;
    if (!mobile) {
      onNote('Opening Viber (link also copied).');
    }
    return;
  }
  if (channel === 'sms') {
    const sep = isAppleMobile() ? '&' : '?';
    window.location.href = `sms:${sep}body=${combined}`;
  }
}

const CHANNEL_BTN =
  'group inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[8px] text-ink transition-colors hover:bg-accent-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent active:scale-[0.96]';
const MAIN_BTN =
  'group inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[8px] border border-sage-line bg-white px-3 text-[13px] font-semibold text-ink transition-colors hover:border-accent hover:bg-accent-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent active:scale-[0.98]';

/** Copy link and the device share sheet first, then uniform icon-only monochrome buttons for the city's popular apps plus SMS. */
function ShareActions({ city, target }: { city: string | null; target: () => { url: string; title: string; text: string } }) {
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const hasNativeShare = useHasNativeShare();
  const t = useT();
  return (
    <div className="space-y-2.5">
      <div className="flex gap-2">
        <button
          type="button"
          className={MAIN_BTN}
          onClick={async () => {
            const ok = await copyText(target().url);
            if (ok) {
              setCopied(true);
              setTimeout(() => setCopied(false), 2200);
            }
            setNote(ok ? null : 'Could not copy link.');
          }}
        >
          <ChannelIcon kind={copied ? 'copied' : 'copy'} className="h-4 w-4 flex-none text-accent transition-colors group-hover:text-ink" />
          <span aria-live="polite"><T>{copied ? 'Copied' : 'Copy link'}</T></span>
        </button>
        {hasNativeShare && (
          <button
            type="button"
            className={MAIN_BTN}
            onClick={async () => {
              const { url, title, text } = target();
              try {
                await navigator.share({ title, text, url });
              } catch {
                // Closed without sharing.
              }
            }}
          >
            <ChannelIcon kind="share" className="h-4 w-4 flex-none text-accent transition-colors group-hover:text-ink" />
            <span><T>More apps</T></span>
          </button>
        )}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {channelsFor(city).map((ch) => (
          <button
            key={ch}
            type="button"
            className={CHANNEL_BTN}
            aria-label={t('Share on {app}', { app: CHANNEL_LABELS[ch] })}
            title={t('Share on {app}', { app: CHANNEL_LABELS[ch] })}
            onClick={() => {
              const { url, text } = target();
              void triggerChannel(ch, url, text, setNote);
            }}
          >
            <ChannelIcon kind={ch} />
          </button>
        ))}
      </div>
      {note && (
        <p role="status" className="text-xs text-accent-strong">
          {t(note)}
        </p>
      )}
    </div>
  );
}

/** Board share menu for /, /cities, /cities/[slug] and /meetups. */
export function ShareBoardButton({
  city,
  cityName,
  label = "Share this week's board",
  pathOverride,
}: {
  city: string | null;
  cityName: string | null;
  label?: string;
  pathOverride?: string;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  /** Phones get a bottom sheet, wider screens a menu under the button. Decided when it opens. */
  const [asSheet, setAsSheet] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const [alignRight, setAlignRight] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const getShareTarget = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://meetin.asia';
    const url = pathOverride ? `${origin}${pathOverride}` : city ? `${origin}/cities/${city}` : `${origin}/meetups`;
    const title = cityName ? `Open meetups in ${cityName} | Meet in Asia` : 'Open meetups | Meet in Asia';
    const text = cityName
      ? `Open public meetups in ${cityName} on Meet in Asia:`
      : 'Open public meetups in Metro Manila, Cebu, Phnom Penh, Bangkok, and Chiang Mai on Meet in Asia:';
    return { url, title, text };
  };

  const menu = (
    <>
      <p className="mb-2.5 text-xs font-semibold text-ink">{cityName ? t('Share {city} board', { city: t(cityName) }) : t('Share open meetups')}</p>
      <ShareActions city={city} target={getShareTarget} />
    </>
  );

  return (
    <div
      ref={wrapRef}
      className="relative inline-block"
      onBlur={(e) => {
        // Keyboard focus moving on (for example to the Time filter) closes this menu, so only one is ever open.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        type="button"
        onClick={() => {
          if (!open && wrapRef.current && typeof window !== 'undefined') {
            const rect = wrapRef.current.getBoundingClientRect();
            // Open inward from the right half of the page, so the menu stays inside the content column.
            setAsSheet(window.innerWidth < 640);
            setAlignRight(rect.left + rect.width / 2 > window.innerWidth / 2 && rect.right >= 320);
          }
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        className="btn-secondary"
      >
        {t(label)}
      </button>
      <Sheet open={open && asSheet} onClose={close} label={t('Share')}>
        {menu}
      </Sheet>
      {open && !asSheet && (
        <div
          className={`motion-scale absolute z-30 mt-2 w-[min(328px,calc(100vw-2.5rem))] rounded-[8px] border border-sage-line bg-white p-3.5 ${
            alignRight ? 'right-0 origin-top-right' : 'left-0 origin-top-left'
          }`}
        >
          {menu}
        </div>
      )}
    </div>
  );
}

/** The same share choices, open on a meetup's own page. */
export function ShareMeetupPanel({
  meetupId,
  title,
  place,
  city,
  cityLabel,
  when,
}: {
  meetupId: string;
  title: string;
  place: string;
  city: string;
  cityLabel: string;
  when: string;
}) {
  const target = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://meetin.asia';
    return { url: `${origin}/meetups/${meetupId}`, title, text: `${title} at ${place} (${cityLabel}, ${when}):` };
  };
  return (
    <div className="card space-y-3 p-5">
      <p className="text-sm font-semibold text-ink"><T>Share this meetup</T></p>
      <ShareActions city={city} target={target} />
    </div>
  );
}
