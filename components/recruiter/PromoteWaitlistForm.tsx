"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { promoteWaitlistedBatch } from "@/app/actions/selection";
import { ActionFeedback, type ActionMessage } from "@/components/feedback/ActionFeedback";
import { questionOptions } from "@/components/feedback/ask";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { messages } from "@/lib/messages/en";

const text = messages.recruiter.selection;

// The server clamps nothing for an explicit count, so the input is capped at what can be promoted
export function PromoteWaitlistForm({
  intakeId,
  freePlaces,
  waitlisted,
  disabled,
}: {
  intakeId: string;
  freePlaces: number;
  waitlisted: number;
  disabled: boolean;
}) {
  const router = useRouter();
  const { confirm, notify } = useFeedback();
  const [count, setCount] = useState("1");
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();
  const promotable = Math.min(freePlaces, waitlisted);
  const requested = Number.parseInt(count, 10);
  const countValid = Number.isInteger(requested) && requested >= 1 && requested <= promotable;

  const run = async (amount: number | undefined, shown: number) => {
    const confirmed = await confirm(
      questionOptions(text.confirmBatch(shown), { confirmLabel: text.batchPromote }),
    );
    if (!confirmed) return;
    startTransition(async () => {
      const result = await promoteWaitlistedBatch({ intakeId, count: amount });
      if (result.ok) {
        setMessage(null);
        notify({ tone: "success", title: text.batchDone(result.promoted) });
        router.refresh();
        return;
      }
      setMessage({ ok: false, text: text.errors[result.error] ?? text.errors.invalid });
    });
  };

  const off = disabled || pending || promotable === 0;
  return (
    <div>
      <h3 className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase">
        {text.batchTitle}
      </h3>
      <p id="batch-hint" className="mt-1 text-sm text-(--muted)">
        {text.batchHint(freePlaces, waitlisted)}
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="batch-count" className="block text-sm font-semibold">
            {text.batchCountLabel}
          </label>
          <input
            id="batch-count"
            type="number"
            inputMode="numeric"
            min={1}
            max={Math.max(promotable, 1)}
            value={count}
            onChange={(event) => setCount(event.target.value)}
            aria-describedby="batch-hint"
            className="mt-1.5 w-28 border border-(--line) bg-(--bg) px-3 py-2 text-base"
          />
        </div>
        <button
          type="button"
          disabled={off || !countValid}
          onClick={() => run(requested, requested)}
          className="nd-btn-wipe font-(family-name:--font-rajdhani) disabled:opacity-50"
        >
          <span>{pending ? text.batchPromoting : text.batchPromote}</span>
        </button>
        <button
          type="button"
          disabled={off}
          onClick={() => run(undefined, promotable)}
          className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-50"
        >
          <span>{text.batchFill(promotable)}</span>
        </button>
      </div>
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </div>
  );
}
