'use client';

import { useT } from '@/lib/i18n/siteClient';
import { T } from '@/components/i18n/T';
import Link from 'next/link';
import { Phone } from 'lucide-react';
import { Disclosure } from '@/components/site/Disclosure';
import { EMERGENCY, type SafetyCountry } from '@/lib/safety/emergency';

/** The site's thin chevron, turned right. */
export function SafetyLink() {
  return (
    <Link href="/safety" className="link-quiet inline-flex items-center gap-1 text-[14px]">
      <T>How we keep meetups safe</T>
      <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-4 w-4 -rotate-90">
        <path d="M4 6.25L8 10.25L12 6.25" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}

const CallIcon = () => <Phone aria-hidden strokeWidth={1.6} className="h-4 w-4 flex-none" />;

/** Each number with who answers and when to call, then the country's notes. `calls` adds the site's white capsule buttons. */
function Details({ country, calls = false, columns = false }: { country: SafetyCountry; calls?: boolean; columns?: boolean }) {
  const { lines, warning, notes } = EMERGENCY[country];
  return (
    <div className="space-y-5 text-[14px] leading-relaxed text-muted">
      {calls && warning && <p className="font-medium text-ink"><T>{warning}</T></p>}
      <dl className={`grid gap-x-10 gap-y-5 ${columns && lines.length > 1 ? 'md:grid-cols-3' : ''}`}>
        {lines.map((l) => (
          <div key={l.number}>
            <dt className="num font-semibold text-ink">
              {calls ? <a href={`tel:${l.number}`} className="btn-secondary mb-2.5"><CallIcon /> <T vars={{ number: l.number }}>{'Call {number}'}</T></a> : `${l.number} `}
              <span className={calls ? 'block' : ''}><T>{l.who}</T></span>
            </dt>
            <dd><T>{l.detail}</T></dd>
          </div>
        ))}
      </dl>
      <div className="max-w-[72ch] space-y-2">
        {notes.map((n) => (
          <p key={n}><T>{n}</T></p>
        ))}
      </div>
    </div>
  );
}

/** City pages: one quiet row on a white sheet, the same in every city. */
export function CitySafetyRow({ city, country }: { city: string; country: SafetyCountry }) {
  const t = useT();
  return (
    <section aria-label={t('Safety in {city}', { city: t(city) })} className="surface border border-hairline/50 px-5">
      <Disclosure
        label={
          <>
            {t('Safety in {city}', { city: t(city) })}: <span className="num">{EMERGENCY[country].lines.map((l) => l.number).join(', ')}</span>
          </>
        }
      >
        <div className="space-y-5 border-t border-hairline/50 pt-5 pb-6">
          <Details country={country} calls columns />
          <SafetyLink />
        </div>
      </Disclosure>
    </section>
  );
}

/** Call buttons that are always in view: the first number in charcoal, any others as white capsules of the same height. */
export function CallButtons({ country, className = '' }: { country: SafetyCountry; className?: string }) {
  const { lines } = EMERGENCY[country];
  return (
    <div className={`grid gap-3 ${className}`}>
      {lines.map((l, i) => (
        <a key={l.number} href={`tel:${l.number}`} className={i === 0 ? 'btn-urgent num' : 'btn-secondary num h-12'}>
          <CallIcon /> <T vars={{ number: l.number }} tr={{ who: l.who }}>{'Call {number} ({who})'}</T>
        </a>
      ))}
    </div>
  );
}

export function EmergencyDetails({ country }: { country: SafetyCountry }) {
  return (
    <Disclosure label={<T>Which number to call</T>}>
      <div className="pt-2 pb-4">
        <Details country={country} />
      </div>
    </Disclosure>
  );
}

/** Meetup pages and passes, where someone may need a number at once. */
export function EmergencyCard({ city, country }: { city: string; country: SafetyCountry }) {
  const t = useT();
  const { lines, warning } = EMERGENCY[country];
  return (
    <section aria-label={t('Emergency numbers in {city}', { city: t(city) })} className="surface space-y-3 p-5">
      <h2 className="text-sm font-semibold tracking-normal text-ink">{t('Need help in {city}?', { city: t(city) })}</h2>
      {warning && <p className="text-sm leading-relaxed text-ink-soft"><T>{warning}</T></p>}
      <CallButtons country={country} />
      {lines.length > 1 && <EmergencyDetails country={country} />}
    </section>
  );
}
