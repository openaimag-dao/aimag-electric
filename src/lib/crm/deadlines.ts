/**
 * Deadlines by the company's working hours: Mon–Fri, 09:00–18:00 in Shymkent
 * (see siteConfig.contacts.workingHours). Kazakhstan has one time zone, UTC+5,
 * without daylight saving. Public holidays are not taken into account.
 */
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const ZONE = 5 * HOUR;
const OPENS = 9 * HOUR;
const CLOSES = 18 * HOUR;

/** Until an administrator sets working hours: a day by the clock. */
export const DEFAULT_REPLY_HOURS = 24;

export function addWorkingHours(from: Date, hours: number): Date {
  let at = from.getTime() + ZONE; // local time, read with the UTC methods
  let left = hours * HOUR;
  for (;;) {
    const midnight = Math.floor(at / DAY) * DAY;
    const weekday = new Date(midnight).getUTCDay();
    const start = Math.max(at, midnight + OPENS);
    const free = weekday === 0 || weekday === 6 ? 0 : midnight + CLOSES - start;
    if (free > 0) {
      if (left <= free) return new Date(start + left - ZONE);
      left -= free;
    }
    at = midnight + DAY;
  }
}

/** When a request must be answered by. */
export function replyDeadline(createdAt: Date, replyHours: number | null): Date {
  return replyHours
    ? addWorkingHours(createdAt, replyHours)
    : new Date(createdAt.getTime() + DEFAULT_REPLY_HOURS * HOUR);
}

/** The end of a day stored as a date (midnight UTC), in Kazakhstan. */
export function endOfDate(date: Date): Date {
  return new Date(date.getTime() + DAY - ZONE);
}

export function daysSince(date: Date, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - date.getTime()) / DAY));
}

/**
 * The probability of a deal that moves to another stage: the new stage's
 * value, unless a manager set their own.
 */
export function movedProbability(
  current: number,
  from: number | null | undefined,
  to: number | null | undefined
): number {
  const untouched = current === 0 || current === from;
  return untouched && to !== null && to !== undefined ? to : current;
}
