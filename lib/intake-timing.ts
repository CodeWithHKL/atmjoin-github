import { malaysiaDateOf, toDateOnly } from "@/lib/clock";

export type IntakeTiming =
  | { kind: "opens_in"; days: number }
  | { kind: "closes_in"; days: number }
  | { kind: "closes_today" }
  | { kind: "closed" };

const MS_PER_DAY = 86_400_000;

function daysBetween(from: string, to: string): number {
  return Math.round((toDateOnly(to).getTime() - toDateOnly(from).getTime()) / MS_PER_DAY);
}

/**
 * Days left, counted in Malaysia calendar days. Times are YYYY-MM-DDTHH:mm; "closed" is
 * decided by the exact close time, so an intake closing at 10:00 reads "closes today" until then.
 */
export function intakeTiming(opensAt: string, closesAt: string, now: string): IntakeTiming {
  const today = malaysiaDateOf(now);
  if (now < opensAt) return { kind: "opens_in", days: daysBetween(today, malaysiaDateOf(opensAt)) };
  if (now > closesAt) return { kind: "closed" };
  const days = daysBetween(today, malaysiaDateOf(closesAt));
  return days === 0 ? { kind: "closes_today" } : { kind: "closes_in", days };
}
