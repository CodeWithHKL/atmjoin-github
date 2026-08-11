"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { withdrawApplication } from "@/app/actions/application";
import { respondToOffer } from "@/app/actions/selection";
import { messages } from "@/lib/messages/en";

const text = messages.applications;

type ErrorKey = keyof typeof text.errors;

const asKey = (error: string): ErrorKey => (error in text.errors ? (error as ErrorKey) : "other");

function ActionMessage({ message }: { message: string | null }) {
  return (
    <p role="status" className="mt-3 min-h-5 text-sm font-semibold">
      {message}
    </p>
  );
}

// Accept or decline; the server checks the deadline, ownership and state again
export function OfferActions({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const respond = (response: "ACCEPTED" | "DECLINED") => {
    const question = response === "ACCEPTED" ? text.confirmAccept : text.confirmDecline;
    if (!window.confirm(question)) return;
    startTransition(async () => {
      const result = await respondToOffer({ applicationId, response });
      if (result.ok) {
        setMessage(
          response === "ACCEPTED" ? text.acceptedOthers(result.withdrawnOthers) : text.declined,
        );
        router.refresh();
        return;
      }
      setMessage(text.errors[asKey(result.error)]);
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
      <ActionMessage message={message} />
    </div>
  );
}

export function WithdrawButton({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const withdraw = () => {
    if (!window.confirm(text.confirmWithdraw)) return;
    startTransition(async () => {
      const result = await withdrawApplication(applicationId);
      if (result.ok) {
        setMessage(text.withdrawnDone);
        router.refresh();
        return;
      }
      setMessage(text.errors[asKey(result.error)]);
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
      <ActionMessage message={message} />
    </div>
  );
}
