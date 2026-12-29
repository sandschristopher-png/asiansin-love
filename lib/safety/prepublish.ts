/**
 * Pre-publish screen for everything members write on the Weekly Board: Intro Cards (display name, intro), Open Tables
 * (title, note), "Say hi" notes and Meetup Pass coordination notes. Runs on the server before every write (the client may
 * run it too, for instant feedback). Unit tested in scripts/test-prepublish.mjs.
 *
 * Two modes:
 *   'public'     board text other members or visitors read. Blocks contact details of any kind (URLs, emails, phone
 *                numbers, @handles, messenger names), payment and scam terms, off-platform pushes, adult and
 *                harassment terms.
 *   'pass_note'  the short thread on a Meetup Pass between members who already accepted. Scam, money, off-platform push
 *                and harassment terms still BLOCK. Stray contact details (a number, an email, a link, an @handle) are
 *                MASKED instead of rejected, so plans can be made without leaking details before the meetup.
 *
 * Builds on the existing dictionaries: lib/moderation/textFilter.ts (contact patterns) and
 * lib/safety/masterSafetyRules.ts (multilingual scam / adult / harassment terms with obfuscation folding), plus the
 * launch-specific terms below. Words that are also names ("Maya") only count with a payment cue next to them.
 */
import { validateBio } from '@/lib/moderation/textFilter';
import { evaluateMasterSafety } from '@/lib/safety/masterSafetyRules';

export type PrepublishMode = 'public' | 'pass_note';
export type PrepublishCategory = 'contact' | 'payment' | 'off_platform' | 'harassment' | 'adult' | 'dating' | 'empty' | 'too_long';

export interface PrepublishResult {
  ok: boolean;
  category?: PrepublishCategory;
  /** Member-facing reason (never quotes the matched text back). */
  reason?: string;
  /** The text to store: trimmed, whitespace collapsed, and in 'pass_note' mode with contact details masked. */
  text: string;
}

export const MASK = '[hidden]';

const REASONS: Record<PrepublishCategory, string> = {
  contact: 'Keep contact details off the board. Links, emails, phone numbers and handles are not allowed.',
  payment: 'Money talk is not allowed. Meet in Asia never involves payments, loads, allowances or transfers between members.',
  off_platform: 'Keep plans on Meet in Asia until you meet. No moving the chat to other apps.',
  harassment: 'Comments about bodies or sexual remarks are not allowed.',
  adult: 'Adult content and solicitation are not allowed.',
  dating: 'Meet in Asia is for friends and small groups, not dating.',
  empty: 'Write a few words first.',
  too_long: 'That is longer than allowed.',
};

/** Launch-specific payment and scam phrases (Philippines, Cambodia, and Thailand), on top of the master dictionary. */
const PAYMENT_RULES: RegExp[] = [
  /\bg\s*-?\s*cash\b/i,
  /\bpay\s*maya\b/i,
  /\b(?:via|thru|through|sa|send|sent|to|my|your)\s+maya\b/i,
  /\bmaya\s*(?:wallet|acct|account|number|no\.?|app|transfer|send)\b/i,
  /\b(?:crypto|bitcoin|btc|usdt|eth|binance|gcrypto)\b/i,
  /\ballowance\b/i,
  /\bwire\s*(?:me|transfer|money|the\s+money|funds?)\b/i,
  /\b(?:western\s*union|remittance|remit\s+(?:me|money)|moneygram|palawan\s*express|cebuana\s*lhuillier|m\s*lhuillier|mlhuillier|prompt\s*pay|true\s*money|(?:rabbit\s+)?line\s*pay|shopee\s*pay|k[\s-]?plus|scb\s*easy|aba\s*(?:bank|pay|qr|acct|account|transfer|number|no\.?)|wing\s*(?:pay|money|bank|acct|account|qr|transfer|number|no\.?)|pi\s*pay|khqr|bakong|acleda|gotyme|grab\s*pay|coins\.ph)\b/i,
  /\b(?:send|pa\s*-?\s*load|loadan|e\s*-?\s*load)\s+(?:me\s+)?load\b|\bpaload\b|\bpa\s*load\b/i,
  // Mobile/wallet top-ups in a money or load request context (avoids "top up your coffee").
  /\b(?:send|buy|need|give|want|help(?:\s+me)?\s+with|ask(?:ing)?\s+for|pay(?:\s+for)?)\b[^.!?\n]{0,24}\btop[\s-]?ups?\b/i,
  /\b(?:mobile|phone|sim|prepaid|load|credit|wallet|e-?wallet|balance|account)\s+top[\s-]?ups?\b/i,
  /\btop[\s-]?up\s+(?:(?:my|ur|your|the|a)\s+)?(?:phone|mobile|sim|number|load|prepaid|wallet|e-?wallet|account|balance|credit)\b/i,
  /\b(?:send|need|bigay|padala)\s+(?:me\s+|ng\s+)?(?:pamasahe|pang\s*(?:taxi|grab|fare))\b/i,
  /\b(?:send|lend|borrow|need|owe)\s+(?:me\s+)?(?:money|cash|php|peso|pesos|usd|dollars?|riel|baht|thb)\b/i,
  // "Transfer to my ABA", "send it to my Wing", "pay via Wing": ambiguous bank names need a money/transfer cue.
  /\b(?:send|sent|transfer|pay|deposit|padala)\b[^.!?\n]{0,24}\b(?:to|via|thru|through|into|on|sa)\s+(?:my|ur|your|his|her)\s+(?:aba|wing|acleda|wise|bdo|bpi|scb|bank|wallet|e-?wallet)\b/i,
  /\b(?:transfer|pay|payment|deposit|padala)\b[^.!?\n]{0,20}\b(?:to|via|thru|through|into|on|sa)\s+(?:(?:my|ur|your|his|her)\s+)?(?:aba|wing|acleda|wise|bdo|bpi|scb)\b/i,
  // "Pay the deposit to me first". Paying a venue its deposit is fine.
  /\b(?:pay|send|transfer|give)\s+(?:(?:the|a|your|ur|my|full|half|small)\s+){0,2}(?:deposit|down\s*payment|fee|fare|payment|money|cash|funds?)\s+(?:to|through|via)\s+me\b/i,
  /\b(?:investment|invest\s+with\s+me|trading\s+platform|forex|guaranteed\s+profit|crypto\s+signal)\b/i,
];

