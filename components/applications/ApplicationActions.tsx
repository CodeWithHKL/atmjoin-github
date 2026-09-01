"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { withdrawApplication } from "@/app/actions/application";
import { respondToOffer } from "@/app/actions/selection";
import { ActionFeedback, type ActionMessage } from "@/components/feedback/ActionFeedback";
import { questionOptions } from "@/components/feedback/ask";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { messages } from "@/lib/messages/en";

const text = messages.applications;

type ErrorKey = keyof typeof text.errors;

const asKey = (error: string): ErrorKey => (error in text.errors ? (error as ErrorKey) : "other");

// Accept or decline; the server checks the deadline, ownership and state again
export function OfferActions({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const { confirm, notify } = useFeedback();
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const respond = async (response: "ACCEPTED" | "DECLINED") => {
    const accepting = response === "ACCEPTED";
    const confirmed = await confirm(
      questionOptions(accepting ? text.confirmAccept : text.confirmDecline, {
        confirmLabel: accepting ? text.accept : text.decline,
        tone: accepting ? "default" : "danger",
      }),
    );
    if (!confirmed) return;
    startTransition(async () => {
      const result = await respondToOffer({ applicationId, response });
      if (result.ok) {
        setMessage(null);
        notify({
          tone: "success",
          title: accepting ? text.acceptedOthers(result.withdrawnOthers) : text.declined,
        });
        router.refresh();
        return;
      }
      setMessage({ ok: false, text: text.errors[asKey(result.error)] });
    });
  };

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={pending}
          onClick={() => respond("ACCEPTED")}
          className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-8"
        >
          <span>{pending ? text.working : text.accept}</span>
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => respond("DECLINED")}
          className="nd-btn-wipe font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-8"
        >
          <span>{text.decline}</span>
        </button>
      </div>
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </div>
  );
}

export function WithdrawButton({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const { confirm, notify } = useFeedback();
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const withdraw = async () => {
    const confirmed = await confirm(
      questionOptions(text.confirmWithdraw, { confirmLabel: text.withdraw, tone: "danger" }),
    );
    if (!confirmed) return;
    startTransition(async () => {
      const result = await withdrawApplication(applicationId);
      if (result.ok) {
        setMessage(null);
        notify({ tone: "success", title: text.withdrawnDone });
        router.refresh();
        return;
      }
      setMessage({ ok: false, text: text.errors[asKey(result.error)] });
    });
  };

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={withdraw}
        className="nd-btn-wipe font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-8"
      >
        <span>{pending ? text.working : text.withdraw}</span>
      </button>
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </div>
  );
}
