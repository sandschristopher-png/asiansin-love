/** The notices a member sees in the header bell, in Updates on My board and in the live banner. No imports: used everywhere. */
export const NOTICE_TYPES = [
  'seat_request', 'seat_approved', 'seat_declined', 'waitlist_open', 'meetup_moved', 'meetup_cancelled', 'seat_left', 'down_to_two',
  'say_hi', 'say_hi_accepted', 'pass_note', 'no_show', 'fraud_ban',
] as const;
export type NoticeType = (typeof NOTICE_TYPES)[number];

/** Meetups are posted at most two weeks ahead, so an older notice is about something that is over. */
export const NOTICE_DAYS = 14;
export const NOTICE_LIMIT = 20;
export const noticesSince = (now = Date.now()) => new Date(now - NOTICE_DAYS * 86_400_000).toISOString();

export interface Notice {
  id: string;
  title: string;
  description: string | null;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
  /** Group chat notices only: how many messages this one stands for. */
  chat_unread?: number | null;
}

/** The pass whose chat a notice opens, or null for every other notice. */
export const chatPassId = (link: string | null | undefined) => /^\/pass\/([0-9a-f-]{36})#notes$/i.exec(link ?? '')?.[1] ?? null;

/** Only pages of this site. Anything else opens My board. */
export const noticeHref = (n: Pick<Notice, 'link_url'>) => (n.link_url?.startsWith('/') && !n.link_url.startsWith('//') ? n.link_url : '/me');

export function noticeAge(iso: string, now = Date.now()): string {
  const min = Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000));
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  if (min < 1440) return `${Math.floor(min / 60)} h ago`;
  const d = Math.floor(min / 1440);
  return d === 1 ? 'Yesterday' : `${d} days ago`;
}