/** Off-platform pushes (named apps). Contact-shaped text is handled by CONTACT_RULES. */
const OFF_PLATFORM_RULES: RegExp[] = [
  /\b(?:whats\s*app|wh?atsapp|watsapp|telegram|telegrm|wechat|we\s*chat|viber|signal\s+app|kakao\s*talk|snap\s*chat|instagram|insta|facebook|fb\s*messenger|messenger|tiktok|line\s*(?:id|app))\b/i,
  /\b(?:tg|ig)\b/i,
  /\b(?:add|text|dm|message|chat|msg|hit)\s+me\s+(?:on|at|via)\b/i,
  // LINE app/handle cues without flagging everyday English ("waiting in line", "long line", "BTS green line").
  /(?<!\b(?:bottom|punch|subject|finish|front|main|train|bts|mrt|skytrain|purple|green|blue|red|gold|yellow|pink|bus)\s+)\bline\s*:/i,
  /\b(?:add|find|message|msg|text|chat|dm|reach|contact|ping|hit(?:\s+me)?\s+up)\s+(?:me\s+|us\s+)?(?:on|via|at)\s+line\b/i,
  /\b(?:my|her|his|our|your)\s+line\s+(?:is|handle|username|account|qr)\b/i,
  /\bline\s+(?:me|us|handle|username|qr)\b|\bline\s+@[a-z0-9._-]{2,}/i,
];

/** Body comments, sexual remarks, and SE Asia solicitation slang (English, Tagalog/Taglish, Cebuano/Bisaya, and Khmer). */
const HARASSMENT_RULES: RegExp[] = [
  /\b(?:sexy|hot\s+body|nice\s+body|your\s+body|body\s+count|bra\s+size|cup\s+size|thicc|busty|boobs?|tits?|titties|booty|nice\s+ass|big\s+ass|your\s+ass)\b/i,
  /\b(?:nudes?|naked|send\s+pics|horny|sexting|sex|hookups?|hook\s+up|one\s+night|\bons\b|fwb|fubu|netflix\s+and\s+chill|car\s*fun|quickie)\b/i,
  /\b(?:kantot|kantutan|libog|jakol|chupa|chupain|tsupa|tikiman|pokpok|bayaran|parausan|spakol|\bpsp\b|\bsop\b|\bvcs\b)\b/i,
  /\b(?:iyot|mag\s*iyot|jerjer|bilat|bisong|oten|utin|burikat|uwagan|bigatla)\b/i,
  /\b(?:open\s+for\s+walk|avail\s+walk|walk\s+rate|walker\s+ph|open\s+for\s+booking|short\s+time\s+rate)\b/i,
  /\b(?:bar\s*fine|lady\s*drink|boom\s+boom|happy\s+ending|erotic\s+massage|sensual\s+massage|b2b\s+massage|nuru|hostess\s+bar|girly\s+bar|taxi\s+girl|ktv\s+girl)\b/i,
  /\b(?:sugar\s*daddy|sugar\s*baby|mutually\s+beneficial|generous\s+gentleman|pay\s+per\s+meet|\bppm\b|incall|outcall|\bgfe\b|\bpse\b)\b/i,
  /(?:ស្រីពេស្យា|ពេស្យា|រួមភេទ|លក់ខ្លួន|ម៉ាស្សាពិសេស|ជួលស្រី|ចុយ|កណ្តួយ)/,
  /\b(?:dick|cock|pussy|blowjob|handjob|\bbj\b|\bhj\b)\b/i,
];

