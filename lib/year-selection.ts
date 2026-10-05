import { fromMalaysiaDateTime, malaysiaToday, systemClock, type Clock } from "@/lib/clock";

/** A calendar year (Malaysia time), or every year. */
export type YearSelection = number | "all";

const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

export function currentMalaysiaYear(clock: Clock = systemClock): number {
  return Number(malaysiaToday(clock).slice(0, 4));
}

/**
 * The year picked in the `?year=` filter. `all` means every year, a four-digit year means that year, and anything
 * else (missing, junk, out of range) falls back to the current year, so a stale link never shows an unexpected view.
 */
export function parseYearSelection(raw: unknown, currentYear: number): YearSelection {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.toString().trim();
  if (value === "all") return "all";
  if (value && /^\d{4}$/.test(value)) {
    const year = Number(value);
    if (year >= MIN_YEAR && year <= MAX_YEAR) return year;
  }
  return currentYear;
}

/** The `?year=` value for a selection: empty when it is the default, so the plain URL means "this year". */
export function yearParam(selection: YearSelection, currentYear: number): string {
  return selection === currentYear ? "" : String(selection);
}

/**
 * The instants an intake's open time must fall in for that year: from 00:00 on 1 January to 00:00 on the next
 * 1 January, Malaysia time. `all` covers everything.
 */
export function yearRange(selection: YearSelection): { start: Date; end: Date } {
  if (selection === "all") return { start: new Date("1970-01-01T00:00:00Z"), end: new Date("9999-12-31T00:00:00Z") };
  return {
    start: fromMalaysiaDateTime(`${selection}-01-01T00:00`),
    end: fromMalaysiaDateTime(`${selection + 1}-01-01T00:00`),
  };
}
