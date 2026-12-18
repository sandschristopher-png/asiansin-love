import type { Metadata } from 'next';
import Link from 'next/link';
import { Accent } from '@/components/site/SectionHeading';
import { ScrollReveal } from '@/components/site/ScrollReveal';
import { SUPPORT_EMAIL } from '@/lib/support';

export const metadata: Metadata = {
  title: 'Safety: how the board stays clean',
  description:
    'How Meet in Asia keeps coffee meetups and small-group hangouts safe: public venues only, masked contacts, rotating check-in codes, no money requests, two-report auto-hide and permanent blocks.',
  alternates: { canonical: 'https://meetin.asia/safety' },
};

/** `short` is the jump-link label: short enough that all seven fit on one row on desktop. */
type Rule = { id: string; title: string; short: string; points: string[] };

const RULES: Rule[] = [
  {
    id: 'public-venues',
    title: 'Public places, set time slots',
    short: 'Public places',
    points: [
      'Every meetup card names a public place: a cafe, park, mall or restaurant with other people around. Private homes, condos and hotel rooms are never allowed, and posts that name them are blocked.',
      'Slots are morning (08:00 to 12:00), afternoon (12:00 to 17:00) and early evening (17:00 to 22:00), local time.',
      'Arrange your own ride (Grab, PassApp or a metered taxi) and leave whenever you like. You owe nobody your time.',
    ],
  },
  {
    id: 'money',
    title: 'Never send money',
    short: 'Never send money',
    points: [
      'Nobody you meet here should ask for money, load, GCash or Maya transfers, gift cards, crypto, an allowance or help with a bill. Ever.',
      'Posts and notes that mention payments, remittances or investments are blocked before they are published.',
      'If someone asks, stop replying and report them. If you already sent money, contact your bank or e-wallet first, then us.',
    ],
  },
  {
    id: 'off-platform',
    title: 'Contacts stay masked',
    short: 'Masked contacts',
    points: [
      'Phone numbers, emails, links and app handles are blocked on Intro Cards and meetup cards, and masked in Meetup Pass notes.',
      'Pushing someone to Telegram, WhatsApp or another app before you meet is a common scam pattern and is not allowed.',
      'Swap contacts in person, only if you both want to.',
    ],
  },
  {
    id: 'check-in',
    title: 'Check-in that cannot be faked',
    short: 'Check-in',
    points: [
      'Each participant has a check-in code that changes every 60 seconds. You confirm a meetup by scanning or typing the other person\u2019s code during the meetup\u2019s time window.',
      'Check-in only needs the code, so we never ask for your location and never store where you are.',
      'Met IRL counts go up once per pair per week, so they cannot be farmed. They are never for sale.',
    ],
  },
  {
    id: 'no-shows',
    title: 'Hosts can mark no-shows',
    short: 'No-shows',
    points: [
      'In the 48 hours after a meetup ends, the host can mark an approved guest who did not check in as a no-show.',
      'Two no-shows in 30 days pause seat requests for 7 days. Checked-in guests can never be marked.',
    ],
  },
  {
    id: 'reporting',
    title: 'Report and block',
    short: 'Report and block',
    points: [
      'Report any Intro Card, meetup card, note or member in two taps. When two different members report the same thing, it is hidden at once until our team reviews it.',
      'Never show again is a permanent, two-way block: neither of you will see the other anywhere on the board.',
      'Members removed for fraud are banned for good, and everyone who shared a Meetup Pass with them gets a safety notice.',
    ],
  },
  {
    id: 'adults',
    title: 'Adults only, no solicitation',
    short: 'Adults only',
    points: [
      'Meet in Asia is for people 18 and over. Report anyone who may be younger.',
      'This is a social board for coffee and small-group hangouts. Commercial, sexual or adult offers and comments about bodies are removed and lead to a ban.',
    ],
  },
];

export default function SafetyPage() {
  return (
    <div className="overflow-x-clip">
      <section className="band-alabaster ambient-glow border-b border-hairline">
        <div className="mx-auto max-w-[1200px] space-y-4 px-4 py-12 md:px-6 md:py-20">
          <p className="eyebrow">Safety</p>
          <h1 className="heading-editorial max-w-[760px] text-[34px] md:text-[48px]">
            How the board stays <Accent>clean</Accent>
          </h1>
          <p className="max-w-[640px] text-[16px] leading-relaxed text-ink-soft">
            Small groups, public places, daytime slots, and nothing worth scamming for. These rules apply to every member in
            Cebu City, Manila and Phnom Penh.
          </p>
        </div>
      </section>
      <div className="border-b border-hairline bg-white">
        <nav className="mx-auto flex max-w-[1200px] items-center gap-1.5 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] md:px-6" aria-label="Safety topics">
          <span className="eyebrow mr-2 hidden flex-none text-muted lg:inline">Jump to</span>
          {RULES.map((r) => (
            <a key={r.id} href={`#${r.id}`} className="chip min-h-[1.875rem] flex-none">{r.short}</a>
          ))}
        </nav>
      </div>
      <section className="band-sand border-b border-hairline">
        <div className="mx-auto grid max-w-[1200px] gap-5 px-4 py-12 md:grid-cols-2 md:px-6 md:py-16">
          {RULES.map((r, i) => {
            // An odd card out at the end spans both columns, with its points side by side, instead of sitting alone.
            const wide = RULES.length % 2 === 1 && i === RULES.length - 1;
            return (
              <ScrollReveal key={r.id} as="section" delay={(i % 2) * 70} className={`card scroll-mt-24 p-6 md:p-7 ${wide ? 'md:col-span-2' : ''}`}>
                <div id={r.id} className="scroll-mt-24">
                  <p className="index-num">{String(i + 1).padStart(2, '0')}</p>
                  <h2 className="mt-2 text-[20px] font-semibold tracking-[-0.02em]">{r.title}</h2>
                  <ul className={`mt-4 text-[15px] leading-relaxed text-ink-soft ${wide ? 'space-y-2.5 md:grid md:grid-cols-2 md:items-start md:gap-x-8 md:space-y-0' : 'space-y-2.5'}`}>
                    {r.points.map((p) => (
                      <li key={p} className="border-l border-hairline-strong pl-3">{p}</li>
                    ))}
                  </ul>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </section>
      <section className="band-night ambient-glow">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-14 md:flex-row md:items-center md:justify-between md:px-6 md:py-20">
          <div>
            <p className="eyebrow">Emergencies</p>
            <h2 className="heading-editorial mt-3 text-[28px] md:text-[34px]">
              In danger right <Accent>now</Accent>?
            </h2>
            <p className="mt-3 max-w-[620px] text-sm leading-relaxed text-[#C9D4D5]">
              Call local emergency services first: 911 in the Philippines, 117 (police) in Cambodia. Then tell us at{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-white underline underline-offset-[3px]">{SUPPORT_EMAIL}</a>.
            </p>
          </div>
          <Link href="/meetups" className="btn-outline-light self-start md:self-auto">See this week&apos;s board</Link>
        </div>
      </section>
    </div>
  );
}
