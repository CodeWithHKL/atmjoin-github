import type { IntakeStatus } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";

// One colour per lifecycle state. The state is also written out, so colour is never the only cue.
export const INTAKE_STATUS_COLOUR: Record<IntakeStatus, string> = {
  DRAFT: "var(--intake-draft)",
  PUBLISHED: "var(--intake-published)",
  COMPLETED: "var(--intake-completed)",
  CANCELLED: "var(--intake-cancelled)",
};

export function IntakeStatusBadge({ status }: { status: IntakeStatus }) {
  return (
    <span
      className="inline-block px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-(--on-dark)"
      style={{ backgroundColor: INTAKE_STATUS_COLOUR[status] }}
    >
      {messages.recruiter.status[status]}
    </span>
  );
}
