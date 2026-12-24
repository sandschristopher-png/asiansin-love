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
export type PrepublishCategory = 'contact' | 'payment' | 'off_platform' | 'harassment' | 'adult' | 'private_place' | 'dating' | 'empty' | 'too_long';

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
  private_place: 'Meet in a public place. Private homes, condos and hotel rooms are not allowed.',
  dating: 'Meet in Asia is for friends and small groups, not dating.',
  empty: 'Write a few words first.',
  too_long: 'That is longer than allowed.',
};

/** Launch-specific payment and scam phrases (Philippines and Cambodia), on top of the master dictionary. */
const PAYMENT_RULES: RegExp[] = [
  /\bg(?:e|ee)?\s*-?\s*[ck]ash\b/i,
  // Phone credit: 'send me 500 pesos load'. Not 'send me a load of photos'.
  /\bsend\s+me\s+(?:[a-z0-9]+\s+){0,3}load\b(?!\s+of\b)/i,
  // A demand, not a disclaimer: 'no money no meet'.
  /\bno\s+(?:money|g\s*-?\s*cash|cash|pay(?:ment)?|load|maya|allowance|deposit)\s*[,=]?\s*(?:means?\s+|then\s+)?no\s+(?:meet(?:s|up|ups|ing)?|date|deal|fun|honey|hang\s?out|reply|talk)\b/i,
  /\b(?:pay\s*pal|venmo|cash\s*app|zelle|revolut|payoneer|skrill|neteller|line\s?pay|prompt\s*pay)\b/i,
  // Cash App style tags and crypto wallet addresses.
  /(?:^|\s)\$[a-z][a-z0-9_]{2,19}\b/i,
  /\b(?:0x[a-f0-9]{40}|bc1[a-z0-9]{25,60})\b/i,
  /\bT[1-9A-HJ-NP-Za-km-z]{33}\b/,
  /\b(?:usdc|trc\s?-?20|erc\s?-?20|ethereum|litecoin|meta\s*mask|trust\s+wallet|seed\s+phrase)\b/i,
  /\b(?:my|your|ur)\s+(?:e-?|crypto\s+)?wallet\s*(?:address|id|number|no\.|:)/i,
  /\bbank\s+(?:transfer|details)\b/i,
  /\b(?:send|need|buy)\s+(?:me\s+)?(?:an?\s+|some\s+)?(?:(?:steam|itunes|amazon|google\s*play|apple)\s+)?gift\s*cards?\b/i,
  /\b(?:help|sponsor)\s+(?:me\s+)?(?:with\s+|pay\s+|cover\s+)?my\s+(?:rent|bills?|tuition|school\s+fees)\b/i,
  /\bpay\s*maya\b/i,
  /\b(?:via|thru|through|sa|send|sent|to|my|your)\s+maya\b/i,
  /\bmaya\s*(?:wallet|acct|account|number|no\.?|app|transfer|send)\b/i,
  /\b(?:crypto|bitcoin|btc|usdt|binance|gcrypto)\b/i,
  /\bETH\b/,
  /\b(?:send|pay|in|with|via|accept|buy|sell|trade|\d+)\s+eth\b|\beth\s+(?:wallet|address|ok|accepted|only)\b/i,
  /\ballowance\b/i,
  /\bwire\s*(?:me|transfer|money|the\s+money|funds?)\b/i,
  /\b(?:western\s*union|remittance|remit\s+(?:me|money)|moneygram|palawan\s*express|cebuana\s*lhuillier|m\s*lhuillier|mlhuillier|aba\s*(?:bank|pay|qr|account|number)|wing\s*(?:money|bank|account)|pi\s*pay|khqr|bakong|acleda\s*(?:pay|toanchet|account|qr)|true\s*money|gotyme|grab\s*pay|shopee\s*pay|coins\.ph)\b/i,
  /\b(?:send|pa\s*-?\s*load|loadan|e\s*-?\s*load)\s+(?:me\s+)?load\b|\bpaload\b|\bpa\s*load\b/i,
  /\b(?:send|need|bigay|padala)\s+(?:me\s+|ng\s+)?(?:pamasahe|pang\s*(?:taxi|grab|fare))\b/i,
  /\b(?:send|lend|borrow|need|owe)\s+(?:me\s+)?(?:money|cash|php|peso|pesos|usd|dollars?|riel)\b/i,
  // "Transfer to my ABA", "send it to my Wing": bank names that are also ordinary words need a money verb and an owner.
  /\b(?:send|sent|transfer|pay|deposit|padala)\b[^.!?\n]{0,24}\b(?:to|via|thru|through|into|on|sa)\s+(?:my|ur|your|his|her)\s+(?:aba|wing|acleda|wise|bdo|bpi|scb|bank|wallet|e-?wallet)\b/i,
  // "Pay the deposit to me first". Paying a venue its deposit is fine.
  /\b(?:pay|send|transfer|give)\s+(?:(?:the|a|your|ur|my|full|half|small)\s+){0,2}(?:deposit|down\s*payment|fee|fare|payment|money|cash|funds?)\s+(?:to|through|via)\s+me\b/i,
  /\b(?:investment|invest\s+with\s+me|trading\s+platform|forex|guaranteed\s+(?:profits?|returns?)|crypto\s+signal)\b/i,
];

