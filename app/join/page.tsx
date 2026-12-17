import type { Metadata } from 'next';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/server/clients';
import { safeReturnTo } from '@/lib/authRedirect';
import { JoinForm } from './JoinForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Join',
  description: 'Join Meet in Asia to post meetups, ask for seats and say hi to people around Cebu City, Manila and Phnom Penh. Free, 18+.',
  alternates: { canonical: 'https://meetin.asia/join' },
};

type Props = { searchParams: Promise<{ returnTo?: string; error?: string }> };

function errorText(raw: string | undefined): string | null {
  if (!raw) return null;
  if (/expired|invalid/i.test(raw)) return 'That sign-in link has expired or was already used. Request a new one.';
  if (/code verifier|flow state/i.test(raw)) return 'Open the sign-in link on the same device and browser you requested it from.';
  return 'Sign-in did not finish. Please try again.';
}

export default async function JoinPage({ searchParams }: Props) {
  const { returnTo: raw, error } = await searchParams;
  const returnTo = safeReturnTo(raw);
  if (await currentUser()) redirect(returnTo || '/me');
  return (
    <div className="mx-auto grid max-w-[1100px] gap-10 px-4 py-10 md:grid-cols-[minmax(0,460px)_minmax(0,420px)] md:justify-between md:px-6 md:py-16">
      <div className="order-2 space-y-5 md:order-1">
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[8px] bg-mist">
          <Image src="/images/camille/host-card.webp" alt="Camille, the Meet in Asia host, at a cafe table" fill sizes="(min-width: 768px) 460px, 100vw" className="object-cover object-top" />
        </div>
        <p className="text-sm leading-relaxed text-ink-soft">
          Camille is our editorial host, not a member. Everyone you meet here posted their own Intro Card and agreed to meet at
          public places.
        </p>
      </div>
      <div className="order-1 space-y-6 md:order-2">
        <div className="space-y-2">
          <p className="num text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-strong">Free | 18+</p>
          <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.02em]">Join the board</h1>
          <p className="text-[15px] leading-relaxed text-ink-soft">
            Post a meetup, ask for a seat, say hi to people around your district. Contact details stay masked until you meet.
          </p>
        </div>
        <JoinForm returnTo={returnTo} initialError={errorText(error)} />
      </div>
    </div>
  );
}
