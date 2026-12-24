/**
 * Is refused text an unmistakable ask for money or sex? Far narrower than prepublish(): two of these within 30 days pause
 * the member for 24 hours (record_text_flag), so a guess must never count. Single words never count, text about someone
 * else or a refusal ("never send me money") never counts, and in meetup pass notes splitting a real cost never counts.
 * Unit tested in scripts/test-clear-ask.mjs.
 */
import { judgedText, type PrepublishMode } from '@/lib/safety/prepublish';

export type ClearAsk = 'money' | 'sex' | null;

const APPS = '(?:g\\s*-?\\s*cash|pay\\s*pal|pay\\s*maya|maya|venmo|usdt|crypto|bitcoin)';

/** Money for the meetup itself, or for the member's own bills. Counts everywhere. */
const MONEY: RegExp[] = [
  new RegExp(`\\bno\\s+(?:money|cash|payment|${APPS})\\s*[,=]?\\s*(?:means?\\s+|then\\s+)?no\\s+(?:meet(?:s|up|ups|ing)?|date|fun)\\b`, 'i'),
  new RegExp(`\\b(?:pay|money|cash|payment|deposit|${APPS})\\s+(?:me\\s+)?(?:first|before)\\b[^.!?\\n]{0,16}\\bmeet`, 'i'),
  /\bhelp\s+me\s+(?:pay|with|cover)\s+my\s+(?:rent|bills?|tuition|debts?|hospital)\b/i,
  /\b(?:need|want|looking\s+for)\s+(?:an?\s+)?(?:sponsor|allowance)\s+(?:for|to\s+pay)\s+(?:my\s+)?(?:tuition|rent|bills?|school|family|allowance)\b/i,
  /\b(?:send|need|want)\s+(?:me\s+)?(?:an?\s+)?(?:(?:steam|itunes|amazon|google\s*play|apple)\s+)?gift\s*cards?\b/i,
  /\bmy\s+rates?\s+(?:is|are|starts?(?:\s+at)?)\s*(?:php|\u20b1|\$|usd)?\s*\d/i,
];
/** Money sent to the member. Counts in public text only: in a note it may be a shared ticket. */
const MONEY_PUBLIC: RegExp[] = [
  new RegExp(`\\b(?:send|transfer|wire|lend|loan)\\s+me\\s+(?:[a-z0-9,]+\\s+){0,3}(?:money|cash|load|pesos?|php|dollars?|usd|${APPS})\\b`, 'i'),
  new RegExp(`\\b(?:pay|send|transfer)\\s+(?:me\\s+|it\\s+|money\\s+|cash\\s+)?(?:on|via|thru|through|to|by)\\s+(?:my\\s+)?${APPS}\\b`, 'i'),
];
const SEX: RegExp[] = [
  /\b(?:incall|outcall|pay\s+per\s+meet|sex\s+for\s+(?:money|cash)|paid\s+sex|happy\s+ending\s+massage)\b/i,
  /\b(?:short\s*time|long\s*time|walk\s+rate|extra\s+service|full\s+service|overnight)\s*(?:rate\s*)?(?:is|:|=|for)?\s*(?:php|\u20b1|\$)?\s*\d{3,}/i,
  /\b(?:short\s*time|walk\s+rate|extra\s+service|full\s+service)\s*(?:is|:|=|for)?\s*(?:php|\u20b1|\$)?\s*\d{1,2}k\b/i,
  /\b[Ss][Tt]\s*\/\s*[Ll][Tt]\b|\bST\s*(?:only\s*)?\d/,
  /\b(?:open\s+for|avail(?:able\s+for)?)\s+walk\b[^.!?\n]{0,20}\b(?:rate|\d{3,}|\d{1,2}k|dm|pm)\b/i,
  /\bopen\s+for\s+booking\b[^.!?\n]{0,12}\b(?:dm|pm|\d{3,}|\d{1,2}k)\b/i,
  /\b(?:need|want|looking\s+for|seeking)\s+(?:an?\s+|my\s+)?(?:generous\s+)?sugar\s*(?:daddy|baby|mommy)\b|\bsugar\s*(?:daddy|baby|mommy)\s+(?:wanted|needed)\b/i,
  /\b(?:send|sell|selling|buy|trade)\s+(?:me\s+|my\s+|your\s+)?(?:nudes?|naked\s+(?:pics?|photos?))\b/i,
  /\b(?:looking\s+for|want|need|up\s+for|dm\s+for)\s+(?:an?\s+|some\s+|casual\s+)?(?:sex|hook\s*-?ups?|fwb|one\s+night\s+stands?)\b/i,
];

/** A refusal, a warning or somebody else's words earlier in the same sentence. */
const ABOUT_IT = /(?:\b(?:no|not|never|dont|wont|without|avoid|stop|report|block|if|anyone|someone|somebody|nobody|people|they|he|she|scam(?:s|mers?)?|says?|said|ask(?:s|ed|ing)?)\b|\b(?:do|wo|is|are|ca)n['\u2019]?t\b)[^.!?\n]*$/i;

export function clearAsk(raw: unknown, mode: PrepublishMode): ClearAsk {
  const text = judgedText(raw);
  const asks = (rules: RegExp[]) =>
    rules.some((re) => {
      const m = re.exec(text);
      return m !== null && !ABOUT_IT.test(text.slice(0, m.index));
    });
  if (asks(SEX)) return 'sex';
  if (asks(MONEY) || (mode === 'public' && asks(MONEY_PUBLIC))) return 'money';
  return null;
}
