import type { Metadata } from 'next';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/server/clients';
import { safeReturnTo } from '@/lib/authRedirect';
import { Accent, Eyebrow } from '@/components/site/SectionHeading';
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
    <div className="overflow-x-clip">
      <div className="mx-auto grid max-w-[1120px] gap-10 px-4 sm:px-6 lg:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-16 py-12 md:py-16">
        {/* Form first on every screen: phones can sign in right away, with no tall image above it. */}
        <div className="mx-auto w-full max-w-[460px] space-y-6 lg:mx-0">
          <div className="space-y-2">
            <Eyebrow>Free | 18+</Eyebrow>
            <h1 className="display text-[34px] font-semibold md:text-[44px]">
              Join the <Accent>board</Accent>
            </h1>
            <p className="text-[15px] leading-relaxed text-ink-soft">
              Post a meetup, ask for a seat, say hi to people around your district. Contact details stay masked until you meet.
            </p>
          </div>
          <JoinForm returnTo={returnTo} initialError={errorText(error)} />
          <p className="text-xs leading-relaxed text-muted lg:hidden">
            Everyone you meet here posted their own Intro Card and agreed to meet at public places.
          </p>
        </div>

        {/* Desktop only: the full, uncropped iced matcha photo with a charcoal-teal scrim and overlay type. */}
        <figure className="relative hidden min-w-0 lg:block">
          <div className="photo-zoom relative overflow-hidden rounded-[8px] border border-hairline bg-mist">
            <Image
              src="/images/camille/matcha.webp"
              alt="Camille, our editorial host, holding an iced matcha at a cafe"
              width={1400}
              height={1400}
              sizes="(min-width: 1152px) 540px, 45vw"
              className="block h-auto w-full"
              priority
            />
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#172326]/85 via-[#172326]/30 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 space-y-3 p-8">
              <Eyebrow onNight>Cebu City · Manila · Phnom Penh</Eyebrow>
              <p className="font-accent text-[30px] italic leading-[1.12] tracking-[-0.01em] text-[#F7F8F7] xl:text-[34px]">
                Coffee, matcha, and small-group plans in public places.
              </p>
            </div>
          </div>
          <figcaption className="mt-3 text-xs text-muted">
            Camille is our editorial host, not a member. Everyone you meet here posted their own Intro Card and agreed to meet at
            public places.
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
