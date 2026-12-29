'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { User } from 'lucide-react';
import { T } from '@/components/i18n/T';
import { useNotices } from '@/components/notifications/NoticeList';
import { postJson } from '@/lib/client/api';
import { localePath } from '@/lib/i18n/site';
import { useSite, useSitePath, useT } from '@/lib/i18n/siteClient';

const ITEM =
  'flex w-full items-center whitespace-nowrap rounded-[6px] px-3 py-2 text-left text-[14px] font-medium text-ink transition-colors hover:bg-accent-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent';

/**
 * Compact desktop account menu button beside the notification bell (signed-in members only).
 * Matches the circular 36px bell button using the member's intro-card photo, initial, or a subtle user glyph.
 * Mobile keeps using the hamburger menu without adding extra header chrome.
 */
export function AccountMenu() {
  const pathname = useSitePath();
  const { locale } = useSite();
  const t = useT();
  const { me } = useNotices();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const [brokenAvatar, setBrokenAvatar] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const open = openOn === pathname;
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !wrapRef.current?.contains(e.target as Node) && setOpenOn(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpenOn(null);
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const showPhoto = Boolean(me?.avatar && brokenAvatar !== me.avatar);
  const active = (href: string) => pathname === href || pathname.startsWith(href + '/');

  return (
    <div
      ref={wrapRef}
      className="relative hidden lg:inline-flex"
      onBlur={(e) => {
        if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpenOn(null);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={t('Account')}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpenOn(open ? null : pathname)}
        className="relative inline-flex h-9 w-9 flex-none cursor-pointer items-center justify-center overflow-hidden rounded-full bg-ink/[0.05] text-[13px] font-bold leading-none tracking-[-0.02em] text-ink transition-[background-color,box-shadow,transform] duration-200 hover:bg-ink/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent active:scale-[0.98]"
      >
        {showPhoto ? (
          /* A signed, short-lived URL to a private bucket: a plain img keeps it out of the image optimizer's cache. */
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={me!.avatar!}
            alt=""
            className="h-full w-full object-cover"
            draggable={false}
            data-protect-photo
            onError={() => setBrokenAvatar(me!.avatar)}
          />
        ) : me?.initial ? (
          <span aria-hidden="true" className="select-none">{me.initial}</span>
        ) : (
          <User aria-hidden className="h-4 w-4" />
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t('Account')}
          className="motion-scale absolute right-0 top-[calc(100%+10px)] z-50 w-max min-w-[184px] max-w-[240px] origin-top-right rounded-[8px] border border-sage-line bg-white p-1.5"
        >
          <Link
            href="/me"
            role="menuitem"
            onClick={() => setOpenOn(null)}
            aria-current={active('/me') ? 'page' : undefined}
            className={`${ITEM} ${active('/me') ? 'bg-accent-tint/70 font-semibold text-accent-strong' : ''}`}
          >
            <T>My board</T>
          </Link>
          <Link
            href="/plus"
            role="menuitem"
            onClick={() => setOpenOn(null)}
            aria-current={active('/plus') ? 'page' : undefined}
            className={`${ITEM} ${active('/plus') ? 'bg-accent-tint/70 font-semibold text-accent-strong' : ''}`}
          >
            <T>Local Pass</T>
          </Link>
          <div className="my-1 border-t border-hairline/50" role="separator" />
          <button
            type="button"
            role="menuitem"
            disabled={signingOut}
            onClick={async () => {
              setSigningOut(true);
              await postJson('/api/auth/sign-out');
              window.location.assign(localePath('/', locale));
            }}
            className={`${ITEM} cursor-pointer text-ink-soft hover:text-ink disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <T>{signingOut ? 'Signing out' : 'Sign out'}</T>
          </button>
        </div>
      )}
    </div>
  );
}

export default AccountMenu;
