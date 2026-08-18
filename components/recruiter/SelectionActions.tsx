"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { finalizeInterview, promoteNextWaitlisted } from "@/app/actions/selection";
import { messages } from "@/lib/messages/en";
import { describeBlocker } from "./blockers";

const text = messages.recruiter.selection;

interface Feedback {
  ok: boolean;
  text: string;
}

function Status({ message }: { message: Feedback | null }) {
  return (
    <p
      role="status"
      className={`mt-2 min-h-5 text-sm font-semibold ${message?.ok === false ? "text-(--danger)" : ""}`}
    >
      {message?.text}
    </p>
  );
}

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
  const [message, setMessage] = useState<Feedback | null>(null);
  const [pending, startTransition] = useTransition();

  const confirm = () => {
    if (!window.confirm(text.confirmQuestion)) return;
    startTransition(async () => {
      const result = await finalizeInterview({ intakeId, fingerprint });
      if (result.ok) {
        setMessage({
          ok: true,
          text: text.confirmDone(result.selected, result.waitlisted, result.rejected),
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
        onClick={confirm}
        className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-8"
      >
        <span>{pending ? text.confirming : text.confirm}</span>
      </button>
      <Status message={message} />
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
  const [message, setMessage] = useState<Feedback | null>(null);
  const [pending, startTransition] = useTransition();

  const promote = () => {
    if (!window.confirm(text.confirmPromote)) return;
    startTransition(async () => {
      const result = await promoteNextWaitlisted({
        intakeId,
        applicationId: nextApplicationId ?? undefined,
      });
      if (result.ok) {
        setMessage({ ok: true, text: text.promoted });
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
      <Status message={message} />
    </div>
  );
}
