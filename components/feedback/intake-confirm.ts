import type { Branch, Track } from "@/generated/prisma/enums";
import { formatDateTime } from "@/components/careers/intakes";
import { newConfirmNumber } from "@/lib/confirmation";
import { messages } from "@/lib/messages/en";
import { questionOptions } from "./ask";
import type { ConfirmOptions } from "./ConfirmDialog";

const text = messages.intakeConfirm;

export interface IntakeConfirmFacts {
  code: string;
  title: string;
  branch: Branch;
  track: Track;
  location?: string;
  /** Malaysia wall-clock time, YYYY-MM-DDTHH:mm. */
  closesAt?: string;
}

function intakeDetails(facts: IntakeConfirmFacts): { label: string; value: string }[] {
  return [
    { label: text.intake, value: facts.title },
    { label: text.branch, value: messages.admin.branch[facts.branch] },
    { label: text.track, value: messages.recruiter.track[facts.track] },
    ...(facts.location ? [{ label: text.location, value: facts.location }] : []),
    ...(facts.closesAt ? [{ label: text.closes, value: formatDateTime(facts.closesAt) }] : []),
  ];
}

/**
 * Applying names the intake in full and asks for a fresh six-digit number to be typed back, so
 * nobody applies to the wrong drive by a stray click.
 */
export function applyConfirmOptions(
  facts: IntakeConfirmFacts,
  question: string,
  confirmLabel: string,
): ConfirmOptions {
  return {
    ...questionOptions(question, { confirmLabel }),
    details: intakeDetails(facts),
    confirmNumber: newConfirmNumber(),
  };
}

/** Withdrawing cannot be undone once the intake closes, so it asks for a typed number too. */
export function withdrawConfirmOptions(facts: IntakeConfirmFacts & { applicationCode: string }): ConfirmOptions {
  return {
    ...questionOptions(text.withdrawQuestion, { confirmLabel: messages.applications.withdraw, tone: "danger" }),
    details: [...intakeDetails(facts), { label: text.application, value: facts.applicationCode }],
    confirmNumber: newConfirmNumber(),
  };
}
