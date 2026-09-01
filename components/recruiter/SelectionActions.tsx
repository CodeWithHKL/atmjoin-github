"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { finalizeInterview, promoteNextWaitlisted } from "@/app/actions/selection";
import { ActionFeedback, type ActionMessage } from "@/components/feedback/ActionFeedback";
import { questionOptions } from "@/components/feedback/ask";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { messages } from "@/lib/messages/en";
import { describeBlocker } from "./blockers";

const text = messages.recruiter.selection;

// The fingerprint comes from the preview the recruiter is looking at. The server recomputes the selection and
// refuses if it no longer matches, so confirming can never apply a result nobody reviewed.
export function ConfirmSelectionButton({
  intakeId,
  fingerprint,
}: {
  intakeId: string;
  fingerprint: string;
}) {
  const router = useRouter();
  const { confirm, notify } = useFeedback();
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const confirmSelection = async () => {
    const confirmed = await confirm(
      questionOptions(text.confirmQuestion, { confirmLabel: text.confirm, tone: "danger" }),
    );
    if (!confirmed) return;
    startTransition(async () => {
      const result = await finalizeInterview({ intakeId, fingerprint });
      if (result.ok) {
        setMessage(null);
        notify({
          tone: "success",
          title: text.confirmDone(result.selected, result.waitlisted, result.rejected),
        });
        router.refresh();
        return;
      }
      setMessage({
        ok: false,
        text:
          result.error === "blocked"
            ? result.blockers.map(describeBlocker).join(" ")
            : (text.errors[result.error] ?? text.errors.invalid),
      });
    });
  };

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={confirmSelection}
        className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-8"
      >
        <span>{pending ? text.confirming : text.confirm}</span>
      </button>
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </div>
  );
}

// Names the applicant the recruiter is looking at as next, so a stale page cannot promote someone else
export function PromoteButton({
  intakeId,
  nextApplicationId,
  disabled,
}: {
  intakeId: string;
  nextApplicationId: string | null;
  disabled: boolean;
}) {
  const router = useRouter();
  const { confirm, notify } = useFeedback();
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const promote = async () => {
    const confirmed = await confirm(
      questionOptions(text.confirmPromote, { confirmLabel: text.promote }),
    );
    if (!confirmed) return;
    startTransition(async () => {
      const result = await promoteNextWaitlisted({
        intakeId,
        applicationId: nextApplicationId ?? undefined,
      });
      if (result.ok) {
        setMessage(null);
        notify({ tone: "success", title: text.promoted });
        router.refresh();
        return;
      }
      setMessage({ ok: false, text: text.errors[result.error] ?? text.errors.invalid });
    });
  };

  return (
    <div>
      <button
        type="button"
        disabled={disabled || pending}
        onClick={promote}
        className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-50 sm:px-8"
      >
        <span>{pending ? text.promoting : text.promote}</span>
      </button>
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </div>
  );
}
