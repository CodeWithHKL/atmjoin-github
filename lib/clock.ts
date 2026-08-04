import { TIME_ZONE } from "@/lib/config";

// Injectable so date-dependent rules (open/close, offer deadlines) are testable.
export type Clock = () => Date;

export const systemClock: Clock = () => new Date();

/** Today's calendar date in Malaysia as YYYY-MM-DD. */
export function malaysiaToday(clock: Clock = systemClock): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(clock());
}

/** Convert a date-only DB value (UTC midnight) to YYYY-MM-DD. */
export function dateOnlyToString(value: Date): string {
  return value.toISOString().slice(0, 10);
}

/** YYYY-MM-DD to the UTC-midnight Date that Prisma uses for @db.Date columns. */
export function toDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

/** YYYY-MM-DD plus a number of calendar days. */
export function addDays(date: string, days: number): string {
  const value = toDateOnly(date);
  value.setUTCDate(value.getUTCDate() + days);
  return dateOnlyToString(value);
}
