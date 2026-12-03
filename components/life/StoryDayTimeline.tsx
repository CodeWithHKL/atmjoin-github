import type { StoryDay } from "./storyDetails";

// A typical working day as a vertical timeline, the time in the heading font
export function StoryDayTimeline({ day }: { day: readonly StoryDay[] }) {
  return (
    <ol className="mt-4 border-l-2 border-(--line)">
      {day.map((entry) => (
        <li key={entry.time} className="relative pb-5 pl-6 last:pb-0">
          <span aria-hidden className="absolute -left-[7px] top-1.5 size-3 rounded-full bg-(--accent)" />
          <p className="font-(family-name:--font-rajdhani) text-xl font-bold leading-none tracking-tight text-(--fg)">
            {entry.time}
          </p>
          <p className="mt-1">{entry.activity}</p>
        </li>
      ))}
    </ol>
  );
}
