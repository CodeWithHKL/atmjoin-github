import type { Stage } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import type { StageResultDetail } from "@/lib/queries/stages";

const text = messages.recruiter.stages;

interface RecordedValue {
  label: string;
  value: string;
}

// Verification records only an outcome, so it has nothing to list here.
// Medical values are sensitive; this is the same recruiter-only detail the entry form already shows.
function recordedValues(stage: Stage, detail: StageResultDetail): RecordedValue[] {
  switch (stage) {
    case "VERIFICATION":
      return [];
    case "APTITUDE":
      return detail.aptitudeScore === null ? [] : [{ label: text.score, value: String(detail.aptitudeScore) }];
    case "MEDICAL":
      return [
        ...(detail.heightCm === null ? [] : [{ label: text.heightCm, value: String(detail.heightCm) }]),
        ...(detail.weightKg === null ? [] : [{ label: text.weightKg, value: String(detail.weightKg) }]),
        ...(detail.fitForService === null
          ? []
          : [{ label: text.fitForService, value: detail.fitForService ? text.yes : text.no }]),
        ...(detail.doctorNote ? [{ label: text.doctorNote, value: detail.doctorNote }] : []),
      ];
    case "PHYSICAL":
      return [
        ...(detail.runSeconds === null
          ? []
          : [{ label: text.runTimeMinutes, value: messages.runTime(detail.runSeconds) }]),
        ...(detail.pushUps === null ? [] : [{ label: text.pushUps, value: String(detail.pushUps) }]),
        ...(detail.sitUps === null ? [] : [{ label: text.sitUps, value: String(detail.sitUps) }]),
      ];
    case "INTERVIEW":
      return detail.interviewScore === null ? [] : [{ label: text.score, value: String(detail.interviewScore) }];
  }
}

// Read-only view of what was recorded once a stage is finalized and its results are locked
export function StageResultSummary({ stage, detail }: { stage: Stage; detail: StageResultDetail | null }) {
  const values = detail ? recordedValues(stage, detail) : [];
  if (stage === "VERIFICATION") return null;
  return (
    <div>
      <h3 className="text-sm font-bold uppercase tracking-wider">{text.recordedTitle}</h3>
      {values.length === 0 ? (
        <p className="mt-2 text-sm text-(--muted)">{text.recordedNone}</p>
      ) : (
        <dl className="mt-2 grid gap-x-8 sm:grid-cols-2">
          {values.map((entry) => (
            <div key={entry.label} className="flex justify-between gap-4 border-b border-(--line) py-2 text-sm">
              <dt className="text-(--muted)">{entry.label}</dt>
              <dd className="font-semibold">{entry.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
