import { intakeFieldLocks } from "@/lib/intake-rules";
import { messages } from "@/lib/messages/en";
import type { BranchIntakeDetail } from "@/lib/queries/recruiter-intake";
import { IntakeForm } from "./IntakeForm";
import { toFormValues } from "./intake-form-values";
import { LifecycleActions } from "./LifecycleActions";

const text = messages.recruiter.overview;

export function IntakeOverview({ intake }: { intake: BranchIntakeDetail }) {
  const completed = intake.status === "COMPLETED" || intake.status === "CANCELLED";
  const locked = intake.applicationCount > 0;
  const locks = intakeFieldLocks(intake);
  return (
    <div className="space-y-8">
      <p className="text-sm text-(--muted)">
        {text.code} {intake.code} · {text.applicationCount(intake.applicationCount)}
        {locked && ` · ${text.lockedNote}`}
      </p>
      <LifecycleActions
        intakeId={intake.id}
        intakeCode={intake.code}
        intakeTitle={intake.input.title}
        status={intake.status}
        applicationCount={intake.applicationCount}
        interviewFinalized={intake.interviewFinalized}
      />
      {/* Keyed by the stored values, so the form restarts from the saved intake after a save */}
      <fieldset disabled={completed} className="min-w-0">
        <IntakeForm
          key={JSON.stringify([intake.input, intake.requirements])}
          mode="edit"
          intakeId={intake.id}
          initial={toFormValues(intake.input)}
          initialRequirements={intake.requirements}
          locks={locks}
        />
      </fieldset>
    </div>
  );
}
