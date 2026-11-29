"use client";

import { useState, useTransition } from "react";
import { resetRecruiterPassword } from "@/app/actions/admin";
import { PasswordField } from "@/components/auth/PasswordField";
import { ActionFeedback, type ActionMessage } from "@/components/feedback/ActionFeedback";
import { questionOptions } from "@/components/feedback/ask";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { PASSWORD_MIN_LENGTH } from "@/lib/config";
import { messages } from "@/lib/messages/en";

const text = messages.admin.recruiters;

// A new temporary password for a recruiter who forgot theirs; asks first, since the old one stops working at once
export function ResetRecruiterPasswordForm({ userId }: { userId: string }) {
  const { confirm, notify } = useFeedback();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = async () => {
    if (
      !(await confirm(
        questionOptions(text.confirmReset, { confirmLabel: text.reset, tone: "danger" }),
      ))
    )
      return;
    startTransition(async () => {
      const result = await resetRecruiterPassword({ userId, temporaryPassword: password });
      if (result.ok) {
        setPassword("");
        setMessage(null);
        notify({ tone: "success", title: text.resetDone });
        return;
      }
      setMessage({ ok: false, text: text.errors[result.error] ?? text.errors.invalid });
    });
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      className="max-w-md space-y-4"
    >
      <PasswordField
        id="reset-password"
        label={text.resetPassword}
        hint={text.passwordHint(PASSWORD_MIN_LENGTH)}
        autoComplete="new-password"
        minLength={PASSWORD_MIN_LENGTH}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        required
      />
      <button
        type="submit"
        disabled={pending}
        className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-8"
      >
        <span>{pending ? text.resetting : text.reset}</span>
      </button>
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </form>
  );
}