/** Asking someone to a private room. Meetups are in public places. */
const ROOM_RULES: RegExp[] = [
  /\b(?:come|come\s+(?:over|up|back)|meet(?:\s+(?:me|up))?|join\s+me|visit\s+me)\s+(?:to|in|at|sa)\s+my\s+(?:hotel\s+|bed)?room\b(?!\s+(?:escape|service))/i,
];

/** Looking for a partner. "Not looking for a girlfriend, just friends" is exactly what the board is for, so it passes. */
const DATING_RULES: RegExp[] = [
  /(?<!\b(?:not|never|isn['\u2019]?t|aren['\u2019]?t|without)\s+(?:here\s+)?)\b(?:looking|searching)\s+for\s+(?:(?!(?:for|with|and|to|my)\b)[a-z]+\s+){0,3}(?:girlfriend|boyfriend|gf|bf|wife|husband|lover|soulmate)\b(?!['\u2019]?s\b)/i,
];

/** Contact details: masked in pass notes, rejected in public text. Global flags for replace(). */
const CONTACT_RULES: RegExp[] = [
  /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/gi,
  /\b[a-z0-9._%+-]+\s*(?:\(at\)|\[at\]|\sat\s)\s*(?:gmail|yahoo|hotmail|outlook|icloud|proton(?:mail)?)(?:\s*(?:\.|dot)\s*com)?\b/gi,
  /\bhttps?:\/\/\S+/gi,
  /\bwww\s*\.\s*\S+/gi,
  /\b[a-z0-9-]{2,}\s*(?:\.|\[\s*dot\s*\]|\(\s*dot\s*\))\s*(?:com|net|org|ph|kh|io|me|co|app|ly|xyz|info|asia|link|gg)\b(?:\/\S*)?/gi,
  /(?:^|(?<=\s))@[a-z0-9_.]{3,}/gi,
  /\+\s?(?:63|855|1|44|61|65|66|84|62|60)[\s.-]?\d[\d\s.()-]{5,}\d/g,
  /\d(?:[\s.()-]{0,2}\d){6,}/g, // ends on a digit, so the space after the number stays
];

export function normalizeText(raw: unknown): string {
  return String(raw ?? '')
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Replaces contact details with [hidden]. */
export function maskContacts(text: string): string {
  let out = text;
  for (const re of CONTACT_RULES) out = out.replace(re, (m) => (m.startsWith(' ') ? ` ${MASK}` : MASK));
  return out;
}

export function hasContact(text: string): boolean {
  return CONTACT_RULES.some((re) => {
    re.lastIndex = 0;
    const hit = re.test(text);
    re.lastIndex = 0;
    return hit;
  });
}

const anyMatch = (rules: RegExp[], text: string) => rules.some((re) => re.test(text));

function fail(category: PrepublishCategory, text: string): PrepublishResult {
  return { ok: false, category, reason: REASONS[category], text };
}

/** Screen one piece of member text. `maxLength` is checked on the normalized text. */
export function prepublish(raw: unknown, mode: PrepublishMode, opts: { maxLength?: number; allowEmpty?: boolean } = {}): PrepublishResult {
  const text = normalizeText(raw);
  if (!text) return opts.allowEmpty ? { ok: true, text: '' } : fail('empty', text);
  if (opts.maxLength && text.length > opts.maxLength) return fail('too_long', text);

  // Money and scams first: blocked in every mode.
  if (anyMatch(PAYMENT_RULES, text)) return fail('payment', text);

  const verdict = evaluateMasterSafety(text);
  const cats = new Set(verdict.categories);
  if (cats.has(0) || cats.has(1) || cats.has(2)) return fail('adult', text);
  if (anyMatch(ROOM_RULES, text)) return fail('adult', text);
  if (cats.has(3)) return fail('payment', text);
  if (cats.has(4) || anyMatch(HARASSMENT_RULES, text)) return fail('harassment', text);
  if (anyMatch(DATING_RULES, text)) return fail('dating', text);
  // Named apps are an off-platform push everywhere. The master dictionary's softer contact cues ("my number is") block on
  // the public board, while in pass notes the detail itself is masked below instead.
  if (anyMatch(OFF_PLATFORM_RULES, text) || (mode === 'public' && cats.has(5))) return fail('off_platform', text);

  if (mode === 'public') {
    if (hasContact(text)) return fail('contact', text);
    const bio = validateBio(text);
    // "wa" is everyday Cebuano ("wa pa ko": not yet), not WhatsApp shorthand, on a Cebu board.
    const cebuanoWa = bio.category === 'messenger' && bio.match?.toLowerCase() === 'wa';
    if (!bio.ok && !cebuanoWa) {
      if (bio.category === 'financial') return fail('payment', text);
      if (bio.category === 'messenger') return fail('off_platform', text);
      return fail('contact', text);
    }
    return { ok: true, text };
  }

  // pass_note: mask whatever contact-shaped text is left.
  return { ok: true, text: maskContacts(text) };
}
