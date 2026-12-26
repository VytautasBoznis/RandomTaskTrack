const DAY = 86_400_000;

const parse = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00`);

const isoOf = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Local, not UTC: just after midnight in Vilnius it is already the new day. */
export const todayIso = () => isoOf(new Date());

/** The local day a UTC timestamp fell on. */
export const localDay = (timestamp: string) => isoOf(new Date(timestamp));

/** By the calendar rather than by 24 hours, which a clock change would throw off. */
export function addDays(iso: string, days: number) {
  const date = parse(iso);

  date.setDate(date.getDate() + days);

  return isoOf(date);
}

/** Rounded, because a day across a clock change is 23 or 25 hours long. */
const daysBetween = (from: string, to: string) => Math.round((parse(to).getTime() - parse(from).getTime()) / DAY);

/** "Wednesday 23 December" */
export const longDay = (iso: string) =>
  parse(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

/** "23 Dec", with the year once it is not this one. */
export function shortDate(iso: string) {
  const date = parse(iso);

  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  });
}

/** "Today", "Tomorrow", "Fri 25 Dec" — how a date is said, not how it is stored. */
export function dayLabel(iso: string, today: string) {
  const days = daysBetween(today, iso);

  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';

  return `${parse(iso).toLocaleDateString('en-GB', { weekday: 'short' })} ${shortDate(iso)}`;
}

export function lateBy(iso: string, today: string) {
  const days = daysBetween(iso, today);

  return `${days} day${days === 1 ? '' : 's'} late`;
}

/** "in 47 days" / "8 days ago" */
export function countdown(days: number): string {
  if (days === 0) return 'today';
  if (days < 0) return `${-days} day${days === -1 ? '' : 's'} ago`;

  if (days < 60) return `in ${days} day${days === 1 ? '' : 's'}`;

  const months = Math.round(days / 30);

  return months < 24 ? `in ${months} months` : `in ${Math.round(days / 365)} years`;
}

/** "December 2026" */
export const monthLabel = (iso: string) =>
  parse(`${iso.slice(0, 7)}-01`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

export const money = (value: number, currency: string, digits = 2) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: digits }).format(value);
