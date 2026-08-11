import { Check, Circle, Clock, X } from "lucide-react";
import type { ApplicantStageStatus } from "@/lib/pipeline";
import { messages } from "@/lib/messages/en";
import type { ProgressStep } from "@/lib/queries/stages";

const text = messages.applications;

const ICON: Record<ApplicantStageStatus, typeof Check> = {
  PASSED: Check,
  FAILED: X,
  IN_REVIEW: Clock,
  UPCOMING: Circle,
};

const STYLE: Record<ApplicantStageStatus, string> = {
  PASSED: "border-(--status-open) bg-(--status-open) text-(--on-dark)",
  FAILED: "border-(--danger) bg-(--danger) text-(--on-dark)",
  IN_REVIEW: "border-(--accent) bg-(--accent) text-(--on-accent)",
  UPCOMING: "border-(--line) text-(--muted)",
};

// The state is written out, so it never depends on colour alone
export function StageStepper({ steps }: { steps: ProgressStep[] }) {
  return (
    <ol className="grid grid-cols-5 gap-2">
      {steps.map((step) => {
        const Icon = ICON[step.status];
        return (
          <li key={step.stage} className="flex flex-col items-center text-center">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-full border-2 ${STYLE[step.status]}`}
            >
              <Icon size={16} aria-hidden />
            </span>
            <span className="mt-2 text-xs font-bold uppercase tracking-wide sm:text-sm">
              {messages.stage[step.stage]}
            </span>
            <span className="text-xs text-(--muted)">{text.stageStatus[step.status]}</span>
          </li>
        );
      })}
    </ol>
  );
}
