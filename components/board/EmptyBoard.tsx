'use client';

import { useT } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { CityAlertForm } from '@/components/board/CityAlertForm';
import type { CitySlug } from '@/lib/markets';

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The shared frame: open on the section surface, a title, a line or two and one button. Boards and Who is around use it. */
export function EmptyPanel({
  title,
  lines,
  cta,
  secondaryLink,
  extra,
  quiet = false,
  tight = false,
}: {
  title: ReactNode;
  lines: string[];
  cta: { href: string; label: string };
  secondaryLink?: { href: string; label: string };
  extra?: ReactNode;
  quiet?: boolean;
  tight?: boolean;
}) {
  return (
    <div className={tight ? 'pt-2' : 'py-10 md:py-12'}>
      <h3 className="text-[20px] font-semibold text-ink [overflow-wrap:anywhere]">{title}</h3>
      {lines.map((l, i) => (
        <p key={l} className={`${i === 0 ? 'mt-2' : 'mt-1'} text-[15px] font-normal leading-[1.6] text-muted ${tight ? '' : 'max-w-[46ch]'}`}><T>{l}</T></p>
      ))}
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link href={cta.href} className={quiet ? 'btn-secondary' : 'btn-primary'}><T>{cta.label}</T></Link>
        {secondaryLink && (
          <Link href={secondaryLink.href} className="link-quiet inline-flex min-h-[44px] items-center text-sm">
            <T>{secondaryLink.label}</T>
          </Link>
        )}
      </div>
      {extra}
    </div>
  );
}

/**
 * The one empty state for a board: open on the section surface, a title, one line and one button. No box, hairline,
 * counters or filler rows. `clearHref` turns it into the "nothing matches this filter" version.
 */
export function EmptyBoardPanel({
  citySlug,
  cityName,
  ideas,
  clearHref,
  tight = false,
}: {
  citySlug?: CitySlug | null;
  cityName: string | null;
  ideas?: string;
  clearHref?: string | null;
  tight?: boolean;
}) {
  // The homepage (tight) invites the first post; the full boards keep the plain line.
  const line = tight
    ? 'Put the first one on the board.'
    : 'The board is open. Pick a public place and a day, and start the first one.';
  const filtered = Boolean(clearHref);
  const t = useT();
  return (
    <EmptyPanel
      tight={tight}
      quiet={filtered}
      title={filtered ? t('No meetups match this filter.') : cityName ? t('No meetups in {city} yet.', { city: t(cityName) }) : t('No meetups yet.')}
      lines={
        filtered
          ? ['Try another time of day, or see everything on this board.']
          : [line, ...(ideas ? [t('Easy ideas here: {ideas}.', { ideas: lowerFirst(t(ideas)) })] : [])]
      }
      cta={filtered ? { href: clearHref!, label: 'Show all meetups' } : { href: '/meetups/new', label: 'Post the first meetup' }}
      secondaryLink={!filtered && citySlug ? { href: `/members/${citySlug}`, label: 'See who is around' } : undefined}
      extra={!filtered && citySlug && cityName ? <CityAlertForm city={citySlug} cityName={cityName} /> : undefined}
    />
  );
}

/** A search with no matches: the message and one Post button. */
export function EmptySearchPanel({ query }: { query: string }) {
  const t = useT();
  return <EmptyPanel title={t('No open meetups match "{query}" yet', { query: query.trim() })} lines={[]} cta={{ href: '/meetups/new', label: 'Post a meetup' }} />;
}
