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
 * The one sticky header: wordmark left, centred city search (the same on every page), sentence-case links, one CTA.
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
    <header className="sticky top-0 z-40 border-b border-black/[0.05] bg-[#FAF7F2]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-none items-center lg:w-[220px]">
          <Wordmark />
        </div>

        <div className="hidden min-w-0 flex-1 justify-center md:flex">
          <div className="w-full max-w-[420px]">
            <SearchBox />
          </div>
        </div>

        <nav aria-label="Main" className="ml-auto hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active(l.href) ? 'page' : undefined}
              className={`rounded-full px-4 py-2 text-sm font-medium ${active(l.href) ? 'text-accent-strong' : 'text-ink hover:bg-black/[0.04]'}`}
            >
              {l.label}
            </Link>
          ))}
          {signedIn && (
            <Link href="/me" className={`rounded-full px-4 py-2 text-sm font-medium ${active('/me') ? 'text-accent-strong' : 'text-ink hover:bg-black/[0.04]'}`}>
              My board
            </Link>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-2">
          <Link href={cta.href} className="btn-primary">
            {cta.label}
          </Link>
          <button
            type="button"
            className="btn-secondary !min-h-10 !w-10 !px-0 lg:!hidden"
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
        <div id="mobile-menu" className="motion-drop border-t border-black/[0.05] bg-[#FAF7F2] lg:hidden">
          <div className="mx-auto max-w-[1120px] space-y-3 px-4 py-4 md:px-6">
            <div className="md:hidden">
              <SearchBox onNavigate={() => setMenuOpen(false)} />
            </div>
            <nav aria-label="Mobile" className="grid gap-1">
              {[...LINKS, ...(signedIn ? [{ href: '/me', label: 'My board' }] : [{ href: '/join', label: 'Sign in' }])].map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active(l.href) ? 'page' : undefined}
                  className={`rounded-full px-4 py-2.5 text-[15px] font-medium ${active(l.href) ? 'bg-accent-tint text-accent-strong' : 'text-ink hover:bg-black/[0.04]'}`}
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
