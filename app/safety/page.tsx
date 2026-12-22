import type { Metadata } from 'next';
import { Reveal } from '@/components/motion/Reveal';
import { SUPPORT_EMAIL } from '@/lib/support';

export const metadata: Metadata = {
  title: 'Safety: how the board stays safe',
  description:
    'How Meet in Asia keeps coffee meetups and small-group hangouts safe: public venues only, private contact details, 60-second check-in codes, no money requests, two-report auto-hide, and permanent blocks.',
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
      'Every meetup card names a public place: a cafe, park, mall, restaurant, or theater with other people around. Private homes, condos, and hotel rooms are never allowed, and posts that name them are blocked.',
      'Slots are morning (8 AM to 12 PM), afternoon (12 PM to 5 PM), and early evening (5 PM to 10 PM), local time.',
      'Arrange your own ride (Grab, PassApp, or a metered taxi) and leave whenever you like. You owe nobody your time.',
    ],
  },
  {
    id: 'money',
    title: 'Never send money',
    short: 'Never send money',
    points: [
      'Nobody you meet here should ask for money, load, GCash or Maya transfers, gift cards, crypto, an allowance, or help with a bill. Ever.',
      'Posts and notes that mention payments, remittances, or investments are blocked before they are published.',
      'If someone asks, stop replying and report them. If you already sent money, contact your bank or e-wallet first, then us.',
    ],
  },
  {
    id: 'off-platform',
    title: 'Contacts stay private',
    short: 'Masked contacts',
    points: [
      'Phone numbers, emails, links, and app handles are blocked on Intro Cards and meetup cards, and masked in Meetup Pass notes.',
      'Pushing someone to Telegram, WhatsApp, or another app before you meet is a common scam pattern and is not allowed.',
      'We never share contact details. Swap them once you meet, if you both want to.',
    ],
  },
  {
    id: 'check-in',
    title: 'Check-in that cannot be faked',
    short: 'Check-in',
    points: [
      'Each participant has a check-in code that changes every 60 seconds. You confirm a meetup by scanning or typing the other person\u2019s code during the meetup\u2019s time window.',
      'Check-in only needs the code, so we never ask for your location and never store where you are.',
      'A Met IRL check-in counts once per pair per week, so it cannot be farmed. It is never for sale.',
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
      'Report any Intro Card, meetup card, note, or member in two taps. When two different members report the same thing, it is hidden at once until our team reviews it.',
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
      'This is a social board for coffee and small-group hangouts. Commercial, sexual, or adult offers and comments about bodies are removed and lead to a ban.',
    ],
  },
];

export default function SafetyPage() {
  return (
    <>
      <section className="band-wash">
        <div className="mx-auto max-w-[1160px] space-y-3 px-5 sm:px-8 py-12 md:py-16">
          <h1 className="display max-w-[760px] text-[34px] font-bold md:text-[48px]">How the board stays safe</h1>
          <p className="max-w-[640px] text-[16px] leading-relaxed text-ink-soft">
            Small groups, public places, daytime slots, and nothing worth scamming for. These rules apply to every member in
            Metro Manila, Cebu City, and Phnom Penh.
          </p>
        </div>
      </section>
      <div className="band-wash">
        <nav className="mx-auto flex max-w-[1160px] flex-wrap items-center gap-x-6 px-5 pb-4 sm:px-8" aria-label="Safety topics">
          <span className="hidden flex-none text-sm font-semibold text-ink lg:inline">Jump to</span>
          {RULES.map((r) => (
            <a key={r.id} href={`#${r.id}`} className="flex min-h-[40px] flex-none items-center rounded-[6px] text-sm font-medium text-muted transition-colors duration-150 hover:text-ink">{r.short}</a>
          ))}
        </nav>
      </div>
      {/* Open rule rows on the surface, separated by spacing alone: title, then the points. No boxes, counters or rules. */}
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8 py-8 md:py-12">
        {RULES.map((r) => (
          <Reveal key={r.id}>
            <section id={r.id} className="grid scroll-mt-24 gap-x-10 gap-y-3 py-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:py-10">
              <h2 className="text-[20px] font-semibold leading-snug md:text-[22px]">{r.title}</h2>
              <ul className="space-y-3 text-[15px] leading-relaxed text-ink-soft">
                {r.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </section>
          </Reveal>
        ))}
      </div>
      <section className="band-wash">
        <Reveal className="mx-auto flex max-w-[1160px] flex-col gap-4 px-5 sm:px-8 md:flex-row md:items-center md:justify-between py-12 md:py-16">
          <div>
            <h2 className="text-xl font-semibold">In danger right now?</h2>
            <p className="mt-1 text-sm text-ink-soft">
              Call local emergency services first: 911 in the Philippines, 117 (police) in Cambodia. Then tell us at{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="link">{SUPPORT_EMAIL}</a>.
            </p>
          </div>
          <a href={`mailto:${SUPPORT_EMAIL}`} className="btn-primary self-start md:self-auto">Email support</a>
        </Reveal>
      </section>
    </>
  );
}
