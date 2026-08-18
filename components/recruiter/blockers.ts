import type { FinalizeBlocker } from "@/lib/pipeline";
import { messages } from "@/lib/messages/en";

const text = messages.recruiter.stages;

export function describeBlocker(blocker: FinalizeBlocker): string {
  switch (blocker.code) {
    case "ALREADY_FINALIZED":
    case "PREVIOUS_STAGE_NOT_FINALIZED":
    case "INTAKE_STILL_OPEN":
      return text.blockers[blocker.code];
    case "PENDING_RESULTS":
      return text.pendingBlocker(blocker.count);
    case "FLAGGED_RESULTS":
      return text.flaggedBlocker(blocker.count);
  }
}
