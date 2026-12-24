'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { Bell, CalendarCheck, CalendarClock, CalendarX, IdCard, MessageCircle, MessageSquare, UserPlus } from 'lucide-react';
import { EASE } from '@/components/motion/MotionProvider';
import { bannerQueue, bannerServerQueue, dismissBanner, subscribeBanner, type Banner } from '@/lib/feedback/banner';

const ICONS = { seat: UserPlus, approved: CalendarCheck, note: MessageSquare, card: IdCard, moved: CalendarClock, cancelled: CalendarX, hello: MessageCircle, update: Bell } as const;
const COMPACT_MS = 2800;
const CARD_MS = 6000;

/**
 * The one in-app banner, mounted in the root layout. It slides out from under the header and stops just below it,
 * so it never covers the logo, the nav or an open menu, nor bottom buttons or the keyboard. One shows at a time; the rest
 * wait their turn. The offset is the header's height in SiteHeader (h-16 and its 1px line) plus the notch.
 */
export function TopBanner() {
  const queue = useSyncExternalStore(subscribeBanner, bannerQueue, bannerServerQueue);
  const current = queue[0];
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[calc(4rem+1px+env(safe-area-inset-top,0px))] z-[35] flex justify-center px-3 pt-2.5"
    >
      <AnimatePresence mode="wait">{current && <BannerCard key={current.id} banner={current} more={queue.length > 1} />}</AnimatePresence>
    </div>
  );
}

function BannerCard({ banner, more }: { banner: Banner; more: boolean }) {
  const rich = Boolean(banner.preview || banner.href);
  const [held, setHeld] = useState(false);
  const dragged = useRef(false);
  const close = () => dismissBanner(banner.id);

  // Leaves by itself, sooner when another is waiting. A pointer or keyboard focus on it holds it open.
  useEffect(() => {
    if (held) return;
    const id = window.setTimeout(() => dismissBanner(banner.id), rich && !more ? CARD_MS : COMPACT_MS);
    return () => window.clearTimeout(id);
  }, [banner.id, held, more, rich]);

  const Icon = ICONS[banner.icon ?? 'card'];
  const body = rich ? (
    <>
      {banner.photo ? (
        /* A signed, short-lived URL to a private bucket: a plain img keeps it out of the image optimizer's cache. */
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src={banner.photo} alt="" className="host-avatar" draggable={false} data-protect-photo />
      ) : (
        <span className="host-avatar-fallback" aria-hidden="true"><Icon className="h-5 w-5 text-accent" /></span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-semibold text-ink">{banner.title}</span>
        {banner.preview && <span className="mt-0.5 block truncate text-[13px] text-muted">{banner.preview}</span>}
      </span>
    </>
  ) : (
    <>
      <span className="post-confirm-badge" aria-hidden="true">
        <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
          <path d="M4.5 10.5L8.2 14.2L15.5 6.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="min-w-0 text-[14px] font-medium text-ink">{banner.title}</span>
    </>
  );
  const row = `flex items-center gap-3 ${rich ? 'w-full p-3' : 'py-2 pl-2.5 pr-4'}`;

  return (
    <m.div
      drag="y"
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0.9, bottom: 0.08 }}
      onDragStart={() => {
        dragged.current = true;
        setHeld(true);
      }}
      onDragEnd={(_, info) => {
        setHeld(false);
        if (info.offset.y < -24 || info.velocity.y < -300) close();
        // The click that ends a drag arrives after this: let it pass before links work again.
        window.setTimeout(() => {
          dragged.current = false;
        }, 60);
      }}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && !dragged.current && setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      onKeyDown={(e) => e.key === 'Escape' && close()}
      initial={{ opacity: 0, y: -72 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -72, transition: { duration: 0.2, ease: EASE } }}
      transition={{ duration: 0.24, ease: EASE }}
      className={`pointer-events-auto cursor-grab select-none overflow-hidden rounded-[8px] border border-sage-line bg-card active:cursor-grabbing ${rich ? 'w-full max-w-[400px]' : 'max-w-full'}`}
    >
      {banner.href ? (
        <Link
          href={banner.href}
          draggable={false}
          className={`${row} transition-colors hover:bg-accent-tint focus-visible:outline-offset-[-2px]`}
          onClick={(e) => {
            if (dragged.current) return e.preventDefault();
            close();
          }}
        >
          {body}
        </Link>
      ) : (
        <div className={row}>{body}</div>
      )}
    </m.div>
  );
}
