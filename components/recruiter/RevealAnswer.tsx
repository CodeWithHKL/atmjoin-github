"use client";

import { useState, useTransition } from "react";
import { revealApplicationAnswer } from "@/app/actions/reveal";
import { TextField } from "@/components/auth/TextField";
import { ActionFeedback } from "@/components/feedback/ActionFeedback";
import { AnswerValue } from "@/components/requirements/AnswerValue";
import { messages } from "@/lib/messages/en";
import type { InfoItem } from "@/lib/requirements";

const text = messages.recruiter.applicants;

// A sensitive answer stays hidden until the recruiter gives a reason; the server records the reveal first
export function RevealAnswer({ applicationId, item }: { applicationId: string; item: InfoItem }) {
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const [revealed, setRevealed] = useState<{ value: unknown } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const reasonId = `reveal-${applicationId}-${item}`;

  if (revealed) {
    // The value lives only in this component's state: hiding it, or leaving the page, discards it
    return (
      <div className="space-y-2">
        <AnswerValue item={item} value={revealed.value} />
        <button type="button" onClick={() => setRevealed(null)} className="nd-sub text-sm font-semibold">
          {text.hide}
        </button>
      </div>
    );
  }

  if (!asking) {
    return (
      <p className="flex flex-wrap items-center gap-x-4">
        <span className="text-(--muted)">{text.hidden}</span>
        <button type="button" onClick={() => setAsking(true)} className="nd-sub text-sm font-semibold">
          {text.reveal}
        </button>
      </p>
    );
  }

  const submit = () =>
    startTransition(async () => {
      setError(null);
      const result = await revealApplicationAnswer({ applicationId, item, reason });
      if (result.ok) {
        setRevealed({ value: result.value });
        setReason("");
        setAsking(false);
        return;
      }
      setError(text.revealErrors[result.error] ?? text.revealErrors.invalid);
    });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="max-w-xl space-y-3"
    >
      <TextField
        id={reasonId}
        label={text.revealReason}
        hint={text.revealHint}
        autoComplete="off"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        maxLength={300}
        required
      />
      <ActionFeedback message={error ? { ok: false, text: error } : null} onClose={() => setError(null)} />
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-8"
        >
          <span>{pending ? text.revealing : text.reveal}</span>
        </button>
        <button type="button" onClick={() => setAsking(false)} className="nd-sub text-sm font-semibold">
          {text.cancel}
        </button>
      </div>
    </form>
  );
}
