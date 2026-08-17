"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { completeIntake, deleteDraftIntake, publishIntake } from "@/app/actions/intake";
import type { IntakeStatus } from "@/generated/prisma/enums";
import { canCompleteIntake, canDeleteIntake } from "@/lib/intake-rules";
import { messages } from "@/lib/messages/en";

const text = messages.recruiter.overview;
const errors = messages.recruiter.form.errors;

// The buttons only offer what the lifecycle rules allow; the server checks the same rules again
export function LifecycleActions({
  intakeId,
  status,
  applicationCount,
  interviewFinalized,
}: {
  intakeId: string;
  status: IntakeStatus;
  applicationCount: number;
  interviewFinalized: boolean;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (
    question: string,
    action: () => Promise<{ ok: boolean; error?: string }>,
    after: () => void,
  ) => {
    if (!window.confirm(question)) return;
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        after();
        return;
      }
      setMessage(errors[(result.error ?? "invalid") as keyof typeof errors] ?? errors.invalid);
    });
  };

  const canComplete = canCompleteIntake({ status, interviewFinalized });
  const canDelete = canDeleteIntake({ status, applicationCount });

  if (status === "COMPLETED") return null;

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
                  text.confirmPublish,
                  () => publishIntake(intakeId),
                  () => router.refresh(),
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
                    text.confirmDelete,
                    () => deleteDraftIntake(intakeId),
                    () => router.push("/recruiter/intakes"),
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
                text.confirmComplete,
                () => completeIntake(intakeId),
                () => router.refresh(),
              )
            }
            className="nd-btn-wipe mt-3 font-(family-name:--font-rajdhani) disabled:opacity-50 sm:px-8"
          >
            <span>{text.complete}</span>
          </button>
        </div>
      )}
      <p role="status" className="min-h-5 text-sm font-semibold text-(--danger)">
        {message}
      </p>
    </div>
  );
}
