import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo/pageMeta';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SUPPORT_EMAIL } from '@/lib/support';

export const metadata: Metadata = pageMeta({
  title: 'FAQ: how meetups work',
  description: 'Short answers about Meet in Asia: what it costs, who can join, how to ask for a seat or give one up, the waitlist, and how check-in codes work.',
  path: '/faq',
});

/** Copy rule for this page: no long dashes in the text members read. */
const QUESTIONS: { id: string; q: string; a: ReactNode }[] = [
  {
    id: 'what',
    q: 'What is Meet in Asia?',
    a: 'A board for small public meetups. The host chooses the group size. Someone posts a plan, like coffee, lunch, or a walk, and others ask for a seat. Open to locals, newcomers, and travelers.',
  },
  { id: 'cost', q: 'Is it free?', a: 'Yes. Browsing, posting a meetup, asking for a seat, and checking in are free. You can have one open meetup at a time.' },
  { id: 'who', q: 'Who can join?', a: 'Anyone 18 or older who is living in or visiting one of our five cities.' },
  {
    id: 'dating',
    q: 'Is this a dating site?',
    a: "No. It's for making friends in small groups. Flirting with members who aren't interested, sexual comments, and asking for dates can get you removed.",
  },
  {
    id: 'cities',
    q: 'Why Metro Manila, Cebu, Phnom Penh, Bangkok, and Chiang Mai?',
    a: 'We are starting small on purpose. A board only works when enough people nearby use it, so we chose five cities over spreading thin. Each has neighborhoods full of cafes, parks, and malls where locals, newcomers, and travelers already cross paths. If a city board is quiet, leave your email on the board to get notified when a new meetup is posted. More cities open as these boards fill up.',
  },
  {
    id: 'post',
    q: 'How do I post a meetup?',
    a: (
      <>
        Join, write a short intro card, then <Link href="/meetups/new" className="link">post a meetup</Link> with a public place, a day, and a time.
        You can mark a meetup ladies only if you prefer, and you approve or decline each person who asks for a seat.
      </>
    ),
  },
  {
    id: 'seat',
    q: 'How do I join a meetup?',
    a: (
      <>
        Pick one from the <Link href="/meetups" className="link">open meetups</Link> and ask for a seat. You need an intro card so the host knows who
        is asking. If the host says yes, you get a meetup pass with the place, the time, notes, and a private group chat for confirmed guests.
      </>
    ),
  },
  {
    id: 'give-up',
    q: 'What if I can no longer make it?',
    a: 'Open your meetup pass and tap Give up my seat. You do not need a reason. The host is told and your seat opens for someone else. You can do this any time before you check in, but earlier is kinder to the group.',
  },
  {
    id: 'waitlist',
    q: 'What if a meetup is full?',
    a: 'Up to 2 people can join its waitlist. If a guest gives up a seat, everyone on the waitlist becomes a normal request, and the host picks who joins.',
  },
  {
    id: 'two',
    q: 'What if a group drops to 2 people?',
    a: 'If a guest gives up a seat and only 2 people are left, both of them see a notice on My board and on the meetup pass. The host can move the meetup or cancel it. The guest can ask to move it or give up the seat. If you are both happy to meet as two, there is nothing to do.',
  },
  {
    id: 'code',
    q: 'How does the check-in code work?',
    a: 'Open your meetup pass when you meet. Each person has a code that changes every 60 seconds. Scan or type the other person\u2019s code during the meetup time to confirm you met. It never asks for your location.',
  },
  {
    id: 'missed',
    q: 'What if someone does not show up?',
    a: 'The host can mark a missed meetup in the 48 hours after it ends. Two in 30 days pauses that person\u2019s seat requests for 7 days.',
  },
  {
    id: 'privacy',
    q: 'Who can see my details?',
    a: 'Anyone can see an open meetup, including its place, its time, and the host\u2019s first name. Only signed-in members can see intro cards. Your email is never shown, and phone numbers and handles are hidden in notes. There are no open DMs. Chat only opens for people approved for the same meetup.',
  },
  {
    id: 'help',
    q: 'How do I report someone or delete my account?',
    a: (
      <>
        Use Report on any card, note, chat, or meetup pass, or email <a href={`mailto:${SUPPORT_EMAIL}`} className="link">{SUPPORT_EMAIL}</a>. You can{' '}
        <Link href="/delete-account" className="link">delete your account</Link> at any time. Our <Link href="/safety" className="link">Safety page</Link>{' '}
        has the full rules.
      </>
    ),
  },
];

export default function FaqPage() {
  return (
    <>
      <section className="band-soft" lang="en">
        <div className="mx-auto max-w-[1160px] space-y-3 px-5 pt-12 pb-8 sm:px-8 md:pt-16 md:pb-10">
          <h1 className="display max-w-[760px] text-[34px] font-bold md:text-[48px]">Questions and answers</h1>
          <p className="max-w-[640px] text-[16px] leading-relaxed text-ink-soft">The short version of how meetups work.</p>
        </div>
      </section>
      <div className="mx-auto max-w-[1160px] px-5 py-6 sm:px-8 md:py-10" lang="en">
        {QUESTIONS.map((f) => (
          <section key={f.id} id={f.id} className="grid scroll-mt-24 gap-x-10 gap-y-2 py-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:py-7">
            <h2 className="text-[18px] font-semibold leading-snug md:text-[20px]">{f.q}</h2>
            <p className="max-w-[62ch] text-[15px] leading-relaxed text-ink-soft">{f.a}</p>
          </section>
        ))}
      </div>
    </>
  );
}
