import Link from "next/link";
import type { ReactNode } from "react";
import { formatDateTime } from "@/components/careers/intakes";
import type { IntakeVisibility } from "@/lib/intake-rules";
import { MAX_ACTIVE_APPLICATIONS } from "@/lib/config";
import { messages } from "@/lib/messages/en";
import type { ApplyPanelState } from "@/lib/queries/intake-detail";
import type { IntakeConfirmFacts } from "@/components/feedback/intake-confirm";

const text = messages.intakeDetail;

const linkClass = "nd-btn-wipe inline-flex items-center font-(family-name:--font-rajdhani) sm:px-8";

// What to offer depends on who is looking and on whether the intake is open. The server re-checks all of it when applying.
export function ApplyPanel({
  intake,
  visibility,
  opensAt,
  state,
}: {
  intake: IntakeConfirmFacts;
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
        <p className="mt-3 text-sm text-(--muted)">{text.applyLimit(state.activeCount)}</p>
        <Link href="/profile" className={`${linkClass} nd-btn-solid mt-4`}>
          <span>{text.profileLink}</span>
        </Link>
      </>
    );
  } else if (state.activeCount >= MAX_ACTIVE_APPLICATIONS) {
    body = (
      <>
        <p>{text.applyLimitReached}</p>
        <Link href="/applications" className={`${linkClass} nd-btn-solid mt-4`}>
          <span>{text.myApplications}</span>
        </Link>
      </>
    );
  } else {
    body = (
      <>
        {state.withdrew && <p className="mb-4">{text.applyWithdrew}</p>}
        {/* Every intake applies through the form: it shows the details and documents that will be sent */}
        <p className="mb-4">{text.applyStartNote}</p>
        <Link
          href={`/careers/intakes/${intake.code}/apply`}
          className={`${linkClass} nd-btn-solid w-full justify-center`}
        >
          <span>{text.applyStart}</span>
        </Link>
        <p className="mt-4 text-sm text-(--muted)">{text.applyLimit(state.activeCount)}</p>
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
