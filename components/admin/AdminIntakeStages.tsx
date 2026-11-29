import { formatDate } from "@/components/careers/intakes";
import { StageStateBadge } from "@/components/recruiter/StageStateBadge";
import { messages } from "@/lib/messages/en";
import type { StageOverview } from "@/lib/queries/stages";

const text = messages.admin.intakes;

function scheduleLine(stage: StageOverview): string {
  const parts = [
    stage.scheduledOn ? formatDate(stage.scheduledOn) : null,
    stage.scheduledTime,
    stage.venue,
  ].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(" · ") : text.tba;
}

// The five stages in order: state, schedule and how the applicants at each stand now (counts only)
export function AdminIntakeStages({ stages }: { stages: readonly StageOverview[] }) {
  return (
    <ol className="mt-4 divide-y divide-(--line) border-y border-(--line)">
      {stages.map((stage) => (
        <li key={stage.stage} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 py-4">
          <div>
            <p className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight">
              {messages.stage[stage.stage]}
            </p>
            <p className="mt-1 text-sm text-(--muted)">
              {text.schedule}: {scheduleLine(stage)}
            </p>
            {stage.state === "CURRENT" && (
              <p className="mt-1 text-sm">
                {text.atStage}:{" "}
                {text.counts(
                  stage.counts.PENDING,
                  stage.counts.PASSED,
                  stage.counts.FAILED,
                  stage.counts.FLAGGED,
                )}
              </p>
            )}
          </div>
          <StageStateBadge state={stage.state} />
        </li>
      ))}
    </ol>
  );
}
