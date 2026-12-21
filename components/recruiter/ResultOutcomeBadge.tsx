import { Check, CircleDashed, Flag, X, type LucideIcon } from "lucide-react";
import type { ResultOutcome } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";

const STYLE: Record<ResultOutcome, { className: string; Icon: LucideIcon }> = {
  PENDING: { className: "border-dashed border-(--muted) text-(--muted)", Icon: CircleDashed },
  PASSED: { className: "border-transparent bg-(--state-selected) text-(--on-dark)", Icon: Check },
  FAILED: { className: "border-transparent bg-(--state-rejected) text-(--on-dark)", Icon: X },
  FLAGGED: { className: "border-transparent bg-(--stage-current) text-(--stage-current-text)", Icon: Flag },
};

export function ResultOutcomeBadge({ outcome }: { outcome: ResultOutcome }) {
  const { className, Icon } = STYLE[outcome];
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${className}`}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {messages.recruiter.stages.outcome[outcome]}
    </span>
  );
}
