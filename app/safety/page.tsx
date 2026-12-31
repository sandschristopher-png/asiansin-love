import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo/pageMeta';
import { Phone } from 'lucide-react';
import { Reveal } from '@/components/motion/Reveal';
import { T } from '@/components/i18n/T';
import { SUPPORT_EMAIL } from '@/lib/support';
import { EMERGENCY } from '@/lib/safety/emergency';
import { CallButtons, EmergencyDetails } from '@/components/safety/EmergencyHelp';

export const metadata: Metadata = pageMeta({
  title: 'Safety: how the board stays safe',
  description: 'Public places only, private contact details, check-in codes that change every 60 seconds, no money requests, and easy reporting.',
  path: '/safety',
});

/** `short` is the jump-link label: short enough that all seven fit on one row on desktop. */
type Rule = { id: string; title: string; short: string; points: string[] };

const RULES: Rule[] = [
  {
    id: 'public-venues',
    title: 'Public places, set time slots',
    short: 'Public places',
    points: [
      'Every meetup card names a public place: a cafe, park, mall, restaurant, or theater with other people around. Private homes, condos, and hotel rooms are never allowed, and posts that name them are blocked.',
      'Hosts approve every seat before group chat opens, and can mark a meetup ladies only whenever they prefer.',
      'Slots are morning (8 AM to 12 PM), afternoon (12 PM to 5 PM), and early evening (5 PM to 10 PM), local time.',
      'Arrange your own ride (Grab, PassApp, or a metered taxi) and leave whenever you like. You owe nobody your time.',
    ],
  },
  {
    id: 'money',
    title: 'Never send money',
    short: 'Never send money',
    points: [
      'Nobody you meet here should ask for money, mobile load or top-ups, e-wallet or bank transfers (such as GCash, Maya, PromptPay, TrueMoney, ABA, or Wing), QR payments, gift cards, crypto, an allowance, or help with a bill. Ever.',
      'Posts, notes, and chat messages that mention payments, remittances, or investments are blocked before they are published.',
      'If someone asks, stop replying and report them. If you already sent money, contact your bank or e-wallet first, then us.',
    ],
  },
  {
    id: 'off-platform',
    title: 'Contacts stay private',
    short: 'Private contacts',
    points: [
      'Phone numbers, emails, links, and app handles are blocked on intro cards and meetup cards, and masked in meetup pass notes and chat.',
      'There are no open DMs. Chat only opens for confirmed guests on the same meetup.',
      'Pushing someone to Telegram, WhatsApp, LINE, or another app before you meet is a common scam pattern and is not allowed.',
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
      'Report any intro card, meetup card, note, chat message, or member in two taps. When two different members report the same thing, it is hidden at once until our team reviews it.',
      'Never show again is a permanent, two-way block: neither of you will see the other anywhere on the board.',
      'Members removed for fraud are banned for good, and everyone who shared a meetup pass with them gets a safety notice.',
    ],
  },
  {
    id: 'adults',
    title: 'Adults only, no solicitation',
    short: 'Adults only',
    points: [
      'Meet in Asia is for people 18 and over. Report anyone who may be younger.',
      'This is not a dating site. It is a social board for small public hangouts. Commercial, sexual, or adult offers and comments about bodies are removed and lead to a ban.',
    ],
  },
];

/** In the order the cities are listed everywhere. */
const COUNTRIES = ['Philippines', 'Cambodia', 'Thailand'] as const;

export default function SafetyPage() {
  return (
    <>
      <section className="band-soft" lang="en">
        <div className="mx-auto max-w-[1160px] space-y-3 px-5 pt-12 pb-6 sm:px-8 md:pt-16 md:pb-8">
          <h1 className="display max-w-[760px] text-[34px] font-bold md:text-[48px]">How the board stays safe</h1>
          <p className="max-w-[640px] text-[16px] leading-relaxed text-ink-soft">
            Small groups, public places, and set times. These rules apply to every member in
            Metro Manila, Cebu, Phnom Penh, Bangkok, and Chiang Mai.
          </p>
        </div>
      </section>
      <div className="band-soft" lang="en">
        <nav className="mx-auto flex max-w-[1160px] flex-wrap items-center gap-x-6 px-5 pb-4 sm:px-8" aria-label="Safety topics">
          <span className="hidden flex-none text-sm font-semibold text-ink lg:inline">Jump to</span>
          {RULES.map((r) => (
            <a key={r.id} href={`#${r.id}`} className="flex min-h-[40px] flex-none items-center rounded-[6px] text-sm font-medium text-muted transition-colors hover:text-ink">{r.short}</a>
          ))}
        </nav>
      </div>
      {/* Open rule rows on the surface, separated by spacing alone: title, then the points. No boxes, counters or rules. */}
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8 py-8 md:py-12" lang="en">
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
      {/* The buttons call the emergency numbers; email is the follow-up, as a plain link in the sentence. */}
      <section id="emergency" className="mx-auto max-w-[1160px] scroll-mt-24 px-5 pb-12 sm:px-8 md:pb-16">
        <Reveal className="card p-6 md:p-8">
          <div className="flex items-start gap-4">
            <span className="icon-circle" aria-hidden="true"><Phone className="h-4 w-4" /></span>
            <div className="min-w-0 max-w-[60ch] space-y-1.5">
              <h2 className="text-[20px] font-semibold leading-snug md:text-[22px]"><T>In danger right now?</T></h2>
              <p className="text-[15px] leading-relaxed text-muted">
                <T>Call local emergency services first. Once you are safe, tell us at</T>{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`} className="link">{SUPPORT_EMAIL}</a>.
              </p>
            </div>
          </div>
          <div className="mt-6 divide-y divide-hairline/50 border-t border-hairline/50">
            {COUNTRIES.map((c) => (
              <div key={c} className="grid gap-x-10 gap-y-4 py-6 last:pb-0 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <div className="space-y-1.5">
                  <h3 className="text-[16px] font-semibold text-ink"><T>{c}</T></h3>
                  {EMERGENCY[c].warning && <p className="max-w-[40ch] text-[14px] leading-relaxed text-muted"><T>{EMERGENCY[c].warning}</T></p>}
                </div>
                <div className="space-y-3">
                  <CallButtons country={c} className="sm:flex sm:flex-wrap" />
                  {EMERGENCY[c].lines.length > 1 && <EmergencyDetails country={c} />}
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>
    </>
  );
}
