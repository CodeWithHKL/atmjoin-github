import { Lock } from "lucide-react";
import { messages } from "@/lib/messages/en";

// The reason is the tooltip and the screen reader text, so the lock is never explained by the icon alone
export function LockedBadge({ reason }: { reason: string }) {
  return (
    <span
      title={reason}
      className="ml-2 inline-flex items-center gap-1 align-middle text-xs font-bold uppercase tracking-wider text-(--muted)"
    >
      <Lock aria-hidden="true" className="size-3.5" />
      {messages.recruiter.form.locked}
      <span className="sr-only">: {reason}</span>
    </span>
  );
}
