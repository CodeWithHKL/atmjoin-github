"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createRecruiter, setRecruiterActive, setRecruiterBranch } from "@/app/actions/admin";
import { PasswordField } from "@/components/auth/PasswordField";
import { TextField, fieldClass } from "@/components/auth/TextField";
import { ActionFeedback, type ActionMessage } from "@/components/feedback/ActionFeedback";
import { questionOptions } from "@/components/feedback/ask";
import type { ConfirmOptions } from "@/components/feedback/ConfirmDialog";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { Branch } from "@/generated/prisma/enums";
import { PASSWORD_MIN_LENGTH } from "@/lib/config";
import { messages } from "@/lib/messages/en";

const text = messages.admin.recruiters;

const BRANCHES = Object.values(Branch);

export function CreateRecruiterForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [branch, setBranch] = useState<Branch>("ARMY");
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () =>
    startTransition(async () => {
      const result = await createRecruiter({ email, temporaryPassword: password, branch });
      if (result.ok) {
        // The password is cleared so it does not stay on screen after it has been handed over
        setEmail("");
        setPassword("");
        setMessage({ ok: true, text: text.created });
        router.refresh();
        return;
      }
      setMessage({ ok: false, text: text.errors[result.error] ?? text.errors.invalid });
    });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="grid max-w-3xl gap-4 sm:grid-cols-2"
    >
      <TextField
        id="recruiter-email"
        type="email"
        label={text.email}
        autoComplete="off"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
      />
      <PasswordField
        id="recruiter-password"
        label={text.password}
        hint={text.passwordHint(PASSWORD_MIN_LENGTH)}
        autoComplete="new-password"
        minLength={PASSWORD_MIN_LENGTH}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        required
      />
      <div>
        <label htmlFor="recruiter-branch" className="block text-sm font-semibold">
          {text.branch}
        </label>
        <select
          id="recruiter-branch"
          value={branch}
          onChange={(event) => setBranch(event.target.value as Branch)}
          className={fieldClass}
        >
          {BRANCHES.map((value) => (
            <option key={value} value={value}>
              {messages.admin.branch[value]}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-end">
        <button
          type="submit"
          disabled={pending}
          className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-8"
        >
          <span>{pending ? text.creating : text.create}</span>
        </button>
      </div>
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </form>
  );
}

export function RecruiterRowActions({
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
