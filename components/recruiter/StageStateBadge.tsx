import { CircleDot, Lock } from "lucide-react";
import type { StageProgressState } from "@/lib/pipeline";
import { messages } from "@/lib/messages/en";

const text = messages.recruiter.stages;
const base = "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold uppercase tracking-wider";

// Every state has a word and an icon as well as a colour, so colour is never the only cue
export function StageStateBadge({ state }: { state: StageProgressState }) {
  if (state === "DONE") {
    return (
      <span className={`${base} bg-(--stage-done) text-(--on-dark)`}>
        <Lock aria-hidden="true" className="size-3.5" />
        {text.finalized}
      </span>
    );
  }
  if (state === "CURRENT") {
    return (
      <span className={`${base} bg-(--stage-current) text-(--stage-current-text)`}>
        <CircleDot aria-hidden="true" className="size-3.5" />
        {text.stateCurrent}
      </span>
    );
  }
  return <span className={`${base} border border-(--line) text-(--muted)`}>{text.stateUpcoming}</span>;
}
