import { T } from '@/components/i18n/T';
import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo/pageMeta';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/server/clients';
import { safeReturnTo } from '@/lib/authRedirect';
import { joinMode } from '@/lib/joinMode';
import { JoinForm } from './JoinForm';

export const dynamic = 'force-dynamic';
const JOIN_META = pageMeta({
  title: 'Join',
  description: 'Join free to post a meetup or ask for a seat in Metro Manila, Cebu City, Phnom Penh, Bangkok, or Chiang Mai. Public places only, 18+.',
  path: '/join',
});

type Props = { searchParams: Promise<{ returnTo?: string; error?: string; mode?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return joinMode((await searchParams).mode) === 'signin' ? { ...JOIN_META, title: 'Sign in' } : JOIN_META;
}

function errorText(raw: string | undefined): string | null {
  if (!raw) return null;
  if (/expired|invalid/i.test(raw)) return 'That sign-in link has expired or was already used. Request a new one.';
  if (/code verifier|flow state/i.test(raw)) return 'Open the sign-in link on the same device and browser you requested it from.';
  return 'Sign-in did not finish. Please try again.';
}

export default async function JoinPage({ searchParams }: Props) {
  const { returnTo: raw, error, mode: rawMode } = await searchParams;
  const mode = joinMode(rawMode);
  const returnTo = safeReturnTo(raw);
  if (await currentUser()) redirect(returnTo || '/me');
  return (
    <div className="bg-canvas">
      {/* One centred column: heading, one line, then the form. No photo or overlay text on this page. */}
      <div className="mx-auto max-w-[440px] space-y-6 px-6 py-20">
        <div className="space-y-2">
          <h1 className="display text-[34px] font-semibold md:text-[44px]"><T>{mode === 'signin' ? 'Sign in' : 'Join the board'}</T></h1>
          <p className="text-[15px] leading-relaxed text-ink-soft">
            <T>{mode === 'signin'
              ? 'Welcome back. Pick up your meetups, seats, and hellos where you left them.'
              : 'Free, 18+. Post a meetup or ask for a seat at one. Contact details stay private until you meet.'}</T>
          </p>
        </div>
        <JoinForm key={mode} mode={mode} returnTo={returnTo} initialError={errorText(error)} />
      </div>
    </div>
  );
}
