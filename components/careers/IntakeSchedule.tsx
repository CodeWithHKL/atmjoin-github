import { formatDate } from "@/components/careers/intakes";
import { messages } from "@/lib/messages/en";
import type { IntakeDetail } from "@/lib/queries/intake-detail";

const text = messages.intakeDetail;

// Each stage reads "TBA" until a recruiter sets it
export function IntakeSchedule({ schedule }: { schedule: IntakeDetail["schedule"] }) {
  return (
    <div>
      <header className="mb-4 max-w-2xl">
        <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
          {text.scheduleTitle}
        </h2>
        <p className="mt-2 text-(--muted)">{text.scheduleIntro}</p>
      </header>
      <ol className="divide-y divide-(--line) border-y border-(--line)">
        {schedule.map((entry, index) => {
          const parts = [entry.date && formatDate(entry.date), entry.time, entry.venue].filter(
            Boolean,
          );
          return (
            <li key={entry.stage} className="grid gap-1 py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
              <span className="font-(family-name:--font-rajdhani) text-lg font-bold uppercase tracking-wide">
                {index + 1}. {messages.stage[entry.stage]}
              </span>
              <span className={parts.length ? "" : "text-(--muted)"}>
                {parts.length ? parts.join(" · ") : text.tba}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
