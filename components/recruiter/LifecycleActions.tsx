"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { completeIntake, deleteDraftIntake, publishIntake } from "@/app/actions/intake";
import { ActionFeedback, type ActionMessage } from "@/components/feedback/ActionFeedback";
import { questionOptions } from "@/components/feedback/ask";
import type { ConfirmOptions } from "@/components/feedback/ConfirmDialog";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import type { IntakeStatus } from "@/generated/prisma/enums";
import { canCancelIntake, canCompleteIntake, canDeleteIntake } from "@/lib/intake-rules";
import { messages } from "@/lib/messages/en";
import { CancelIntakeButton } from "./CancelIntakeButton";

const text = messages.recruiter.overview;
const errors = messages.recruiter.form.errors;

// The buttons only offer what the lifecycle rules allow; the server checks the same rules again
export function LifecycleActions({
  intakeId,
  intakeCode,
  intakeTitle,
  status,
  applicationCount,
  interviewFinalized,
}: {
  intakeId: string;
  intakeCode: string;
  intakeTitle: string;
  status: IntakeStatus;
  applicationCount: number;
  interviewFinalized: boolean;
}) {
  const router = useRouter();
  const { confirm, notify } = useFeedback();
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const run = async (
    question: ConfirmOptions,
    action: () => Promise<{ ok: boolean; error?: string }>,
    done: { title: string; after: () => void },
  ) => {
    if (!(await confirm(question))) return;
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        setMessage(null);
        notify({ tone: "success", title: done.title });
        done.after();
        return;
      }
      setMessage({
        ok: false,
        text: errors[(result.error ?? "invalid") as keyof typeof errors] ?? errors.invalid,
      });
    });
  };

  const canComplete = canCompleteIntake({ status, interviewFinalized });
  const canDelete = canDeleteIntake({ status, applicationCount });
  const canCancel = canCancelIntake({ status, interviewFinalized });

  if (status === "COMPLETED") return null;
  if (status === "CANCELLED") {
    return (
      <p className="border border-(--line) p-5 text-sm text-(--muted)">{text.cancelledNote}</p>
    );
  }

  return (
    <div className="space-y-4 border border-(--line) p-5">
      {status === "DRAFT" && (
        <div>
          <p className="max-w-xl text-sm text-(--muted)">{text.publishHelp}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                run(
                  questionOptions(text.confirmPublish, { confirmLabel: text.publish }),
                  () => publishIntake(intakeId),
                  { title: text.published, after: () => router.refresh() },
                )
              }
              className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-8"
            >
              <span>{pending ? text.working : text.publish}</span>
            </button>
            {canDelete && (
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  run(
                    questionOptions(text.confirmDelete, {
                      confirmLabel: text.delete,
                      tone: "danger",
                      icon: "trash",
                    }),
                    () => deleteDraftIntake(intakeId),
                    { title: text.deleted, after: () => router.push("/recruiter/intakes") },
                  )
                }
                className="nd-btn-wipe font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-8"
              >
                <span>{text.delete}</span>
              </button>
            )}
          </div>
        </div>
      )}
      {status === "PUBLISHED" && (
        <div>
          <p className="max-w-xl text-sm text-(--muted)">{text.completeHelp}</p>
          <button
            type="button"
            disabled={pending || !canComplete}
            onClick={() =>
              run(
                questionOptions(text.confirmComplete, { confirmLabel: text.complete }),
                () => completeIntake(intakeId),
                { title: text.completed, after: () => router.refresh() },
              )
            }
            className="nd-btn-wipe mt-3 font-(family-name:--font-rajdhani) disabled:opacity-50 sm:px-8"
          >
            <span>{text.complete}</span>
          </button>
        </div>
      )}
      {canCancel && (
        <div className="border-t border-(--line) pt-4">
          <p className="max-w-xl text-sm text-(--muted)">{text.cancelHelp}</p>
          <div className="mt-3">
            <CancelIntakeButton
              intakeId={intakeId}
              intakeCode={intakeCode}
              intakeTitle={intakeTitle}
              applicationCount={applicationCount}
            />
          </div>
        </div>
      )}
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </div>
  );
}