/** Off-platform pushes (named apps). Contact-shaped text is handled by CONTACT_RULES. */
const OFF_PLATFORM_RULES: RegExp[] = [
  /\b(?:whats\s*app|wh?atsapp|watsapp|telegram|telegrm|wechat|we\s*chat|viber|signal\s+app|kakao\s*talk|snap\s*chat|instagram|insta|facebook|fb\s*messenger|messenger|tiktok|line\s*(?:id|app))\b/i,
  /\b(?:tg|ig)\b/i,
  /\b(?:add|text|dm|message|chat|msg|hit)\s+me\s+(?:on|at|via)\b/i,
];

/** Body comments, sexual remarks, and SE Asia solicitation slang (English, Tagalog/Taglish, Cebuano/Bisaya, and Khmer). */
const HARASSMENT_RULES: RegExp[] = [
  /\b(?:sexy|hot\s+body|nice\s+body|your\s+body|body\s+count|bra\s+size|cup\s+size|thicc|busty|boobs?|tits?|titties|booty|nice\s+ass|big\s+ass|your\s+ass)\b/i,
  /\b(?:nudes?|naked|send\s+pics|horny|sexting|sex|hookups?|hook\s+up|one\s+night|fwb|fubu|netflix\s+and\s+chill|car\s*fun|quickie)\b/i,
  // Capitals only: "ons" in small letters is the end of "add-ons".
  /\bONS\b|\b(?:for|any|up\s+for|want)\s+ons\b/,
  /\bnaughty\s+(?:fun|time|night|chat|girls?|boys?)\b|\b(?:feeling|get|be|something)\s+naughty\b/i,
  /\bst\s*\/\s*lt\b|\b(?:ST|LT)\s+(?:only|rate|available|\d)/i,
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

/** Homes and rented rooms. A hotel or condo's lobby, pool or cafe is still a shared place. */
const HOME_RULES: RegExp[] = [
  /\b(?:come|come\s+(?:over|up|back)|meet(?:\s+(?:me|up|us))?|hang\s?out|chill|join\s+(?:me|us)|visit\s+me)\s+(?:to|in|at|sa|inside)\s+(?:my|your|ur)\s+(?:condo|apartment|flat|studio|airbnb|unit|house|home|bedroom|place)\b(?!\s+(?:of\b|lobby|pool|gym|cafe|rooftop|building|gate|entrance|function))/i,
];

/** Offering or asking for paid company. */
const SOLICIT_RULES: RegExp[] = [
  /\b(?:dm|pm|msg|message|ask\s+me)\s+(?:me\s+)?(?:for|about)\s+(?:my\s+)?(?:rates?|prices?|services?)\b/i,
  /\bmy\s+(?:rates?|services?)\s+(?:is|are|starts?)\b(?!\s+(?:at|in|on)\s+(?:the\s+)?(?:church|chapel|mosque|temple|sunday))/i,
  /\brates?\s+(?:apply|negotiable)\b/i,
  /\bpaid\s+(?:companion(?:ship)?|dates?|company|meet\s?-?ups?)\b/i,
  /\bcompanion(?:ship)?\s+for\s+(?:the\s+night|hire|rent)\b/i,
  /\b(?:rent|hire)\s+(?:an?\s+|me\s+as\s+(?:an?\s+)?|your\s+)?(?:girlfriend|boyfriend|companion|gf|bf)\b/i,
];

/**
 * "No GCash please", "Not looking for sponsors", "Never send money to anyone": a host saying what they do not want. These
 * are cut out before the money and solicitation rules run, so only the rest of the text is judged. A clause counts only
 * when it ends right there, so "No GCash, PayPal me" and "No GCash but Maya works" are still caught by what follows.
 * "No money no meet" is a demand, not a disclaimer, so nothing is cut from it.
 */
const REFUSED =
  '(?:g\\s*-?\\s*cash|pay\\s*pal|venmo|cash\\s*app|zelle|maya|pay\\s*maya|crypto|bitcoin|payments?|money|loans?|investments?|solicit(?:ing|ation|ations)|sponsors?|sponsorships?|allowances?|hook\\s*-?ups?|escorts?|sugar\\s+(?:daddy|daddies|baby|babies)|sex|paid\\s+(?:companions?|dates?))';
const DISCLAIMER = new RegExp(
  `\\b(?:no|not|never|don['\u2019]?t|do\\s+not)\\s+(?:(?:please|looking|here|for|into|any|ask|asking|send|sending|accept|accepting)\\s+){0,4}${REFUSED}` +
    `(?:(?:\\s*,\\s*${REFUSED})*\\s*,?\\s*(?:or|and|/|&)\\s*(?:any\\s+)?${REFUSED})?` +
    `(?=\\s*(?:$|[.,;!)\\n]|(?:please|pls|thanks|thank\\s+you|here|allowed|needed|required|involved|at\\s+all|(?:to|from|between)\\s+(?:anyone|members|strangers|each\\s+other))(?=\\s*(?:$|[.,;!)\\n]))))`,
  'gi',
);
const DEMAND = /\bno\s+(?:meet(?:s|up|ups|ing)?|show|date|deal|fun|honey|hang\s?out|reply|talk)\b/i;

/**
 * Ordinary phrases that hold a blocked word: "IG spots", "one night in Cebu", "Bitcoin Pizza Day". Each is cut out before
 * the rules run, like a disclaimer, so anything else in the text is still judged. Add a phrase here, never a bare word.
 */
const APPS = '(?:instagram|insta|ig|facebook|fb|tiktok)';
const EVERYDAY: RegExp[] = [
  new RegExp(`\\b${APPS}[\\s-]*(?:spots?|worthy|able|photos?|pics|shots?|reels?|marketplace|cafes?|walls?|museum|feed)\\b`, 'gi'),
  new RegExp(`\\bfor\\s+(?:(?:your|the|our|my)\\s+)?(?:instagram|insta|ig|tiktok)(?=\\s*(?:please\\s*|pls\\s*)?(?:$|[.,;!)\\n]))`, 'gi'),
  /\bone\s+night\s+(?:in\s+(?!(?:my|your|ur|a|the|hotel|motel|bed|room)\b)[a-z]+|market|camping|hike|trip)\b/gi,
  /\b(?:walk|walking)\s+rate\s+(?:is\s+)?(?:slow|easy|relaxed|moderate|fast)\b/gi,
  /\bopen\s+for\s+booking\s+(?:an?\s+|the\s+|our\s+)?(?:[a-z]+\s+)?(?:courts?|tables?|tickets?|lanes?|van|boat|tour|class|venue|campsite)\b/gi,
];
/** Money words as a topic, a landmark or a house rule. Only cut when nothing in the text asks for or offers money. */
const EVERYDAY_MONEY: RegExp[] = [
  /\bbitcoin\s+pizza\s+day\b/gi,
  /\b(?:book\s+club|book|novel|movie|film|documentary|podcast|trivia|quiz|talk)\s*(?::|on|about)\s*(?:the\s+)?(?:crypto|bitcoin)\b/gi,
  /\b(?:crypto|bitcoin)\s+(?:trivia|documentary|podcasts?|books?|museum)\b/gi,
  /\binvestment\s+(?:podcasts?|books?|bank(?:er|ing)?|analyst|firm|club)\b/gi,
  /\b(?:no\s+allowance\s+for\s+(?:being\s+)?late(?:ness|comers)?|(?:baggage|luggage|time)\s+allowance)\b/gi,
  /\b(?:at|near|by|beside|behind|opposite|outside|next\s+to|in\s+front\s+of|across\s+from)\s+(?:the\s+)?(?:western\s+union|palawan\s+express|cebuana(?:\s+lhuillier)?|m\s*lhuillier|aba\s+bank|bangkok\s+bank|landbank|unionbank)\b/gi,
];
const MONEY_ASK = /\b(?:trad(?:e|er|ing)|profits?|earn|invest|signals?|send|sent|pay|paid|transfer|deposit|wire|wallet|buy|sell|lend|borrow|dm|pm)\b|\bmoney\b/i;

/** The text without everyday phrases. A full stop stands in for each, so the words either side never join up. */
function withoutEveryday(text: string): string {
  const cut = (t: string, rules: RegExp[]) => rules.reduce((out, re) => out.replace(re, ' . '), t);
  const rest = cut(text, EVERYDAY);
  return MONEY_ASK.test(rest) ? rest : cut(rest, EVERYDAY_MONEY);
}

function withoutDisclaimers(text: string): string {
  return DEMAND.test(text) ? text : text.replace(DISCLAIMER, ' ');
}

/** The text the rules judge: cleaned, without everyday phrases and disclaimers. */
export const judgedText = (raw: unknown) => withoutDisclaimers(withoutEveryday(normalizeText(raw)));

/** Looking for a partner. "Not looking for a girlfriend, just friends" is exactly what the board is for, so it passes. */
const DATING_RULES: RegExp[] = [
  /(?<!\b(?:not|never|isn['\u2019]?t|aren['\u2019]?t|without)\s+(?:here\s+)?)\b(?:looking|searching)\s+for\s+(?:(?!(?:for|with|and|to|my)\b)[a-z]+\s+){0,3}(?:girlfriend|boyfriend|gf|bf|wife|husband|lover|soulmate)\b(?!['\u2019]?s\b)/i,
];

/** "Looking for a date tonight", but not "a date that works", "date and time" or a disclaimer. */
const DATE_RULE =
  /(?<!\b(?:not|never|isn['\u2019]?t|aren['\u2019]?t|without)\s+(?:here\s+)?)\blooking\s+for\s+(?:an?\s+|my\s+|some\s+)(?:hot\s+|cute\s+|dinner\s+|coffee\s+)?dates?(?=\s*(?:$|[.,!?]|tonight|tomorrow|this\s+(?:week|weekend|friday|saturday|sunday)))/i;

/** Contact details: masked in pass notes, rejected in public text. Global flags for replace(). */
const CONTACT_RULES: RegExp[] = [
  /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/gi,
  /\b[a-z0-9._%+-]+\s*(?:\(at\)|\[at\]|\sat\s)\s*(?:gmail|yahoo|hotmail|outlook|icloud|proton(?:mail)?)(?:\s*(?:\.|dot)\s*com)?\b/gi,
  /\bhttps?:\/\/\S+/gi,
  /\bwww\s*\.\s*\S+/gi,
  /\b[a-z0-9-]{2,}\s*(?:\.|\[\s*dot\s*\]|\(\s*dot\s*\))\s*(?:com|net|org|ph|kh|io|me|co|app|ly|xyz|info|asia|link|gg)\b(?:\/\S*)?/gi,
  /(?:^|(?<=\s))@[a-z0-9_.]{3,}/gi,
  /\+\s?(?:63|855|1|44|61|65|66|84|62|60)[\s.-]?\d[\d\s.()-]{5,}\d/g,
  /(?:\d[\s.()-]{0,2}){7,}/g,
];

/** "24 12 2026" or "2026-12-24" has as many digits as a phone number. Only the whole run counts, so a number cannot hide in it. */
const isDate = (m: string) => /^\s*(?:(?:0?[1-9]|[12]\d|3[01])[\s.-](?:0?[1-9]|1[0-2])[\s.-]20\d\d|20\d\d[\s.-](?:0?[1-9]|1[0-2])[\s.-](?:0?[1-9]|[12]\d|3[01]))[\s.()-]*$/.test(m);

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
  for (const re of CONTACT_RULES) out = out.replace(re, (m) => (isDate(m) ? m : m.startsWith(' ') ? ` ${MASK}` : MASK));
  return out;
}

export function hasContact(text: string): boolean {
  return CONTACT_RULES.some((re) => (text.match(re) ?? []).some((m) => !isDate(m)));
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
  const plain = withoutEveryday(text);
  const judged = withoutDisclaimers(plain);
  if (anyMatch(PAYMENT_RULES, judged)) return fail('payment', text);

  const verdict = evaluateMasterSafety(judged);
  const cats = new Set(verdict.categories);
  if (cats.has(0) || cats.has(1) || cats.has(2)) return fail('adult', text);
  if (anyMatch(SOLICIT_RULES, judged) || anyMatch(ROOM_RULES, judged)) return fail('adult', text);
  if (anyMatch(HOME_RULES, judged)) return fail('private_place', text);
  if (cats.has(3)) return fail('payment', text);
  if (cats.has(4) || anyMatch(HARASSMENT_RULES, judged)) return fail('harassment', text);
  if (anyMatch(DATING_RULES, text) || DATE_RULE.test(text)) return fail('dating', text);
  // Named apps are an off-platform push everywhere. The master dictionary's softer contact cues ("my number is") block on
  // the public board, while in pass notes the detail itself is masked below instead.
  if (anyMatch(OFF_PLATFORM_RULES, plain) || (mode === 'public' && cats.has(5))) return fail('off_platform', text);

  if (mode === 'public') {
    if (hasContact(text)) return fail('contact', text);
    const bio = validateBio(judged.replace(/(?:\d[\s.()-]{0,2}){7,}/g, (m) => (isDate(m) ? ' ' : m)));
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
