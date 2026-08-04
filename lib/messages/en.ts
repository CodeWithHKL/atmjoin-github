import type { IntakeTiming } from "@/lib/intake-timing";

// User-facing text that is built from data lives here, so Bahasa Malaysia can be added next to it.
// Static page copy still sits in the data files beside each page section (components/*/data.ts).
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const messages = {
  intakeTiming(timing: IntakeTiming): string {
    switch (timing.kind) {
      case "opens_in":
        return `Opens in ${plural(timing.days, "day")}`;
      case "closes_in":
        return `${plural(timing.days, "day")} left`;
      case "closes_today":
        return "Closes today";
      case "closed":
        return "Closed";
    }
  },
} as const;
