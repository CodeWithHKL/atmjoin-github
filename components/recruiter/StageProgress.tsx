import { Lock } from "lucide-react";
import type { Stage } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import type { StageProgressState } from "@/lib/pipeline";

const text = messages.recruiter.stages;

const STATE_LABEL: Record<StageProgressState, string> = {
  DONE: text.finalized,
  CURRENT: text.stateCurrent,
  UPCOMING: text.stateUpcoming,
};

const STEP_CLASS: Record<StageProgressState, string> = {
  DONE: "border-(--stage-done)",
  CURRENT: "border-(--stage-current-edge) bg-(--stage-current-tint) font-bold",
  UPCOMING: "border-(--line) text-(--muted)",
};

export function stageAnchor(stage: Stage): string {
  return `stage-${stage.toLowerCase()}`;
}

// The whole pipeline at a glance; each step jumps to its card below
export function StageProgress({ steps }: { steps: { stage: Stage; state: StageProgressState }[] }) {
  return (
    <nav aria-label={text.progressLabel}>
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {steps.map((step, index) => (
          <li key={step.stage}>
            <a
              href={`#${stageAnchor(step.stage)}`}
              aria-current={step.state === "CURRENT" ? "step" : undefined}
              className={`block border-t-4 px-3 py-2 text-sm ${STEP_CLASS[step.state]}`}
            >
              <span className="block font-(family-name:--font-rajdhani) text-lg uppercase tracking-tight">
                {index + 1}. {messages.stage[step.stage]}
              </span>
              <span className="mt-0.5 flex items-center gap-1 text-xs uppercase tracking-wider">
                {step.state === "DONE" && <Lock aria-hidden="true" className="size-3" />}
                {STATE_LABEL[step.state]}
              </span>
            </a>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-sm text-(--muted)">{text.legend}</p>
    </nav>
  );
}
