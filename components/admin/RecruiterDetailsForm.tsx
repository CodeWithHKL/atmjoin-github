"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateRecruiterDetails } from "@/app/actions/admin";
import { TextField } from "@/components/auth/TextField";
import { ActionFeedback, type ActionMessage } from "@/components/feedback/ActionFeedback";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { messages } from "@/lib/messages/en";

const text = messages.admin.recruiters;

// Corrects the recruiter's name and service number; the server rechecks the format and that the number is free
export function RecruiterDetailsForm({
  userId,
  fullName: savedName,
  serviceNumber: savedNumber,
}: {
  userId: string;
  fullName: string;
  serviceNumber: string;
}) {
  const router = useRouter();
  const { notify } = useFeedback();
  const [fullName, setFullName] = useState(savedName);
  const [serviceNumber, setServiceNumber] = useState(savedNumber);
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () =>
    startTransition(async () => {
      const result = await updateRecruiterDetails({ userId, fullName, serviceNumber });
      if (result.ok) {
        setMessage(null);
        notify({ tone: "success", title: text.detailsSaved });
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
      className="max-w-md space-y-4"
    >
      <TextField
        id="edit-recruiter-name"
        label={text.fullName}
        autoComplete="off"
        maxLength={120}
        value={fullName}
        onChange={(event) => setFullName(event.target.value)}
        required
      />
      <TextField
        id="edit-recruiter-service-number"
        label={text.serviceNumber}
        hint={text.serviceNumberHint}
        autoComplete="off"
        maxLength={24}
        value={serviceNumber}
        onChange={(event) => setServiceNumber(event.target.value)}
        required
      />
      <button
        type="submit"
        disabled={pending}
        className="nd-btn-wipe font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-8"
      >
        <span>{pending ? text.savingDetails : text.saveDetails}</span>
      </button>
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </form>
  );
}
