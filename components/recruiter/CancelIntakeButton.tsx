"use client";

import { TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { cancelIntake } from "@/app/actions/intake";
import { ActionFeedback, type ActionMessage } from "@/components/feedback/ActionFeedback";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { PinInput } from "@/components/feedback/PinInput";
import { groupConfirmNumber, matchesConfirmNumber, newConfirmNumber } from "@/lib/confirmation";
import { messages } from "@/lib/messages/en";

const text = messages.recruiter.overview;
const errors = messages.recruiter.form.errors;
const MIN_REASON = 10;
const MAX_REASON = 500;

// Cancelling withdraws every live applicant and cannot be undone, so it asks for more than the usual yes/no:
// a reason the applicants will read, and a fresh six-digit number typed back. The server checks the intake's
// own code as well, and the same rules again.
export function CancelIntakeButton({
  intakeId,
  intakeCode,
  intakeTitle,
  applicationCount,
}: {
  intakeId: string;
  intakeCode: string;
  intakeTitle: string;
  applicationCount: number;
}) {
  const router = useRouter();
  const { notify } = useFeedback();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  // A new number every time the dialog opens, so a number typed for an earlier attempt never counts
  const [expected, setExpected] = useState("");
  const [typed, setTyped] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  const show = () => {
    setExpected(newConfirmNumber());
    setTyped("");
    setReason("");
    setMessage(null);
    setOpen(true);
  };

  const reasonLength = reason.trim().length;
  const ready = reasonLength >= MIN_REASON && matchesConfirmNumber(typed, expected);

  const submit = () => {
    if (!ready || pending) return;
    startTransition(async () => {
      const result = await cancelIntake({ intakeId, reason: reason.trim(), confirmCode: intakeCode });
      if (result.ok) {
        setOpen(false);
        notify({ tone: "success", title: text.cancelDone(result.withdrawn) });
        router.refresh();
        return;
      }
      setMessage({ ok: false, text: (errors as Record<string, string>)[result.error] ?? errors.invalid });
    });
  };

  return (
    <div>
      <button
        type="button"
        onClick={show}
        className="nd-btn-wipe font-(family-name:--font-rajdhani) sm:px-8"
      >
        <span>{text.cancel}</span>
      </button>
      <dialog
        ref={dialog}
        className="feedback-dialog"
        aria-labelledby="cancel-intake-title"
        aria-describedby="cancel-intake-description"
        onCancel={(event) => {
          event.preventDefault();
          if (!pending) setOpen(false);
        }}
      >
        <div className="flex max-h-[92vh] w-[min(92vw,480px)] flex-col items-center overflow-y-auto rounded-xl border border-(--line) bg-(--bg) px-5 py-6 text-(--fg) shadow-(--shadow-menu)">
          <div className="flex items-center justify-center rounded-full bg-(--alert-error)/15 p-4 text-(--alert-error)">
            <TriangleAlert size={24} aria-hidden />
          </div>
          <h2 id="cancel-intake-title" className="mt-4 text-center text-xl font-semibold">
            {text.cancelTitle}
          </h2>
          <p id="cancel-intake-description" className="mt-2 text-center text-sm text-(--muted)">
            {text.cancelWarning(applicationCount)}
          </p>
          <dl className="mt-4 w-full rounded-md border border-(--line) px-4 py-2 text-sm">
            <div className="flex justify-between gap-4 py-1">
              <dt className="text-(--muted)">{messages.intakeConfirm.intake}</dt>
              <dd className="text-right font-semibold">{intakeTitle}</dd>
            </div>
            <div className="flex justify-between gap-4 py-1">
              <dt className="text-(--muted)">{text.code}</dt>
              <dd className="text-right font-semibold">{intakeCode}</dd>
            </div>
          </dl>

          <div className="mt-4 w-full">
            <label htmlFor="cancel-intake-reason" className="block text-sm font-semibold">
              {text.cancelReasonLabel}
            </label>
            <textarea
              id="cancel-intake-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={MAX_REASON}
              rows={3}
              aria-describedby="cancel-intake-reason-hint"
              className="mt-1.5 w-full border border-(--line) bg-(--bg) px-3 py-2 text-base"
            />
            <p id="cancel-intake-reason-hint" className="mt-1 text-xs text-(--muted)">
              {text.cancelReasonHint(reasonLength)}
            </p>
          </div>

          <form
            className="mt-4 w-full"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <p
              aria-hidden="true"
              className="mb-3 rounded-md bg-(--sub) py-3 text-center font-mono text-3xl font-bold tracking-[0.3em] select-none"
            >
              {groupConfirmNumber(expected)}
            </p>
            <label htmlFor="cancel-intake-typed" className="block text-center text-sm font-semibold">
              {messages.feedback.typeToConfirm(groupConfirmNumber(expected))}
            </label>
            <div className="mt-2">
              <PinInput id="cancel-intake-typed" value={typed} onChange={setTyped} describedBy="cancel-intake-typed-hint" />
            </div>
            <p id="cancel-intake-typed-hint" className="mt-2 text-center text-xs text-(--muted)">
              {messages.feedback.typeToConfirmHint}
            </p>
          </form>

          <ActionFeedback message={message} onClose={() => setMessage(null)} />

          <div className="mt-5 flex w-full flex-col-reverse items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <button
              type="button"
              autoFocus
              disabled={pending}
              onClick={() => setOpen(false)}
              className="h-10 w-full rounded-md border border-(--line) text-sm font-medium transition hover:bg-(--sub) active:scale-95 sm:w-40"
            >
              {text.cancelKeep}
            </button>
            <button
              type="button"
              disabled={!ready || pending}
              onClick={submit}
              className="h-10 w-full rounded-md bg-(--alert-error) text-sm font-medium text-(--on-dark) transition hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:w-40"
            >
              {pending ? text.cancelling : text.cancelConfirm}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
