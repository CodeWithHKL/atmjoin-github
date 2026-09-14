import { TIME_ZONE } from "@/lib/config";

// Injectable so date-dependent rules (open/close, offer deadlines) are testable.
export type Clock = () => Date;

export const systemClock: Clock = () => new Date();

/** Today's calendar date in Malaysia as YYYY-MM-DD. */
export function malaysiaToday(clock: Clock = systemClock): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(clock());
}

/**
 * Current Malaysia wall-clock time as YYYY-MM-DDTHH:mm. Malaysia has no daylight saving,
 * so strings in this format compare chronologically.
 */
export function malaysiaNow(clock: Clock = systemClock): string {
  return toMalaysiaDateTime(clock());
}

/** An instant as Malaysia wall-clock YYYY-MM-DDTHH:mm (minute precision, seconds dropped). */
export function toMalaysiaDateTime(value: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(value);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((candidate) => candidate.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

/**
 * Malaysia wall-clock YYYY-MM-DDTHH:mm to an instant. A close time covers its whole minute
 * (ends at :59.999) so the minute shown to users is the last one applying is allowed.
 */
export function fromMalaysiaDateTime(value: string, edge: "start" | "end" = "start"): Date {
  return new Date(`${value}:${edge === "end" ? "59.999" : "00.000"}+08:00`);
}

/** The calendar date part of a Malaysia wall-clock YYYY-MM-DDTHH:mm. */
export function malaysiaDateOf(value: string): string {
  return value.slice(0, 10);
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
