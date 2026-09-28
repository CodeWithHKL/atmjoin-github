import { formatDate } from "@/components/careers/intakes";
import { messages } from "@/lib/messages/en";
import type { MyProgress } from "@/lib/queries/stages";

const text = messages.applications;

export function ApplicationSchedule({ progress }: { progress: MyProgress }) {
  if (!progress.schedule) return null;
  const { scheduledOn, scheduledTime, venue } = progress.schedule;
  const parts = [scheduledOn && formatDate(scheduledOn), scheduledTime, venue].filter(Boolean);
  return (
    <div>
      <h3 className="font-(family-name:--font-rajdhani) text-lg font-bold uppercase tracking-wide">
        {text.scheduleTitle}
      </h3>
      <p className="text-(--muted)">{text.scheduleFor(messages.stage[progress.currentStage])}</p>
      <p className={`mt-1 font-semibold ${parts.length ? "" : "text-(--muted)"}`}>
        {parts.length ? parts.join(" · ") : messages.intakeDetail.tba}
      </p>
    </div>
  );
}
