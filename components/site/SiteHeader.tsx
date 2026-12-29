'use client';

import { useSitePath, useT } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import { LanguageGlobe, LanguageSelect } from '@/components/i18n/LanguageSelect';
import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, m } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { EASE } from '@/components/motion/MotionProvider';
import { Wordmark } from '@/components/site/Wordmark';
import { useSignedIn } from '@/lib/client/useSignedIn';
import { SearchBox } from '@/components/site/SearchBox';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { AccountMenu } from '@/components/account/AccountMenu';

const LINKS = [
  { href: '/cities', label: 'Cities' },
  { href: '/meetups', label: 'Meetups' },
  { href: '/safety', label: 'Safety' },
];

/**
 * The one sticky header, clean and flat: the lowercase wordmark left, a white rounded-full meetup search (h-9),
 * bare text links (the active route in the accent with a 2px underline), and one quiet outline CTA (h-9), all on one exact
 * horizontal midline. Signed out, a bare Sign in link sits beside Join (in the menu on small screens).
 */
export function SiteHeader() {
  const session = useSignedIn();
  const t = useT();
  const signedIn = session === true;
  // Until the page wakes up, a member sees a blank here instead of Join (globals.css).
  const pending = session === null ? 'auth-pending' : '';
  const pathname = useSitePath();
  // The menu belongs to the page it was opened on, so it closes by itself on navigation.
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const menuOpen = menuFor === pathname;
  const setMenuOpen = (open: boolean | ((v: boolean) => boolean)) =>
    setMenuFor((cur) => {
      const next = typeof open === 'function' ? open(cur === pathname) : open;
      return next ? pathname : null;
    });

  // The short label starts the long one in every language, so the rest can be left out on small phones.
  const [post, postLong] = [t('Post'), t('Post a meetup')];
  const cta = signedIn ? { href: '/meetups/new', label: post, rest: postLong.startsWith(post) ? postLong.slice(post.length) : '' } : { href: '/join', label: t('Join'), rest: '' };
  // Pages with their own solid Post a meetup button (or the form itself), so the header does not repeat it.
  const ownPost = pathname === '/' || pathname === '/me' || pathname === '/meetups' || pathname === '/meetups/new' || pathname.startsWith('/cities/') || pathname.startsWith('/members/');
  const showCta = !(signedIn && ownPost);
  const active = (href: string) => pathname === href || pathname.startsWith(href + '/');

  return (
    <header className="sticky top-0 z-40 border-b border-hairline/50 bg-canvas pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-[1160px] items-center gap-4 px-5 sm:px-8">
        <div className="flex flex-none items-center xl:w-[220px]">
          <Wordmark />
        </div>

        <div className="hidden min-w-0 flex-1 justify-center md:flex">
          <div className="w-full max-w-[420px]">
            <SearchBox />
          </div>
        </div>

        <nav aria-label={t('Main')} className={`ml-auto hidden flex-none items-center gap-5 whitespace-nowrap lg:flex lg:pl-2 xl:gap-6 ${pending}`}>
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              prefetch={true}
              aria-current={active(l.href) ? 'page' : undefined}
              className={`inline-flex h-9 items-center whitespace-nowrap border-y-2 border-t-transparent text-[14px] font-medium leading-none transition-colors ${active(l.href) ? 'border-b-accent-strong text-accent-strong' : 'border-b-transparent text-ink-soft hover:text-ink'}`}
            >
              <T>{l.label}</T>
            </Link>
          ))}
          {signedIn && (
            <Link href="/me" prefetch={true} aria-current={active('/me') ? 'page' : undefined} className={`inline-flex h-9 items-center whitespace-nowrap border-y-2 border-t-transparent text-[14px] font-medium leading-none transition-colors ${active('/me') ? 'border-b-accent-strong text-accent-strong' : 'border-b-transparent text-ink-soft hover:text-ink'}`}>
              <T>My board</T>
            </Link>
          )}
        </nav>

        <div className="relative ml-auto flex flex-none items-center gap-2 lg:ml-2 lg:gap-4 xl:gap-5">
          {/* Where the row is too narrow for it, the choice is in the menu. */}
          <LanguageGlobe className={`hidden ${signedIn ? 'sm:block' : 'min-[360px]:block'}`} />
          <div className={`contents ${pending}`}>
          {!signedIn && (
            <Link href="/join?mode=signin" className="hidden h-9 items-center whitespace-nowrap text-[14px] font-medium leading-none text-ink-soft transition-colors hover:text-ink lg:inline-flex">
              <T>Sign in</T>
            </Link>
          )}
          {showCta && (
            <Link href={cta.href} className="btn-header">
              {/* Beside the bell and menu, small phones show just Post. */}
              <span className="whitespace-pre">{cta.label}<span className="max-sm:sr-only">{cta.rest}</span></span>
            </Link>
          )}
          </div>
          {signedIn && (
            <div className="flex items-center gap-2">
              {signedIn && <NotificationBell />}
              <AccountMenu />
            </div>
          )}
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-ink/[0.05] text-ink transition-[background-color,box-shadow,transform] duration-200 hover:bg-ink/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent active:scale-[0.98] lg:hidden"
            aria-label={t(menuOpen ? 'Close menu' : 'Open menu')}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <AnimatePresence mode="wait" initial={false}>
              <m.span
                key={menuOpen ? 'close' : 'open'}
                initial={{ opacity: 0, rotate: menuOpen ? -45 : 45, scale: 0.85 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: menuOpen ? 45 : -45, scale: 0.85 }}
                transition={{ duration: 0.16, ease: EASE }}
                className="inline-flex items-center justify-center"
              >
                {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </m.span>
            </AnimatePresence>
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {menuOpen && (
          <m.div
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: EASE }}
            className="overflow-hidden border-t border-hairline/50 bg-canvas lg:hidden"
          >
            <div className="mx-auto max-w-[1160px] space-y-3 px-5 py-4 sm:px-8">
              <div className="md:hidden">
                <SearchBox inMenu onSubmit={() => setMenuOpen(false)} />
              </div>
              <nav aria-label={t('Mobile')} className="grid">
                {[...LINKS, signedIn ? { href: '/me', label: 'My board' } : { href: '/join?mode=signin', label: 'Sign in' }].map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active(l.href) ? 'page' : undefined}
                    className={`border-b border-hairline/50 py-3 text-[15px] font-medium transition-colors last:border-b-0 ${active(l.href) ? 'font-semibold text-accent-strong' : 'text-ink-soft hover:text-ink'}`}
                  >
                    <T>{l.label}</T>
                  </Link>
                ))}
              </nav>
              <div className={signedIn ? 'sm:hidden' : 'min-[360px]:hidden'}>
                <LanguageSelect />
              </div>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
}
