"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setRecruiterActive, setRecruiterBranch } from "@/app/actions/admin";
import { ActionFeedback, type ActionMessage } from "@/components/feedback/ActionFeedback";
import { questionOptions } from "@/components/feedback/ask";
import type { ConfirmOptions } from "@/components/feedback/ConfirmDialog";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { Branch } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";

const text = messages.admin.recruiters;
const BRANCHES = Object.values(Branch);

// Move to another branch, and activate or deactivate; both ask first where it matters
export function RecruiterAccountActions({
  userId,
  branch,
  active,
}: {
  userId: string;
  branch: Branch;
  active: boolean;
}) {
  const router = useRouter();
  const { confirm, notify } = useFeedback();
  const [target, setTarget] = useState<Branch>(branch);
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const run = async (
    question: ConfirmOptions | null,
    action: () => Promise<{ ok: boolean; error?: string }>,
  ) => {
    if (question && !(await confirm(question))) return;
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        setMessage(null);
        notify({ tone: "success", title: text.saved });
        router.refresh();
        return;
      }
      setMessage({
        ok: false,
        text: text.errors[result.error ?? "invalid"] ?? text.errors.invalid,
      });
    });
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="sr-only" htmlFor={`branch-${userId}`}>
          {text.moveTo}
        </label>
        <select
          id={`branch-${userId}`}
          value={target}
          onChange={(event) => setTarget(event.target.value as Branch)}
          className="border border-(--line) bg-(--bg) px-2 py-1.5 text-sm"
        >
          {BRANCHES.map((value) => (
            <option key={value} value={value}>
              {messages.admin.branch[value]}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={pending || target === branch}
          onClick={() =>
            run(
              questionOptions(text.confirmMove, { confirmLabel: text.move, tone: "danger" }),
              () => setRecruiterBranch({ userId, branch: target }),
            )
          }
          className="nd-btn-wipe px-3 py-1.5 text-xs disabled:opacity-50"
        >
          <span>{text.move}</span>
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            run(
              active
                ? questionOptions(text.confirmDeactivate, {
                    confirmLabel: text.deactivate,
                    tone: "danger",
                  })
                : null,
              () => setRecruiterActive({ userId, active: !active }),
            )
          }
          className="nd-sub text-sm font-semibold disabled:opacity-50"
        >
          {active ? text.deactivate : text.activate}
        </button>
      </div>
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </div>
  );
}
