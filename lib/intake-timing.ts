import { toDateOnly } from "@/lib/clock";

export type IntakeTiming =
  | { kind: "opens_in"; days: number }
  | { kind: "closes_in"; days: number }
  | { kind: "closes_today" }
  | { kind: "closed" };

const MS_PER_DAY = 86_400_000;

function daysBetween(from: string, to: string): number {
  return Math.round((toDateOnly(to).getTime() - toDateOnly(from).getTime()) / MS_PER_DAY);
}

/** Days left, derived from date-only values. Dates are YYYY-MM-DD in Malaysia time; the close date is inclusive. */
export function intakeTiming(opensOn: string, closesOn: string, today: string): IntakeTiming {
  if (today < opensOn) return { kind: "opens_in", days: daysBetween(today, opensOn) };
  if (today > closesOn) return { kind: "closed" };
  const days = daysBetween(today, closesOn);
  return days === 0 ? { kind: "closes_today" } : { kind: "closes_in", days };
}
