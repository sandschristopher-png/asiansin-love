'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { Wordmark } from '@/components/site/Wordmark';
import { SearchBox } from '@/components/site/SearchBox';

const LINKS = [
  { href: '/cities', label: 'Cities' },
  { href: '/meetups', label: 'Meetups' },
  { href: '/safety', label: 'Safety' },
];

/**
 * The one sticky header, clean and flat: the lowercase wordmark left, a borderless tinted city search, bare text links
 * (the active route in #355E54 with a 2px underline), and one squared teal CTA, all on one vertical midline.
 */
export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname() || '/';
  // The menu belongs to the page it was opened on, so it closes by itself on navigation.
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const menuOpen = menuFor === pathname;
  const setMenuOpen = (open: boolean | ((v: boolean) => boolean)) =>
    setMenuFor((cur) => {
      const next = typeof open === 'function' ? open(cur === pathname) : open;
      return next ? pathname : null;
    });

  const cta = signedIn ? { href: '/meetups/new', label: '+ Post a meetup' } : { href: '/join', label: 'Join' };
  const active = (href: string) => pathname === href || pathname.startsWith(href + '/');

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-canvas">
      <div className="mx-auto flex h-16 max-w-[1160px] items-center gap-4 px-5 sm:px-8">
        <div className="flex flex-none items-center lg:w-[220px]">
          <Wordmark />
        </div>

        <div className="hidden min-w-0 flex-1 justify-center md:flex">
          <div className="w-full max-w-[420px]">
            <SearchBox />
          </div>
        </div>

        <nav aria-label="Main" className="ml-auto hidden items-center gap-6 lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active(l.href) ? 'page' : undefined}
              className={`border-b-2 py-1.5 text-sm font-medium ${active(l.href) ? 'border-accent-strong text-accent-strong' : 'border-transparent text-ink-soft hover:text-ink'}`}
            >
              {l.label}
            </Link>
          ))}
          {signedIn && (
            <Link href="/me" aria-current={active('/me') ? 'page' : undefined} className={`border-b-2 py-1.5 text-sm font-medium ${active('/me') ? 'border-accent-strong text-accent-strong' : 'border-transparent text-ink-soft hover:text-ink'}`}>
              My board
            </Link>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-4">
          <Link href={cta.href} className="btn-primary">
            {cta.label}
          </Link>
          <button
            type="button"
            className="btn-tint !min-h-11 !w-11 !px-0 lg:!hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-menu" className="motion-drop border-t border-hairline bg-canvas lg:hidden">
          <div className="mx-auto max-w-[1160px] space-y-3 px-5 py-4 sm:px-8">
            <div className="md:hidden">
              <SearchBox onNavigate={() => setMenuOpen(false)} />
            </div>
            <nav aria-label="Mobile" className="grid">
              {[...LINKS, ...(signedIn ? [{ href: '/me', label: 'My board' }] : [{ href: '/join', label: 'Sign in' }])].map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active(l.href) ? 'page' : undefined}
                  className={`ledger-row py-3 text-[15px] font-medium ${active(l.href) ? 'text-accent-strong underline decoration-accent-strong decoration-2 underline-offset-[6px]' : 'text-ink-soft hover:text-ink'}`}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
