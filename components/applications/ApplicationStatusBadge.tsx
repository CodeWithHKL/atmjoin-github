import type { ApplicationStatus } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";

// One colour per state, with a text colour that stays readable on it. The state is also written out, so colour is never the only cue.
const STYLE: Record<ApplicationStatus, string> = {
  IN_PROGRESS: "bg-(--state-progress) text-(--on-dark)",
  SELECTED: "bg-(--state-selected) text-(--on-dark)",
  WAITLISTED: "bg-(--state-waitlisted) text-(--on-light)",
  REJECTED: "bg-(--state-rejected) text-(--on-dark)",
  WITHDRAWN: "bg-(--state-withdrawn) text-(--on-dark)",
};

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span
      className={`inline-block px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${STYLE[status]}`}
    >
      {messages.applications.status[status]}
    </span>
  );
}
