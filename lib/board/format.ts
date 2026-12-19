import { TIME_SLOTS, type TimeSlot } from '@/lib/markets';

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-18" -> "Fri 18 Dec" (the local date as stored, no time zone shift). */
export function fmtDate(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return date;
  return `${WEEKDAY[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH[d.getUTCMonth()]}`;
}

const fmtHour12 = (hour: number) => {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  const period = hour >= 12 && hour < 24 ? 'PM' : 'AM';
  return `${h} ${period}`;
};

/** "afternoon" -> "12 PM to 5 PM" (local time). */
export function slotTimes(slot: TimeSlot | string): string {
  const s = TIME_SLOTS.find((t) => t.key === slot);
  return s ? `${fmtHour12(s.startHour)} to ${fmtHour12(s.endHour)}` : '';
}

export function seatsOpen(t: { seats_total: number; seats_taken: number }): number {
  return Math.max(0, t.seats_total - t.seats_taken);
}

/** "2 of 4 seats open" / "Meetup full". */
export function seatsLine(t: { seats_total: number; seats_taken: number }): string {
  const open = seatsOpen(t);
  return open === 0 ? 'Meetup full' : `${open} of ${t.seats_total} seats open`;
}

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "June 2027" from "2027-06-01". */
export function fmtMonth(date: string | null): string {
  if (!date) return '';
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? '' : `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
