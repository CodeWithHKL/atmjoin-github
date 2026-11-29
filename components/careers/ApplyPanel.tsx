import Link from "next/link";
import type { ReactNode } from "react";
import { formatDateTime } from "@/components/careers/intakes";
import type { IntakeVisibility } from "@/lib/intake-rules";
import { messages } from "@/lib/messages/en";
import type { ApplyPanelState } from "@/lib/queries/intake-detail";
import type { IntakeConfirmFacts } from "@/components/feedback/intake-confirm";
import { ApplyButton } from "./ApplyButton";

const text = messages.intakeDetail;

const linkClass = "nd-btn-wipe inline-flex items-center font-(family-name:--font-rajdhani) sm:px-8";

// What to offer depends on who is looking and on whether the intake is open. The server re-checks all of it when applying.
export function ApplyPanel({
  intakeId,
  intake,
  hasRequirements,
  visibility,
  opensAt,
  state,
}: {
  intakeId: string;
  /** Shown in the confirmation, which asks for the intake code to be typed. */
  intake: IntakeConfirmFacts;
  /** Extra items to fill in, so applying needs the form rather than one click. */
  hasRequirements: boolean;
  visibility: IntakeVisibility;
  opensAt: string;
  state: ApplyPanelState;
}) {
  let body: ReactNode;
  if (visibility === "CLOSED") {
    body = <p>{text.applyClosed}</p>;
  } else if (visibility === "UPCOMING") {
    body = <p>{text.applyUpcoming(formatDateTime(opensAt))}</p>;
  } else if (state.kind === "visitor") {
    body = (
      <>
        <p>{text.applyVisitor}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/signup" className={`${linkClass} nd-btn-solid`}>
            <span>{text.signUp}</span>
          </Link>
          <Link href="/login" className={linkClass}>
            <span>{text.logIn}</span>
          </Link>
        </div>
      </>
    );
  } else if (state.kind === "staff") {
    body = <p>{text.applyStaff}</p>;
  } else if (state.alreadyApplied) {
    body = <p className="font-semibold">{text.applyDone}</p>;
  } else if (!state.hasProfile) {
    body = (
      <>
        <p>{text.applyNeedsProfile}</p>
        <Link href="/profile" className={`${linkClass} nd-btn-solid mt-4`}>
          <span>{text.profileLink}</span>
        </Link>
      </>
    );
  } else {
    body = (
      <>
        {state.withdrew && <p className="mb-4">{text.applyWithdrew}</p>}
        {hasRequirements ? (
          <>
            <p className="mb-4">{text.applyStartNote}</p>
            <Link href={`/careers/intakes/${intake.code}/apply`} className={`${linkClass} nd-btn-solid w-full justify-center`}>
              <span>{text.applyStart}</span>
            </Link>
          </>
        ) : (
          <ApplyButton intakeId={intakeId} intake={intake} />
        )}
      </>
    );
  }

  return (
    <div className="border border-(--line) bg-(--sub) p-6 lg:sticky lg:top-28">
      <h2 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
        {text.applyTitle}
      </h2>
      <div className="mt-3">{body}</div>
    </div>
  );
}
