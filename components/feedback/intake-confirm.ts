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
 * Applying names the intake in full, so the applicant can see it is the one they mean. A plain
 * confirmation is enough: a mistaken application can be withdrawn before the Interview stage.
 */
export function applyConfirmOptions(
  facts: IntakeConfirmFacts,
  question: string,
  confirmLabel: string,
): ConfirmOptions {
  return {
    ...questionOptions(question, { confirmLabel }),
    details: intakeDetails(facts),
  };
}

/**
 * Withdrawing cannot be undone once the intake closes, and reapplying while it is open joins the back
 * of the queue, so it also asks for a fresh six-digit number to be typed back.
 */
export function withdrawConfirmOptions(facts: IntakeConfirmFacts & { applicationCode: string }): ConfirmOptions {
  return {
    ...questionOptions(text.withdrawQuestion, { confirmLabel: messages.applications.withdraw, tone: "danger" }),
    details: [...intakeDetails(facts), { label: text.application, value: facts.applicationCode }],
    confirmNumber: newConfirmNumber(),
  };
}

/**
 * Answering an offer is final: declining gives the place away, and accepting withdraws the
 * applicant's other applications. Both ask for the typed number, like withdrawing.
 */
export function offerConfirmOptions(
  facts: IntakeConfirmFacts & { applicationCode: string },
  response: "ACCEPTED" | "DECLINED",
): ConfirmOptions {
  const accepting = response === "ACCEPTED";
  return {
    ...questionOptions(accepting ? messages.applications.confirmAccept : messages.applications.confirmDecline, {
      confirmLabel: accepting ? messages.applications.accept : messages.applications.decline,
      tone: accepting ? "default" : "danger",
    }),
    details: [...intakeDetails(facts), { label: text.application, value: facts.applicationCode }],
    confirmNumber: newConfirmNumber(),
  };
}
